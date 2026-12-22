import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { withHarness } from '@/sandbox/harness';
import { prepareCodeForWorker } from '@/sandbox/transpile';
import type { ExecutionRunResult, SupportedLanguage, TestCase } from '@/sandbox/types';
import type { CodingSpec } from '@/content/specs/types';

/** Runs a spec's solution through the same worker code the browser uses, in Node and CPython. */
const workers = path.resolve(process.cwd(), 'public/workers');

export function runSpec(spec: CodingSpec, language: SupportedLanguage, testCases: TestCase[]): ExecutionRunResult {
  const h = withHarness(language, spec.starterFiles[language], spec.entryFnName, spec.io);
  const code = prepareCodeForWorker(language, h.files);
  return language === 'typescript' ? runJs(code, h.entryFnName, testCases) : runPy(code, h.entryFnName, testCases);
}

function runJs(code: string, entryFnName: string, testCases: TestCase[]): ExecutionRunResult {
  let out: { result: ExecutionRunResult } | undefined;
  const self: Record<string, unknown> = { postMessage: (m: { result: ExecutionRunResult }) => (out = m) };
  const ctx = vm.createContext({ self, performance, structuredClone, console });
  vm.runInContext(fs.readFileSync(path.join(workers, 'js-worker.js'), 'utf8'), ctx);
  (self.onmessage as (e: unknown) => void)({ data: { type: 'run', runId: 't', code, entryFnName, testCases } });
  return JSON.parse(JSON.stringify(out!.result));
}

function runPy(code: string, entryFnName: string, testCases: TestCase[]): ExecutionRunResult {
  const src = fs.readFileSync(path.join(workers, 'py-worker.js'), 'utf8');
  const literal = (name: string) => {
    const m = new RegExp(`const ${name} = (\`[\\s\\S]*?\\n\`);`).exec(src);
    if (!m) throw new Error(`${name} not found in py-worker.js`);
    return vm.runInNewContext(m[1]) as string;
  };
  const driver = `
import json, sys
p = json.load(sys.stdin)
g = {}
exec(p["prelude"], g)
g["_PRELUDE_CODE"] = p["prelude"]
exec(p["harness"], g)
print(g["_run_interview_suite"](p["code"], p["entry"], p["cases"]))
`;
  const out = execFileSync('python3', ['-c', driver], {
    input: JSON.stringify({
      prelude: literal('PRELUDE_PY'),
      harness: literal('HARNESS_PY'),
      code,
      entry: entryFnName,
      cases: JSON.stringify(testCases),
    }),
    encoding: 'utf8',
    timeout: 15000,
    maxBuffer: 1 << 26,
  });
  return JSON.parse(out);
}
