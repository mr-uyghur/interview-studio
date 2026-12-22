import { spawnSync } from 'node:child_process';

/** pnpm check:lesson <module id or prefix> … validates lessons and runs their solutions and animations. */
const ids = process.argv.slice(2);
if (ids.length === 0) {
  console.error('Usage: pnpm check:lesson <module id or prefix> [more…]');
  process.exit(2);
}
const run = spawnSync(
  'node_modules/.bin/vitest',
  ['run', 'src/content/__tests__/lessons.test.tsx', 'src/content/__tests__/specs.test.ts', '--reporter=dot'],
  { stdio: 'inherit', env: { ...process.env, LESSONS: ids.join(','), VITE_CONFIG_NATIVE_IGNORE_WARNING: 'true' } }
);
process.exit(run.status ?? 1);
