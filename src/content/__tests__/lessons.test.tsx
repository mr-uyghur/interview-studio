import fs from 'node:fs';
import path from 'node:path';
import { renderToReadableStream } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { getModuleById } from '../curriculum';
import { loadMdxLesson } from '../mdx';

/** Quality bar for every lesson: it renders, it is short, and it shows rather than tells. */

const root = path.resolve(__dirname, '../lessons');
const only = process.env.LESSONS?.split(',').filter(Boolean);

function listLessons(dir = root): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return listLessons(full);
    return e.name.endsWith('.mdx') ? [path.relative(root, full).replace(/\.mdx$/, '').split(path.sep).join('/')] : [];
  });
}

const VISUALS = [
  'ArchFlow', 'Concept3D', 'InlineStageSlot', 'AlgoTrace', 'StepPlayer', 'SequencePlayer', 'StateFlow', 'Approaches',
  'Estimator', 'BarCompare', 'DecisionPath', 'ClassMap', 'FlipCards', 'KeyIdeas', 'TradeoffTable', 'BackOfEnvelope', 'Steps',
];
const THREE_D = ['ArchFlow', 'Concept3D', 'InlineStageSlot'];

/** Words a reader has to read as running text: markdown only, no code, no component props. */
export function proseWords(body: string): number {
  let text = body.replace(/```[\s\S]*?```/g, ' ');
  // Drop component tags with their props; keep children.
  let out = '';
  let i = 0;
  while (i < text.length) {
    if (text[i] === '<' && /[A-Z/]/.test(text[i + 1] ?? '')) {
      let depth = 0;
      let quote = '';
      for (; i < text.length; i++) {
        const c = text[i];
        if (quote) {
          if (c === '\\') i++;
          else if (c === quote) quote = '';
        } else if (c === '"' || c === '`' || (c === "'" && depth > 0)) quote = c;
        else if (c === '{') depth++;
        else if (c === '}') depth--;
        else if (c === '>' && depth === 0) break;
      }
      i++;
      out += ' ';
    } else out += text[i++];
  }
  text = out.replace(/\{\/\*[\s\S]*?\*\/\}/g, ' ');
  return text.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
}

function wordLimit(id: string, layout: string): number {
  if (layout === 'coding') return id.startsWith('low-level-design/') || id.startsWith('ai-coding/') ? 750 : 520;
  if (id.includes('/problem-breakdowns/')) return 1050;
  if (id.startsWith('articles/')) return 650;
  return 900;
}

const ids = listLessons().filter((id) => !only || only.some((p) => id === p || id.startsWith(p.endsWith('/') ? p : `${p}/`)));

if (only) {
  it('finds the lessons asked for', () => expect(ids.length, `no lesson matches ${only.join(', ')}`).toBeGreaterThan(0));
}

describe.each(ids)('%s', (id) => {
  const raw = fs.readFileSync(path.join(root, `${id}.mdx`), 'utf8');
  const body = raw.replace(/^---[\s\S]*?\n---\n/, '');
  const used = (names: string[]) => names.filter((n) => body.includes(`<${n}`));

  it('is in the curriculum and renders', async () => {
    expect(getModuleById(id), 'module id is not in generate-curriculum.mjs').toBeDefined();
    const lesson = (await loadMdxLesson(id))!;
    const errors: unknown[] = [];
    const stream = await renderToReadableStream(lesson.content, { onError: (e) => void errors.push(e) });
    await stream.allReady;
    const html = await new Response(stream).text();
    if (errors.length) throw errors[0];
    const declared = lesson.frontmatter.sections.map((s) => s.id);
    const rendered = [...html.matchAll(/data-section-id="([^"]+)"/g)].map((m) => m[1]);
    expect(rendered, 'Section ids must match the frontmatter, in order').toEqual(declared);
  });

  it('links only to pages that exist', () => {
    for (const [, target] of raw.matchAll(/\/learn\/([a-z0-9-]+\/[a-z0-9/-]+)/g)) {
      if (!/hellointerview\.com\/learn\//.test(raw.slice(raw.indexOf(target) - 40, raw.indexOf(target)))) expect(getModuleById(target.replace(/\/$/, '')), `broken link /learn/${target}`).toBeDefined();
    }
  });

  it('meets the lesson standard', async () => {
    const { frontmatter: fm } = (await loadMdxLesson(id))!;
    const words = proseWords(body);
    const limit = wordLimit(id, fm.layout);
    expect(words, `too much prose: move it into visuals or cut it (limit ${limit})`).toBeLessThanOrEqual(limit);
    expect(fm.provenance, 'provenance is required').toBeDefined();
    expect(fm.levelExpectations, 'levelExpectations is required').toBeDefined();
    expect(fm.sections.filter((s) => s.checkpoint).length, 'at least two checkpoints').toBeGreaterThanOrEqual(2);
    expect(fm.subtitle.split(/\s+/).length, 'subtitle is one short sentence').toBeLessThanOrEqual(32);
    if (fm.layout === 'editorial') {
      expect(used(VISUALS).length, `needs at least 3 different visuals, has ${used(VISUALS).join(', ')}`).toBeGreaterThanOrEqual(3);
      const total = VISUALS.reduce((n, v) => n + body.split(`<${v}`).length - 1, 0);
      expect(total, 'needs at least 4 visuals in total').toBeGreaterThanOrEqual(4);
    }
    if (id.startsWith('system-design/') && id !== 'system-design/in-a-hurry/quick-references') {
      expect(used(THREE_D).length, `system design lessons need a 3D visual (${THREE_D.join(', ')})`).toBeGreaterThanOrEqual(1);
    }
    expect(/[┌┐└┘│─►▼]|-{4,}>|\+-{3,}/.test(body), 'replace ASCII diagrams with ArchFlow or SequencePlayer').toBe(false);
    for (const para of body.replace(/```[\s\S]*?```/g, '').split(/\n\s*\n/)) {
      if (/^\s*[<|{]/.test(para)) continue;
      const n = para.split(/\s+/).length;
      expect(n, `paragraph too long: "${para.trim().slice(0, 60)}…"`).toBeLessThanOrEqual(95);
    }
  });
});
