import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { desc, eq, asc } from 'drizzle-orm';
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import type { MasteryLevel } from '@/content/types';
import { getModuleById } from '@/content/curriculum';
import {
  behavioralStories,
  codeSubmissions,
  moduleProgress,
  practiceSessions,
  reviewEvents,
  sectionNotes,
  userPreferences,
} from './schema';
import {
  MAX_PRACTICE_SESSIONS,
  trimSubmissions,
  type BehavioralStoryRecord,
  type CodeSubmissionRecord,
  type ModuleProgressRecord,
  type PracticeKind,
  type PracticeSessionRecord,
  type ReviewEventRecord,
  type SectionNoteRecord,
  type StudyRepository,
  type StudySnapshot,
  type ThemePreference,
  type UserPreferencesRecord,
} from './repository';
import { computeReviewTransition } from './spacedRepetition';

const DEFAULT_GUIDE_SLUG = 'google/l4';

const DDL_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS module_progress (
    module_id TEXT PRIMARY KEY,
    mastery TEXT NOT NULL DEFAULT 'unseen',
    confidence INTEGER NOT NULL DEFAULT 1,
    last_reviewed_at TEXT,
    next_review_at TEXT,
    review_count INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS section_notes (
    id TEXT PRIMARY KEY,
    module_id TEXT NOT NULL,
    section_id TEXT NOT NULL,
    markdown TEXT NOT NULL,
    pinned_to_quick_ref INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_section_notes_module ON section_notes (module_id)`,
  `CREATE TABLE IF NOT EXISTS code_submissions (
    id TEXT PRIMARY KEY,
    module_id TEXT NOT NULL,
    language TEXT NOT NULL,
    files_json TEXT NOT NULL,
    passed_count INTEGER NOT NULL DEFAULT 0,
    total_count INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_code_submissions_module ON code_submissions (module_id)`,
  `CREATE TABLE IF NOT EXISTS behavioral_stories (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    context TEXT NOT NULL,
    action TEXT NOT NULL,
    result TEXT NOT NULL,
    learning TEXT NOT NULL,
    signals_json TEXT NOT NULL DEFAULT '[]',
    company_fit_json TEXT NOT NULL DEFAULT '[]',
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS user_preferences (
    id TEXT PRIMARY KEY,
    active_guide_slug TEXT NOT NULL DEFAULT '${DEFAULT_GUIDE_SLUG}',
    preferred_lang TEXT NOT NULL DEFAULT 'typescript',
    cinema_default INTEGER NOT NULL DEFAULT 0,
    theme TEXT NOT NULL DEFAULT 'dark',
    updated_at TEXT NOT NULL
  )`,
];

function writeFileAtomic(targetPath: string, content: string): void {
  const dir = path.dirname(targetPath);
  fs.mkdirSync(dir, { recursive: true });
  const tempPath = path.join(
    dir,
    `.${path.basename(targetPath)}.${process.pid}.${Date.now()}.${crypto.randomBytes(4).toString('hex')}.tmp`
  );
  fs.writeFileSync(tempPath, content, 'utf8');
  fs.renameSync(tempPath, targetPath);
}

async function writeFileAtomicAsync(targetPath: string, content: string): Promise<void> {
  const dir = path.dirname(targetPath);
  const tempPath = path.join(
    dir,
    `.${path.basename(targetPath)}.${process.pid}.${Date.now()}.${crypto.randomBytes(4).toString('hex')}.tmp`
  );
  try {
    await fs.promises.writeFile(tempPath, content, 'utf8');
    await fs.promises.rename(tempPath, targetPath);
  } catch (err) {
    await fs.promises.rm(tempPath, { force: true }).catch(() => undefined);
    throw err;
  }
}

function formatNotesRollupMarkdown(snapshot: StudySnapshot): string {
  const lines: string[] = [
    '# Interview Studio — Personal Notes Rollup',
    '',
    `Generated: ${new Date().toISOString()}`,
    `Active Lens: \`${snapshot.preferences.activeGuideSlug}\` | Preferred Language: \`${snapshot.preferences.preferredLang}\``,
    '',
  ];

  if (snapshot.notes.length === 0) {
    lines.push('_No margin notes saved yet._', '');
    return lines.join('\n');
  }

  const notesByModule = new Map<string, SectionNoteRecord[]>();
  for (const note of snapshot.notes) {
    const existing = notesByModule.get(note.moduleId) ?? [];
    existing.push(note);
    notesByModule.set(note.moduleId, existing);
  }

  for (const [moduleId, moduleNotes] of notesByModule.entries()) {
    const mod = getModuleById(moduleId);
    const title = mod ? `${mod.title} (\`${moduleId}\`)` : `\`${moduleId}\``;
    lines.push(`## ${title}`, '');
    for (const note of moduleNotes) {
      const pinTag = note.pinnedToQuickRef ? ' [PINNED]' : '';
      lines.push(`### Section: \`${note.sectionId}\`${pinTag}`);
      lines.push(`_Updated: ${note.updatedAt}_`, '');
      lines.push(note.markdown.trim(), '');
    }
  }

  return lines.join('\n');
}

/**
 * Resolution order: STUDY_DB_PATH env (':memory:' allowed) -> <cwd>/data/study.db.
 * Tests and Playwright smoke runs MUST set STUDY_DB_PATH so they never touch
 * the real study database.
 */
export function getDefaultDbPath(): string {
  const fromEnv = process.env.STUDY_DB_PATH?.trim();
  if (fromEnv) {
    return fromEnv === ':memory:' ? fromEnv : path.resolve(/*turbopackIgnore: true*/ fromEnv);
  }
  return path.join(process.cwd(), 'data', 'study.db');
}

/**
 * Versioned migrations keyed by PRAGMA user_version. Index i migrates
 * version i -> i + 1. The base tables above are idempotent (IF NOT EXISTS) and
 * predate versioning, so legacy databases start at version 0.
 */
const MIGRATIONS: Array<(sqlite: Database.Database) => void> = [
  // v1: append-only review event log.
  (sqlite) => {
    sqlite.exec(`CREATE TABLE IF NOT EXISTS review_events (
      id TEXT PRIMARY KEY,
      module_id TEXT NOT NULL,
      mastery TEXT NOT NULL,
      reviewed_at TEXT NOT NULL
    )`);
    sqlite.exec(
      `CREATE INDEX IF NOT EXISTS idx_review_events_module ON review_events (module_id, reviewed_at)`
    );
  },
  // v2: persisted UI theme preference ('dark' default, 'light' optional).
  (sqlite) => {
    const cols = sqlite.prepare(`PRAGMA table_info(user_preferences)`).all() as Array<{
      name: string;
    }>;
    if (!cols.some((c) => c.name === 'theme')) {
      sqlite.exec(`ALTER TABLE user_preferences ADD COLUMN theme TEXT NOT NULL DEFAULT 'dark'`);
    }
  },
  // v3: finished practice sessions.
  (sqlite) => {
    sqlite.exec(`CREATE TABLE IF NOT EXISTS practice_sessions (
      id TEXT PRIMARY KEY,
      kind TEXT NOT NULL,
      module_id TEXT,
      title TEXT NOT NULL,
      duration_sec INTEGER NOT NULL DEFAULT 0,
      score INTEGER NOT NULL DEFAULT 0,
      detail_json TEXT NOT NULL DEFAULT '{}',
      updated_at TEXT NOT NULL
    )`);
    sqlite.exec(
      `CREATE INDEX IF NOT EXISTS idx_practice_sessions_updated ON practice_sessions (updated_at)`
    );
  },
];

function normalizeTheme(value: unknown): ThemePreference {
  return value === 'light' ? 'light' : 'dark';
}

export const LATEST_SCHEMA_VERSION = MIGRATIONS.length;

export interface SqliteStudyRepositoryOptions {
  /** Clock injection for deterministic SRS tests. */
  now?: () => Date;
  /** Override backups directory; `null` disables backups. Defaults to <db dir>/backups (disabled for ':memory:'). */
  backupsDir?: string | null;
  /** Debounce window for the async backup writer (ms). Default 400. */
  backupDebounceMs?: number;
}

export class SqliteStudyRepository implements StudyRepository {
  private readonly dbPath: string;
  private readonly backupsDir: string | null;
  private readonly sqlite: Database.Database;
  private readonly db: BetterSQLite3Database;
  private readonly now: () => Date;
  private readonly backupDebounceMs: number;
  private backupTimer: ReturnType<typeof setTimeout> | null = null;
  private backupChain: Promise<void> = Promise.resolve();
  private closed = false;

  constructor(
    dbPath: string = getDefaultDbPath(),
    options: SqliteStudyRepositoryOptions = {}
  ) {
    this.dbPath = dbPath;
    this.now = options.now ?? (() => new Date());
    this.backupDebounceMs = options.backupDebounceMs ?? 400;

    if (options.backupsDir !== undefined) {
      this.backupsDir = options.backupsDir;
    } else if (dbPath === ':memory:') {
      this.backupsDir = null;
    } else {
      this.backupsDir = path.join(path.dirname(dbPath), 'backups');
    }

    if (dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    }

    this.sqlite = new Database(dbPath);
    if (dbPath !== ':memory:') {
      this.sqlite.pragma('journal_mode = WAL');
    }

    for (const stmt of DDL_STATEMENTS) {
      this.sqlite.exec(stmt);
    }
    this.migrate();

    this.db = drizzle(this.sqlite);
    this.ensureDefaultPreferences();
  }

  private migrate(): void {
    const current = Number(this.sqlite.pragma('user_version', { simple: true })) || 0;
    for (let v = current; v < MIGRATIONS.length; v += 1) {
      this.sqlite.transaction(() => {
        MIGRATIONS[v](this.sqlite);
        this.sqlite.pragma(`user_version = ${v + 1}`);
      })();
    }
  }

  getSchemaVersion(): number {
    return Number(this.sqlite.pragma('user_version', { simple: true })) || 0;
  }

  listReviewEvents(moduleId?: string): ReviewEventRecord[] {
    const q = this.db.select().from(reviewEvents);
    const rows = (moduleId ? q.where(eq(reviewEvents.moduleId, moduleId)) : q)
      .orderBy(asc(reviewEvents.reviewedAt))
      .all();
    return rows.map((r) => ({
      id: r.id,
      moduleId: r.moduleId,
      mastery: r.mastery as MasteryLevel,
      reviewedAt: r.reviewedAt,
    }));
  }

  private ensureDefaultPreferences(): UserPreferencesRecord {
    const existing = this.db
      .select()
      .from(userPreferences)
      .where(eq(userPreferences.id, 'default'))
      .get();

    if (existing) {
      return {
        id: existing.id,
        activeGuideSlug: existing.activeGuideSlug,
        preferredLang: existing.preferredLang as 'python' | 'typescript',
        cinemaDefault: Boolean(existing.cinemaDefault),
        theme: normalizeTheme(existing.theme),
        updatedAt: existing.updatedAt,
      };
    }

    const now = new Date().toISOString();
    const created: UserPreferencesRecord = {
      id: 'default',
      activeGuideSlug: DEFAULT_GUIDE_SLUG,
      preferredLang: 'typescript',
      cinemaDefault: false,
      theme: 'dark',
      updatedAt: now,
    };

    this.db
      .insert(userPreferences)
      .values({
        id: created.id,
        activeGuideSlug: created.activeGuideSlug,
        preferredLang: created.preferredLang,
        cinemaDefault: created.cinemaDefault,
        theme: created.theme,
        updatedAt: created.updatedAt,
      })
      .run();

    return created;
  }

  /**
   * Backups are best-effort and OFF the request path: mutations only arm a
   * debounce timer; the snapshot read + file writes happen later, and any
   * failure is logged, never thrown into a committed HTTP mutation.
   */
  private scheduleBackup(): void {
    if (!this.backupsDir || this.closed || this.backupTimer) return;
    this.backupTimer = setTimeout(() => {
      this.backupTimer = null;
      this.backupChain = this.backupChain.then(() => this.writeBackupsAsync());
    }, this.backupDebounceMs);
    this.backupTimer.unref?.();
  }

  private buildBackupPayload(): { json: string; markdown: string } {
    const snapshot = this.readSnapshotSync();
    return {
      json: JSON.stringify({ ...snapshot, reviewEvents: this.listReviewEvents() }, null, 2),
      markdown: formatNotesRollupMarkdown(snapshot),
    };
  }

  private async writeBackupsAsync(): Promise<void> {
    const dir = this.backupsDir;
    if (!dir || this.closed) return;
    try {
      const { json, markdown } = this.buildBackupPayload();
      await fs.promises.mkdir(dir, { recursive: true });
      await writeFileAtomicAsync(path.join(dir, 'study-snapshot.json'), json);
      await writeFileAtomicAsync(path.join(dir, 'notes-rollup.md'), markdown);
    } catch (err) {
      console.error('[study-state] backup write failed (non-fatal):', err);
    }
  }

  /** Writes any pending backup now and waits for in-flight writes. Used by tests and graceful shutdown. */
  async flushBackups(): Promise<void> {
    if (this.backupTimer) {
      clearTimeout(this.backupTimer);
      this.backupTimer = null;
      this.backupChain = this.backupChain.then(() => this.writeBackupsAsync());
    }
    await this.backupChain;
  }

  private readSnapshotSync(): StudySnapshot {
    const progressRows = this.db.select().from(moduleProgress).all();
    const progress: Record<string, ModuleProgressRecord> = {};
    for (const row of progressRows) {
      progress[row.moduleId] = {
        moduleId: row.moduleId,
        mastery: row.mastery as MasteryLevel,
        confidence: row.confidence,
        lastReviewedAt: row.lastReviewedAt,
        nextReviewAt: row.nextReviewAt,
        reviewCount: row.reviewCount,
        updatedAt: row.updatedAt,
      };
    }

    const notesRows = this.db
      .select()
      .from(sectionNotes)
      .orderBy(desc(sectionNotes.updatedAt))
      .all();

    const notes: SectionNoteRecord[] = notesRows.map((row) => ({
      id: row.id,
      moduleId: row.moduleId,
      sectionId: row.sectionId,
      markdown: row.markdown,
      pinnedToQuickRef: Boolean(row.pinnedToQuickRef),
      updatedAt: row.updatedAt,
    }));

    const submissionRows = this.db
      .select()
      .from(codeSubmissions)
      .orderBy(desc(codeSubmissions.updatedAt))
      .all();

    const submissions: CodeSubmissionRecord[] = trimSubmissions(
      submissionRows.map((row) => ({
        id: row.id,
        moduleId: row.moduleId,
        language: row.language as 'python' | 'typescript',
        filesJson: row.filesJson,
        passedCount: row.passedCount,
        totalCount: row.totalCount,
        updatedAt: row.updatedAt,
      }))
    );

    const storyRows = this.db
      .select()
      .from(behavioralStories)
      .orderBy(desc(behavioralStories.updatedAt))
      .all();

    const stories: BehavioralStoryRecord[] = storyRows.map((row) => ({
      id: row.id,
      title: row.title,
      context: row.context,
      action: row.action,
      result: row.result,
      learning: row.learning,
      signalsJson: row.signalsJson,
      companyFitJson: row.companyFitJson,
      updatedAt: row.updatedAt,
    }));

    const practice: PracticeSessionRecord[] = this.db
      .select()
      .from(practiceSessions)
      .orderBy(desc(practiceSessions.updatedAt))
      .limit(MAX_PRACTICE_SESSIONS)
      .all()
      .map((row) => ({ ...row, kind: row.kind as PracticeKind }));

    const preferences = this.ensureDefaultPreferences();

    return {
      progress,
      notes,
      submissions,
      stories,
      practice,
      preferences,
    };
  }

  async getFullSnapshot(): Promise<StudySnapshot> {
    return this.readSnapshotSync();
  }

  async upsertProgress(input: {
    moduleId: string;
    mastery: MasteryLevel;
    confidence: number;
  }): Promise<ModuleProgressRecord> {
    const now = this.now();

    const write = this.sqlite.transaction((): ModuleProgressRecord => {
      const existing = this.db
        .select()
        .from(moduleProgress)
        .where(eq(moduleProgress.moduleId, input.moduleId))
        .get();

      const t = computeReviewTransition(
        existing
          ? {
              mastery: existing.mastery as MasteryLevel,
              lastReviewedAt: existing.lastReviewedAt,
              reviewCount: existing.reviewCount,
            }
          : null,
        { mastery: input.mastery, confidence: input.confidence },
        now
      );

      const rec: ModuleProgressRecord = {
        moduleId: input.moduleId,
        mastery: t.mastery,
        confidence: t.confidence,
        lastReviewedAt: t.lastReviewedAt,
        nextReviewAt: t.nextReviewAt,
        reviewCount: t.reviewCount,
        updatedAt: now.toISOString(),
      };

      this.db
        .insert(moduleProgress)
        .values(rec)
        .onConflictDoUpdate({
          target: moduleProgress.moduleId,
          set: {
            mastery: rec.mastery,
            confidence: rec.confidence,
            lastReviewedAt: rec.lastReviewedAt,
            nextReviewAt: rec.nextReviewAt,
            reviewCount: rec.reviewCount,
            updatedAt: rec.updatedAt,
          },
        })
        .run();

      if (t.isNewReview) {
        this.db
          .insert(reviewEvents)
          .values({
            id: crypto.randomUUID(),
            moduleId: rec.moduleId,
            mastery: rec.mastery,
            reviewedAt: now.toISOString(),
          })
          .run();
      }
      return rec;
    });

    const record = write();
    this.scheduleBackup();
    return record;
  }
  async upsertNote(input: {
    id?: string;
    moduleId: string;
    sectionId: string;
    markdown: string;
    pinnedToQuickRef: boolean;
  }): Promise<SectionNoteRecord> {
    const nowIso = this.now().toISOString();
    const noteId = input.id && input.id.trim().length > 0 ? input.id : crypto.randomUUID();

    const record: SectionNoteRecord = {
      id: noteId,
      moduleId: input.moduleId,
      sectionId: input.sectionId,
      markdown: input.markdown,
      pinnedToQuickRef: Boolean(input.pinnedToQuickRef),
      updatedAt: nowIso,
    };

    this.db
      .insert(sectionNotes)
      .values({
        id: record.id,
        moduleId: record.moduleId,
        sectionId: record.sectionId,
        markdown: record.markdown,
        pinnedToQuickRef: record.pinnedToQuickRef,
        updatedAt: record.updatedAt,
      })
      .onConflictDoUpdate({
        target: sectionNotes.id,
        set: {
          moduleId: record.moduleId,
          sectionId: record.sectionId,
          markdown: record.markdown,
          pinnedToQuickRef: record.pinnedToQuickRef,
          updatedAt: record.updatedAt,
        },
      })
      .run();

    this.scheduleBackup();
    return record;
  }

  async deleteStory(id: string): Promise<void> {
    this.db.delete(behavioralStories).where(eq(behavioralStories.id, id)).run();
    this.scheduleBackup();
  }

  async savePracticeSession(
    input: Omit<PracticeSessionRecord, 'id' | 'updatedAt'>
  ): Promise<PracticeSessionRecord> {
    const record: PracticeSessionRecord = {
      ...input,
      id: crypto.randomUUID(),
      updatedAt: this.now().toISOString(),
    };
    this.db.insert(practiceSessions).values(record).run();
    this.scheduleBackup();
    return record;
  }

  async deleteNote(id: string): Promise<void> {
    this.db.delete(sectionNotes).where(eq(sectionNotes.id, id)).run();
    this.scheduleBackup();
  }

  async saveSubmission(input: {
    moduleId: string;
    language: 'python' | 'typescript';
    filesJson: string;
    passedCount: number;
    totalCount: number;
  }): Promise<CodeSubmissionRecord> {
    const nowIso = this.now().toISOString();
    const record: CodeSubmissionRecord = {
      id: crypto.randomUUID(),
      moduleId: input.moduleId,
      language: input.language,
      filesJson: input.filesJson,
      passedCount: input.passedCount,
      totalCount: input.totalCount,
      updatedAt: nowIso,
    };

    this.db.insert(codeSubmissions).values(record).run();
    this.scheduleBackup();
    return record;
  }

  async upsertStory(
    input: Omit<BehavioralStoryRecord, 'updatedAt'>
  ): Promise<BehavioralStoryRecord> {
    const nowIso = this.now().toISOString();
    const storyId = input.id && input.id.trim().length > 0 ? input.id : crypto.randomUUID();

    const record: BehavioralStoryRecord = {
      ...input,
      id: storyId,
      updatedAt: nowIso,
    };

    this.db
      .insert(behavioralStories)
      .values(record)
      .onConflictDoUpdate({
        target: behavioralStories.id,
        set: {
          title: record.title,
          context: record.context,
          action: record.action,
          result: record.result,
          learning: record.learning,
          signalsJson: record.signalsJson,
          companyFitJson: record.companyFitJson,
          updatedAt: record.updatedAt,
        },
      })
      .run();

    this.scheduleBackup();
    return record;
  }

  async updatePreferences(
    input: Partial<Omit<UserPreferencesRecord, 'id' | 'updatedAt'>>
  ): Promise<UserPreferencesRecord> {
    const current = this.ensureDefaultPreferences();
    const nowIso = this.now().toISOString();

    const updated: UserPreferencesRecord = {
      id: 'default',
      activeGuideSlug: input.activeGuideSlug ?? current.activeGuideSlug,
      preferredLang: input.preferredLang ?? current.preferredLang,
      cinemaDefault:
        input.cinemaDefault !== undefined
          ? input.cinemaDefault
          : current.cinemaDefault,
      theme:
        input.theme !== undefined
          ? normalizeTheme(input.theme)
          : current.theme,
      updatedAt: nowIso,
    };

    this.db
      .insert(userPreferences)
      .values({
        id: updated.id,
        activeGuideSlug: updated.activeGuideSlug,
        preferredLang: updated.preferredLang,
        cinemaDefault: updated.cinemaDefault,
        theme: updated.theme,
        updatedAt: updated.updatedAt,
      })
      .onConflictDoUpdate({
        target: userPreferences.id,
        set: {
          activeGuideSlug: updated.activeGuideSlug,
          preferredLang: updated.preferredLang,
          cinemaDefault: updated.cinemaDefault,
          theme: updated.theme,
          updatedAt: updated.updatedAt,
        },
      })
      .run();

    this.scheduleBackup();
    return updated;
  }

  close(): void {
    if (this.closed) return;
    if (this.backupTimer) {
      clearTimeout(this.backupTimer);
      this.backupTimer = null;
      if (this.backupsDir) {
        try {
          const { json, markdown } = this.buildBackupPayload();
          writeFileAtomic(path.join(this.backupsDir, 'study-snapshot.json'), json);
          writeFileAtomic(path.join(this.backupsDir, 'notes-rollup.md'), markdown);
        } catch (err) {
          console.error('[study-state] final backup failed (non-fatal):', err);
        }
      }
    }
    this.closed = true;
    this.sqlite.close();
  }
}

const globalForRepo = globalThis as unknown as {
  __interviewStudioRepos?: Map<string, SqliteStudyRepository>;
};

export function getStudyRepository(dbPath?: string): SqliteStudyRepository {
  if (dbPath === ':memory:') {
    return new SqliteStudyRepository(':memory:');
  }

  const resolvedPath = path.resolve(/*turbopackIgnore: true*/ dbPath ?? getDefaultDbPath());
  if (!globalForRepo.__interviewStudioRepos) {
    globalForRepo.__interviewStudioRepos = new Map();
  }

  let repo = globalForRepo.__interviewStudioRepos.get(resolvedPath);
  if (!repo) {
    repo = new SqliteStudyRepository(resolvedPath);
    globalForRepo.__interviewStudioRepos.set(resolvedPath, repo);
  }
  return repo;
}
