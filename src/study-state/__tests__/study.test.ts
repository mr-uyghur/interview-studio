import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import Database from 'better-sqlite3';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  allGuides,
  allModules,
  curriculumManifest,
  getModuleById,
  practiceSurfaces,
} from '@/content/curriculum';
import { loadMdxLesson } from '@/content/mdx';
import { LessonFrontmatterSchema } from '@/content/types';
import { trimSubmissions } from '../repository';
import {
  computeNextReview,
  computeReviewTransition,
  isDueForReview,
  REVIEW_COOLDOWN_MS,
} from '../spacedRepetition';
import {
  getDefaultDbPath,
  getStudyRepository,
  LATEST_SCHEMA_VERSION,
  SqliteStudyRepository,
} from '../sqliteRepository';

const MODULE_A = 'system-design/core-concepts/consistent-hashing';
const MODULE_B = 'code/two-pointers/3-sum';

function collectSourceFiles(dir: string): string[] {
  const results: string[] = [];
  if (!fs.existsSync(dir)) return results;

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '__tests__' || entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectSourceFiles(full));
    } else if (/\.(ts|tsx|js|jsx|mjs)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

function mkTmp(prefix = 'interview-studio-test-'): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

describe('curriculum invariants & layer boundaries', () => {
  it('contains exact curriculum counts and zero /vote slugs', () => {
    expect(curriculumManifest.totalModules).toBe(280);
    expect(allModules).toHaveLength(280);
    expect(allGuides).toHaveLength(23);
    expect(practiceSurfaces).toHaveLength(6);

    const voteSlugs = allModules.filter(
      (m) => m.slug.includes('vote') || m.id.includes('/vote')
    );
    expect(voteSlugs).toHaveLength(0);
  });

  it('normalizes every guide to the GuidePlaybook V2 shape', () => {
    for (const g of allGuides) {
      expect(Array.isArray(g.loopStages)).toBe(true);
      expect(Array.isArray(g.curatedModules)).toBe(true);
      expect(Array.isArray(g.sources)).toBe(true);
      expect(['verified', 'general']).toContain(g.calibrationStatus);
    }
  });

  it('enforces pure layers: content/simulations/sandbox never import study-state, better-sqlite3 or fs/path', () => {
    const roots = ['content', 'simulations', 'sandbox'].map((d) =>
      path.resolve(process.cwd(), 'src', d)
    );
    // The MDX loader is the single sanctioned server-side file reader.
    const FS_EXEMPT = path.resolve(process.cwd(), 'src', 'content', 'mdx.ts');

    const alwaysForbidden = [
      /from\s+['"][^'"]*study-state/,
      /from\s+['"]better-sqlite3['"]/,
      /require\(\s*['"]better-sqlite3['"]\s*\)/,
      /import\(\s*['"][^'"]*study-state/,
    ];
    const fsForbidden = [
      /from\s+['"](?:node:)?fs(?:\/promises)?['"]/,
      /from\s+['"](?:node:)?path['"]/,
      /require\(\s*['"](?:node:)?(?:fs|path)['"]\s*\)/,
      /import\(\s*['"](?:node:)?(?:fs|path)['"]\s*\)/,
    ];

    let scanned = 0;
    for (const root of roots) {
      for (const filePath of collectSourceFiles(root)) {
        scanned += 1;
        const source = stripComments(fs.readFileSync(filePath, 'utf8'));
        const patterns =
          path.resolve(filePath) === FS_EXEMPT
            ? alwaysForbidden
            : [...alwaysForbidden, ...fsForbidden];
        for (const pattern of patterns) {
          expect(
            pattern.test(source),
            `Forbidden import matching ${pattern} found in ${filePath}`
          ).toBe(false);
        }
      }
    }
    expect(scanned).toBeGreaterThan(0);
  });
});

describe('spaced repetition math', () => {
  const fixedNow = new Date('2026-01-01T00:00:00.000Z');

  it('computes exact intervals for unseen, shaky, solid, and interview-ready', () => {
    expect(computeNextReview('unseen', 1, fixedNow)).toEqual({
      nextReviewAt: null,
      intervalDays: null,
    });

    const shaky = computeNextReview('shaky', 1, fixedNow);
    expect(shaky.intervalDays).toBe(1);
    expect(shaky.nextReviewAt).toBe('2026-01-02T00:00:00.000Z');

    expect(computeNextReview('solid', 1, fixedNow).intervalDays).toBe(5);
    expect(computeNextReview('solid', 2, fixedNow).intervalDays).toBe(10);
    expect(computeNextReview('solid', 3, fixedNow).intervalDays).toBe(20);
    expect(computeNextReview('solid', 5, fixedNow).intervalDays).toBe(20);

    expect(computeNextReview('interview-ready', 1, fixedNow).intervalDays).toBe(14);
    expect(computeNextReview('interview-ready', 2, fixedNow).intervalDays).toBe(28);
    expect(computeNextReview('interview-ready', 3, fixedNow).intervalDays).toBe(56);
    expect(computeNextReview('interview-ready', 4, fixedNow).intervalDays).toBe(60);
  });

  it('detects due timestamps accurately', () => {
    expect(isDueForReview(null, fixedNow)).toBe(false);
    expect(isDueForReview('2025-12-31T23:59:59.000Z', fixedNow)).toBe(true);
    expect(isDueForReview('2026-01-02T00:00:00.000Z', fixedNow)).toBe(false);
  });
});

describe('SRS V2 review transition (same-day re-rating guard)', () => {
  const t0 = new Date('2026-03-01T09:00:00.000Z');
  const plus = (ms: number) => new Date(t0.getTime() + ms);

  it('unseen -> active starts at reviewCount 1 and counts as a review', () => {
    const t = computeReviewTransition(null, { mastery: 'solid', confidence: 4 }, t0);
    expect(t).toMatchObject({ reviewCount: 1, isNewReview: true, lastReviewedAt: t0.toISOString() });
    const fromUnseen = computeReviewTransition(
      { mastery: 'unseen', lastReviewedAt: null, reviewCount: 0 },
      { mastery: 'interview-ready', confidence: 5 },
      t0
    );
    expect(fromUnseen.reviewCount).toBe(1);
    expect(fromUnseen.isNewReview).toBe(true);
  });

  it('re-rating within 12h does not increment reviewCount or move lastReviewedAt', () => {
    const first = computeReviewTransition(null, { mastery: 'solid', confidence: 3 }, t0);
    const existing = { mastery: first.mastery, lastReviewedAt: first.lastReviewedAt, reviewCount: first.reviewCount };
    const again = computeReviewTransition(
      existing,
      { mastery: 'interview-ready', confidence: 5 },
      plus(REVIEW_COOLDOWN_MS - 1)
    );
    expect(again.reviewCount).toBe(1);
    expect(again.isNewReview).toBe(false);
    expect(again.lastReviewedAt).toBe(t0.toISOString());
    expect(again.mastery).toBe('interview-ready');
    // 14-day interval (count 1), not the 28/56/60-day explosion
    expect(computeNextReview('interview-ready', again.reviewCount, plus(REVIEW_COOLDOWN_MS - 1)).intervalDays).toBe(14);
  });

  it('after the cooldown a re-rating is a new review and increments', () => {
    const existing = { mastery: 'solid' as const, lastReviewedAt: t0.toISOString(), reviewCount: 1 };
    const t = computeReviewTransition(existing, { mastery: 'solid', confidence: 4 }, plus(REVIEW_COOLDOWN_MS));
    expect(t.reviewCount).toBe(2);
    expect(t.isNewReview).toBe(true);
  });

  it('downgrading to shaky resets reviewCount to 1, and unseen resets to 0', () => {
    const existing = { mastery: 'interview-ready' as const, lastReviewedAt: t0.toISOString(), reviewCount: 4 };
    expect(
      computeReviewTransition(existing, { mastery: 'shaky', confidence: 2 }, plus(REVIEW_COOLDOWN_MS * 3)).reviewCount
    ).toBe(1);
    expect(
      computeReviewTransition(existing, { mastery: 'shaky', confidence: 2 }, plus(1000)).reviewCount
    ).toBe(1);
    const reset = computeReviewTransition(existing, { mastery: 'unseen', confidence: 1 }, plus(1000));
    expect(reset).toMatchObject({ reviewCount: 0, nextReviewAt: null, lastReviewedAt: null, isNewReview: false });
  });
});

describe('trimSubmissions', () => {
  it('keeps the newest N per (module, language)', () => {
    const mk = (i: number, moduleId: string, language: 'python' | 'typescript') => ({
      id: `${moduleId}-${language}-${i}`,
      moduleId,
      language,
      filesJson: '{}',
      passedCount: 0,
      totalCount: 0,
      updatedAt: String(100 - i),
    });
    const input = [
      ...Array.from({ length: 12 }, (_, i) => mk(i, 'm', 'python')),
      ...Array.from({ length: 3 }, (_, i) => mk(i, 'm', 'typescript')),
    ];
    const out = trimSubmissions(input, 10);
    expect(out.filter((s) => s.language === 'python')).toHaveLength(10);
    expect(out.filter((s) => s.language === 'typescript')).toHaveLength(3);
    expect(out.find((s) => s.id === 'm-python-11')).toBeUndefined();
  });
});

describe('SqliteStudyRepository', () => {
  const tempDirs: string[] = [];
  const repos: SqliteStudyRepository[] = [];
  const savedEnv = process.env.STUDY_DB_PATH;

  const open = (dbPath: string, options?: ConstructorParameters<typeof SqliteStudyRepository>[1]) => {
    const repo = new SqliteStudyRepository(dbPath, options);
    repos.push(repo);
    return repo;
  };

  beforeEach(() => {
    delete process.env.STUDY_DB_PATH;
  });

  afterEach(() => {
    for (const repo of repos.splice(0)) repo.close();
    for (const dir of tempDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
    if (savedEnv === undefined) delete process.env.STUDY_DB_PATH;
    else process.env.STUDY_DB_PATH = savedEnv;
    vi.restoreAllMocks();
  });

  it('persists progress, notes, submissions, stories, preferences and writes backup files', async () => {
    const tempDir = mkTmp();
    tempDirs.push(tempDir);
    const clock = { now: new Date('2026-03-01T09:00:00.000Z') };
    const repo = open(path.join(tempDir, 'study.db'), { now: () => clock.now });

    const initial = await repo.getFullSnapshot();
    expect(initial.preferences.activeGuideSlug).toBe('google/l4');
    expect(initial.preferences.theme).toBe('dark');
    expect(initial.notes).toEqual([]);

    const p1 = await repo.upsertProgress({ moduleId: MODULE_A, mastery: 'solid', confidence: 4 });
    expect(p1.reviewCount).toBe(1);
    expect(p1.nextReviewAt).not.toBeNull();

    // same-day re-rating: no increment
    const p2 = await repo.upsertProgress({ moduleId: MODULE_A, mastery: 'interview-ready', confidence: 5 });
    expect(p2.reviewCount).toBe(1);
    expect(p2.mastery).toBe('interview-ready');

    // next day: counts
    clock.now = new Date(clock.now.getTime() + 24 * 60 * 60 * 1000);
    const p3 = await repo.upsertProgress({ moduleId: MODULE_A, mastery: 'interview-ready', confidence: 5 });
    expect(p3.reviewCount).toBe(2);

    const note = await repo.upsertNote({
      moduleId: MODULE_A,
      sectionId: 'virtual-nodes',
      markdown: '150-200 vnodes per physical host keeps variance < 10%.',
      pinnedToQuickRef: true,
    });
    expect(note.id).toBeTruthy();
    expect(note.pinnedToQuickRef).toBe(true);

    const sub = await repo.saveSubmission({
      moduleId: MODULE_B,
      language: 'python',
      filesJson: JSON.stringify({ 'solution.py': 'def threeSum(nums): ...' }),
      passedCount: 4,
      totalCount: 4,
    });
    expect(sub.passedCount).toBe(4);

    const story = await repo.upsertStory({
      id: 'story-1',
      title: 'Zero-Downtime Shard Split',
      context: 'Hot partition at 85% CPU',
      action: 'Implemented consistent hashing vnode migration',
      result: 'Cut p99 latency by 62%',
      learning: 'Automate rebalance throttling early',
      signalsJson: JSON.stringify(['ownership', 'scale']),
      companyFitJson: JSON.stringify(['google/l4']),
    });
    expect(story.title).toBe('Zero-Downtime Shard Split');

    const prefs = await repo.updatePreferences({
      activeGuideSlug: 'anthropic/senior',
      preferredLang: 'python',
      cinemaDefault: true,
      theme: 'light',
    });
    expect(prefs.activeGuideSlug).toBe('anthropic/senior');
    expect(prefs.cinemaDefault).toBe(true);
    expect(prefs.theme).toBe('light');

    const snapshot = await repo.getFullSnapshot();
    expect(snapshot.progress[MODULE_A].mastery).toBe('interview-ready');
    expect(snapshot.notes).toHaveLength(1);
    expect(snapshot.submissions).toHaveLength(1);
    expect(snapshot.stories).toHaveLength(1);

    // Backups are async/debounced: flush, then assert.
    await repo.flushBackups();
    const jsonBackupPath = path.join(tempDir, 'backups', 'study-snapshot.json');
    const mdBackupPath = path.join(tempDir, 'backups', 'notes-rollup.md');
    expect(fs.existsSync(jsonBackupPath)).toBe(true);
    expect(fs.existsSync(mdBackupPath)).toBe(true);

    const parsedBackup = JSON.parse(fs.readFileSync(jsonBackupPath, 'utf8'));
    expect(parsedBackup.preferences.activeGuideSlug).toBe('anthropic/senior');
    expect(parsedBackup.notes).toHaveLength(1);
    expect(parsedBackup.reviewEvents).toHaveLength(2);

    const mdContent = fs.readFileSync(mdBackupPath, 'utf8');
    expect(mdContent).toContain('Consistent Hashing');
    expect(mdContent).toContain('[PINNED]');

    await repo.deleteNote(note.id);
    await repo.flushBackups();
    expect(fs.readFileSync(mdBackupPath, 'utf8')).toContain('No margin notes saved yet');
  });

  it('logs review_events only when a new review occurs', async () => {
    const clock = { now: new Date('2026-03-01T09:00:00.000Z') };
    const repo = open(':memory:', { now: () => clock.now });

    await repo.upsertProgress({ moduleId: MODULE_A, mastery: 'solid', confidence: 3 }); // new (unseen->active)
    await repo.upsertProgress({ moduleId: MODULE_A, mastery: 'solid', confidence: 4 }); // re-rate, no event
    await repo.upsertProgress({ moduleId: MODULE_A, mastery: 'interview-ready', confidence: 5 }); // re-rate, no event
    expect(repo.listReviewEvents(MODULE_A)).toHaveLength(1);

    clock.now = new Date(clock.now.getTime() + REVIEW_COOLDOWN_MS + 1);
    await repo.upsertProgress({ moduleId: MODULE_A, mastery: 'solid', confidence: 4 }); // new review
    const events = repo.listReviewEvents(MODULE_A);
    expect(events).toHaveLength(2);
    expect(events.map((e) => e.mastery)).toEqual(['solid', 'solid']);

    await repo.upsertProgress({ moduleId: MODULE_A, mastery: 'unseen', confidence: 1 }); // reset: no event
    expect(repo.listReviewEvents(MODULE_A)).toHaveLength(2);
    expect(repo.listReviewEvents(MODULE_B)).toHaveLength(0);
  });

  it('trims submissions to the latest 10 per (module, language) in snapshots', async () => {
    const clock = { now: new Date('2026-03-01T09:00:00.000Z') };
    const repo = open(':memory:', { now: () => clock.now });
    for (let i = 0; i < 12; i += 1) {
      clock.now = new Date(clock.now.getTime() + 1000);
      await repo.saveSubmission({
        moduleId: MODULE_B,
        language: 'python',
        filesJson: JSON.stringify({ n: i }),
        passedCount: i,
        totalCount: 12,
      });
    }
    await repo.saveSubmission({ moduleId: MODULE_B, language: 'typescript', filesJson: '{}', passedCount: 0, totalCount: 0 });
    const { submissions } = await repo.getFullSnapshot();
    const py = submissions.filter((s) => s.language === 'python');
    expect(py).toHaveLength(10);
    expect(py[0].passedCount).toBe(11); // newest first
    expect(submissions.filter((s) => s.language === 'typescript')).toHaveLength(1);
  });

  it('migrates a legacy (user_version 0) database to v1 with an append-only review_events table', () => {
    const tempDir = mkTmp();
    tempDirs.push(tempDir);
    const dbPath = path.join(tempDir, 'legacy.db');

    const legacy = new Database(dbPath);
    legacy.exec(`CREATE TABLE module_progress (
      module_id TEXT PRIMARY KEY, mastery TEXT NOT NULL DEFAULT 'unseen',
      confidence INTEGER NOT NULL DEFAULT 1, last_reviewed_at TEXT, next_review_at TEXT,
      review_count INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL)`);
    legacy
      .prepare(`INSERT INTO module_progress VALUES (?, 'solid', 3, NULL, NULL, 2, '2026-01-01T00:00:00.000Z')`)
      .run(MODULE_A);
    expect(legacy.pragma('user_version', { simple: true })).toBe(0);
    legacy.close();

    const repo = open(dbPath);
    expect(repo.getSchemaVersion()).toBe(LATEST_SCHEMA_VERSION);
    expect(LATEST_SCHEMA_VERSION).toBeGreaterThanOrEqual(1);
    repo.close();

    const raw = new Database(dbPath, { readonly: true });
    const cols = raw.prepare(`PRAGMA table_info(review_events)`).all() as Array<{ name: string; pk: number; notnull: number }>;
    expect(cols.map((c) => c.name)).toEqual(['id', 'module_id', 'mastery', 'reviewed_at']);
    expect(cols.find((c) => c.name === 'id')?.pk).toBe(1);
    expect(cols.every((c) => c.notnull === 1 || c.pk === 1)).toBe(true);
    expect((raw.prepare('SELECT COUNT(*) c FROM module_progress').get() as { c: number }).c).toBe(1);
    raw.close();

    // idempotent reopen
    const again = open(dbPath);
    expect(again.getSchemaVersion()).toBe(LATEST_SCHEMA_VERSION);
  });

  it('honors STUDY_DB_PATH for the default database path and repository singleton', async () => {
    const tempDir = mkTmp();
    tempDirs.push(tempDir);
    const target = path.join(tempDir, 'env-study.db');
    process.env.STUDY_DB_PATH = target;

    expect(getDefaultDbPath()).toBe(path.resolve(target));
    const repo = getStudyRepository();
    repos.push(repo);
    await repo.upsertProgress({ moduleId: MODULE_A, mastery: 'shaky', confidence: 2 });
    expect(fs.existsSync(target)).toBe(true);

    process.env.STUDY_DB_PATH = ':memory:';
    expect(getDefaultDbPath()).toBe(':memory:');
  });

  it(":memory: databases never write backups (or touch cwd/data/backups)", async () => {
    const cwdSnapshot = path.join(process.cwd(), 'data', 'backups', 'study-snapshot.json');
    const before = fs.existsSync(cwdSnapshot) ? fs.statSync(cwdSnapshot).mtimeMs : null;

    const repo = open(':memory:', { backupDebounceMs: 0 });
    await repo.upsertProgress({ moduleId: MODULE_A, mastery: 'solid', confidence: 3 });
    await repo.upsertNote({ moduleId: MODULE_A, sectionId: 's', markdown: 'x', pinnedToQuickRef: false });
    await new Promise((r) => setTimeout(r, 20));
    await repo.flushBackups();

    const after = fs.existsSync(cwdSnapshot) ? fs.statSync(cwdSnapshot).mtimeMs : null;
    expect(after).toBe(before);
  });

  it('never fails a committed mutation when the backup writer fails', async () => {
    const tempDir = mkTmp();
    tempDirs.push(tempDir);
    const blocker = path.join(tempDir, 'not-a-dir');
    fs.writeFileSync(blocker, 'file');
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const repo = open(path.join(tempDir, 'study.db'), { backupsDir: path.join(blocker, 'backups') });
    const record = await repo.upsertProgress({ moduleId: MODULE_A, mastery: 'solid', confidence: 3 });
    expect(record.reviewCount).toBe(1);
    await expect(repo.flushBackups()).resolves.toBeUndefined();
    expect(errSpy).toHaveBeenCalled();
    expect((await repo.getFullSnapshot()).progress[MODULE_A].mastery).toBe('solid');
  });

  it('does not write backups synchronously on the mutation path', async () => {
    const tempDir = mkTmp();
    tempDirs.push(tempDir);
    const repo = open(path.join(tempDir, 'study.db'), { backupDebounceMs: 5_000 });
    await repo.upsertProgress({ moduleId: MODULE_A, mastery: 'solid', confidence: 3 });
    expect(fs.existsSync(path.join(tempDir, 'backups', 'study-snapshot.json'))).toBe(false);
    await repo.flushBackups();
    expect(fs.existsSync(path.join(tempDir, 'backups', 'study-snapshot.json'))).toBe(true);
  });

  it('migrates a v1 database without theme column to v2 with default dark theme', async () => {
    const tempDir = mkTmp();
    tempDirs.push(tempDir);
    const dbPath = path.join(tempDir, 'v1-legacy.db');

    const legacy = new Database(dbPath);
    legacy.exec(`CREATE TABLE user_preferences (
      id TEXT PRIMARY KEY,
      active_guide_slug TEXT NOT NULL DEFAULT 'google/l4',
      preferred_lang TEXT NOT NULL DEFAULT 'typescript',
      cinema_default INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    )`);
    legacy
      .prepare(
        `INSERT INTO user_preferences VALUES ('default', 'meta/e5', 'python', 0, '2026-01-01T00:00:00.000Z')`
      )
      .run();
    legacy.exec(`CREATE TABLE review_events (
      id TEXT PRIMARY KEY,
      module_id TEXT NOT NULL,
      mastery TEXT NOT NULL,
      reviewed_at TEXT NOT NULL
    )`);
    legacy.pragma('user_version = 1');
    legacy.close();

    const repo = open(dbPath);
    expect(repo.getSchemaVersion()).toBe(LATEST_SCHEMA_VERSION);
    const snap = await repo.getFullSnapshot();
    expect(snap.preferences.theme).toBe('dark');
    expect(snap.preferences.activeGuideSlug).toBe('meta/e5');

    const updated = await repo.updatePreferences({ theme: 'light' });
    expect(updated.theme).toBe('light');
  });
});

describe('/api/study route guards', () => {
  const tempDirs: string[] = [];
  const savedEnv = process.env.STUDY_DB_PATH;

  afterEach(() => {
    if (savedEnv === undefined) delete process.env.STUDY_DB_PATH;
    else process.env.STUDY_DB_PATH = savedEnv;
    for (const dir of tempDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
  });

  const post = (url: string, body: unknown, headers: Record<string, string> = { 'content-type': 'application/json' }) =>
    new Request(`http://localhost${url}`, { method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body) });

  it('rejects unknown modules (400), non-JSON content types (415) and malformed JSON (400)', async () => {
    const tempDir = mkTmp();
    tempDirs.push(tempDir);
    process.env.STUDY_DB_PATH = path.join(tempDir, 'route.db');

    const progress = await import('@/app/api/study/progress/route');
    const notes = await import('@/app/api/study/notes/route');
    const submissions = await import('@/app/api/study/submissions/route');
    expect(getModuleById(MODULE_A)).toBeDefined();

    expect((await progress.POST(post('/p', { moduleId: 'nope/not/real', mastery: 'solid' }))).status).toBe(400);
    expect((await notes.POST(post('/n', { moduleId: 'nope/not/real', sectionId: 's', markdown: 'x' }))).status).toBe(400);
    expect(
      (await submissions.POST(post('/s', { moduleId: 'nope/not/real', language: 'python', filesJson: '{}' }))).status
    ).toBe(400);

    expect(
      (await progress.POST(post('/p', { moduleId: MODULE_A, mastery: 'solid' }, { 'content-type': 'text/plain' }))).status
    ).toBe(415);
    expect((await progress.POST(post('/p', '{not json'))).status).toBe(400);

    const ok = await progress.POST(post('/p', { moduleId: MODULE_A, mastery: 'solid', confidence: 4 }));
    expect(ok.status).toBe(200);
    expect((await ok.json()).reviewCount).toBe(1);

    const preferences = await import('@/app/api/study/preferences/route');
    expect((await preferences.POST(post('/pref', { theme: 'sepia' }))).status).toBe(400);
    const prefOk = await preferences.POST(post('/pref', { theme: 'light' }));
    expect(prefOk.status).toBe(200);
    expect((await prefOk.json()).theme).toBe('light');

    const stories = await import('@/app/api/study/stories/route');
    const story = { title: 'Pager fire', context: 'c', action: 'a', result: 'r', learning: 'l', signalsJson: '["ownership"]', companyFitJson: '[]' };
    expect((await stories.POST(post('/st', { ...story, title: ' ' }))).status).toBe(400);
    expect((await stories.POST(post('/st', { ...story, signalsJson: '{"no":1}' }))).status).toBe(400);
    const { id } = await (await stories.POST(post('/st', story))).json();
    const edited = await (await stories.POST(post('/st', { ...story, id, title: 'Renamed' }))).json();
    expect(edited).toMatchObject({ id, title: 'Renamed' });
    expect((await getStudyRepository().getFullSnapshot()).stories).toHaveLength(1);
    expect((await stories.DELETE(post('/st', { id }))).status).toBe(200);
    expect((await getStudyRepository().getFullSnapshot()).stories).toHaveLength(0);

    const practice = await import('@/app/api/study/practice/route');
    const session = { kind: 'quiz', moduleId: null, title: 'Mixed', durationSec: 60, score: 80, detailJson: '{}' };
    expect((await practice.POST(post('/pr', { ...session, kind: 'karaoke' }))).status).toBe(400);
    expect((await practice.POST(post('/pr', { ...session, score: 101 }))).status).toBe(400);
    expect((await practice.POST(post('/pr', { ...session, moduleId: 'nope/not/real' }))).status).toBe(400);
    expect((await practice.POST(post('/pr', session))).status).toBe(200);
    expect((await getStudyRepository().getFullSnapshot()).practice).toMatchObject([{ kind: 'quiz', score: 80 }]);

    getStudyRepository().close();
  });
});

describe('MDX lesson loader (Contract A)', () => {
  const tempDirs: string[] = [];
  afterEach(() => {
    for (const dir of tempDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
  });

  const frontmatter = (id: string, extra = '') => `---
id: ${id}
subtitle: A test lesson
readingMinutes: 5
layout: editorial
tier: 1
sections:
  - id: intro
    title: Intro
    checkpoint:
      prompt: Pick one
      options: [a, b]
      correctIndex: 1
      explanation: because
${extra}---
`;

  function writeLesson(root: string, id: string, source: string) {
    const file = path.join(root, `${id}.mdx`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, source);
  }

  it('validates frontmatter, evaluates MDX + GFM and binds semantic components', async () => {
    const root = mkTmp('lessons-');
    tempDirs.push(root);
    writeLesson(
      root,
      'demo/topic/hello',
      `${frontmatter('demo/topic/hello')}
<Section id="intro" title="Intro">

Some **bold** prose with \`code\`.

| a | b |
|---|---|
| 1 | 2 |

<Callout tone="tip" title="Heads up">Careful.</Callout>

<BackOfEnvelope items={[{label: 'QPS', formula: '10M / 86400', result: '~115'}]} />

<TradeoffTable headers={['A','B']} rows={[['x','y']]} />

<FollowUps items={[{question: 'Why?', signal: 'Explains X', redFlag: 'Hand-waves'}]} />

</Section>
`
    );

    const lesson = await loadMdxLesson('demo/topic/hello', { lessonsDir: root });
    expect(lesson).not.toBeNull();
    expect(lesson!.frontmatter.sections[0].checkpoint?.correctIndex).toBe(1);

    const html = renderToStaticMarkup(createElement('div', null, lesson!.content));
    expect(html).toContain('data-section-id="intro"');
    expect(html).toContain('<table');
    expect(html).toContain('data-callout-tone="tip"');
    expect(html).toContain('10M / 86400');
    expect(html).toContain('Strong signal');
  });

  it('returns null for missing files and traversal attempts; throws on invalid frontmatter', async () => {
    const root = mkTmp('lessons-');
    tempDirs.push(root);
    expect(await loadMdxLesson('nope/missing', { lessonsDir: root })).toBeNull();
    expect(await loadMdxLesson('../../etc/passwd', { lessonsDir: root })).toBeNull();

    writeLesson(root, 'demo/bad', `---\nid: demo/bad\nlayout: editorial\n---\nhi`);
    await expect(loadMdxLesson('demo/bad', { lessonsDir: root })).rejects.toThrow(/Invalid frontmatter/);

    writeLesson(root, 'demo/mismatch', `${frontmatter('demo/other')}hi`);
    await expect(loadMdxLesson('demo/mismatch', { lessonsDir: root })).rejects.toThrow(/does not match/);
  });

  it('LessonFrontmatterSchema rejects out-of-range correctIndex and duplicate section ids', () => {
    const base = {
      id: 'a/b/c', subtitle: '', readingMinutes: 3, layout: 'coding', tier: 2,
      sections: [{ id: 'one', title: 'One' }],
    };
    expect(LessonFrontmatterSchema.safeParse(base).success).toBe(true);
    expect(LessonFrontmatterSchema.safeParse({ ...base, tier: 4 }).success).toBe(false);
    expect(
      LessonFrontmatterSchema.safeParse({
        ...base,
        sections: [{ id: 'one', title: 'One', checkpoint: { prompt: 'p', options: ['a', 'b'], correctIndex: 2, explanation: 'e' } }],
      }).success
    ).toBe(false);
    expect(
      LessonFrontmatterSchema.safeParse({ ...base, sections: [{ id: 'one', title: 'A' }, { id: 'one', title: 'B' }] }).success
    ).toBe(false);
  });
});
