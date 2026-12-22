import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { transform } from 'sucrase';
import { afterAll, describe, expect, it } from 'vitest';
import { makeStub } from '@/sandbox/stub';
import type { TestCase } from '@/sandbox/types';
import { runSpec } from '@/test/runSpec';
import { FrameSchema, locateLine } from '@/visuals/algo/types';
import type { CodingSpec } from '../specs/types';

/**
 * Every coding spec is executed: both solutions against all tests, and every
 * animation against the real solution, so a trace cannot drift from the code.
 */
const root = path.resolve(__dirname, '../specs');
const only = process.env.LESSONS?.split(',').filter(Boolean);
const modules = import.meta.glob<{ default: CodingSpec }>('../specs/*/**/*.ts');
const ids = Object.keys(modules)
  .map((p) => p.replace('../specs/', '').replace(/\.ts$/, ''))
  .filter((id) => !only || only.some((p) => id === p || id.startsWith(p.endsWith('/') ? p : `${p}/`)));

it('every spec file is found', () => {
  if (!only) expect(ids.length).toBe(fs.readdirSync(root, { recursive: true }).filter((f) => String(f).includes(path.sep) && String(f).endsWith('.ts')).length);
});

const stubs: { id: string; code: string }[] = [];
afterAll(() => {
  // One Python process for all blanks: starting one per spec would be slow.
  const check = 'import sys, json, ast\nfor s in json.load(sys.stdin):\n  try: ast.parse(s["code"])\n  except SyntaxError as e: print(s["id"], e)';
  expect(execFileSync('python3', ['-I', '-c', check], { input: JSON.stringify(stubs) }).toString(), 'Python stubs that do not parse').toBe('');
});

describe.each(ids)('%s', (id) => {
  const load = async () => (await modules[`../specs/${id}.ts`]()).default;

  it.each(['typescript', 'python'] as const)('%s solution passes its tests', async (lang) => {
    const spec = await load();
    expect(spec.id).toBe(id);
    expect(spec.testCases.length, 'at least 4 test cases').toBeGreaterThanOrEqual(4);
    const res = runSpec(spec, lang, spec.testCases);
    const failed = res.results.filter((r) => !r.passed).map((r) => `${r.name}: expected ${r.expectedDisplay}, got ${r.actualDisplay} ${r.error ?? ''}`);
    expect(res.runtimeError).toBeUndefined();
    expect(failed).toEqual([]);
  });

  it('animation is valid, points at real lines and ends with the right answer', async () => {
    const { trace, ...spec } = await load();
    // Only DSA lessons must be animated step by step; elsewhere it is optional.
    if (!id.startsWith('code/') && !trace) return;
    expect(trace, 'spec needs a trace').toBeDefined();
    expect(trace!.presets.length, 'two or three presets').toBeGreaterThanOrEqual(2);
    const src = (l: 'typescript' | 'python') => spec.starterFiles[l].find((f) => f.path.startsWith('solution'))!.content;
    let withCode = 0;
    for (const p of trace!.presets) {
      expect(trace!.validate?.(p.input) ?? null, `preset "${p.label}" fails its own validate()`).toBeNull();
      const frames = trace!.frames(structuredClone(p.input));
      expect(frames.length, `preset "${p.label}" frame count`).toBeGreaterThanOrEqual(3);
      expect(frames.length, `preset "${p.label}" is too long to watch`).toBeLessThanOrEqual(90);
      frames.forEach((f, i) => {
        const at = `preset "${p.label}", frame ${i} (${f.title})`;
        const ok = FrameSchema.safeParse(f);
        if (!ok.success) throw new Error(`${at}: ${ok.error.issues.map((x) => `${x.path.join('.')}: ${x.message}`).join('; ')}`);
        if (f.code) {
          withCode++;
          expect(locateLine(src('typescript'), f.code.ts), `${at}: TypeScript line not found: ${f.code.ts}`).not.toBeNull();
          expect(locateLine(src('python'), f.code.py), `${at}: Python line not found: ${f.code.py}`).not.toBeNull();
        }
      });
      const last = frames[frames.length - 1];
      expect('result' in last, `preset "${p.label}": last frame needs result`).toBe(true);
      const args = trace!.args ? trace!.args(structuredClone(p.input)) : Object.values(p.input);
      const tc: TestCase = { id: 'p', name: p.label, inputDisplay: '', args, expected: last.result ?? null, unorderedArray: spec.testCases.some((t) => t.unorderedArray), inPlaceArgIndex: spec.testCases[0].inPlaceArgIndex };
      const [r] = runSpec(spec as CodingSpec, 'typescript', [tc]).results;
      expect(r.passed, `preset "${p.label}": animation ends with ${r.expectedDisplay} but the solution returns ${r.actualDisplay} ${r.error ?? ''}`).toBe(true);
    }
    expect(withCode, 'frames should highlight code lines').toBeGreaterThan(0);
  });

  it('makes a usable blank exercise', async () => {
    const spec = await load();
    const entry = spec.io?.className ?? spec.entryFnName;
    for (const lang of ['typescript', 'python'] as const) {
      const file = spec.starterFiles[lang].find((f) => f.path.startsWith('solution'))!;
      const stub = spec.stub?.[lang] ?? makeStub(lang, file, entry).content;
      expect(stub, `${lang} stub has no blank; set spec.stub`).toContain('Your code here');
      if (lang === 'typescript') expect(() => transform(stub, { transforms: ['typescript'] }), `TypeScript stub does not parse:\n${stub}`).not.toThrow();
      else stubs.push({ id, code: stub });
      expect(stub.split('\n').length, `${lang} stub should be shorter than the solution`).toBeLessThanOrEqual(file.content.split('\n').length + 6);
    }
  });
});
