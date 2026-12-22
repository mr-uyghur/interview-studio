import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  n: number;
  deps: [number, number][];
}

const PRESETS: { label: string; input: Input; at: [number, number][] }[] = [
  {
    label: 'Release pipeline',
    input: { n: 6, deps: [[0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [4, 5]] },
    at: [[0, 0], [0, 1], [0.34, 0.25], [0.34, 1], [0.67, 0.6], [1, 0.6]],
  },
  {
    label: 'A loop in the middle',
    input: { n: 5, deps: [[0, 1], [1, 2], [2, 3], [3, 1], [3, 4]] },
    at: [[0, 0.1], [0.33, 0.1], [0.72, 0.1], [0.52, 0.9], [1, 0.9]],
  },
  { label: 'Nothing depends on anything', input: { n: 4, deps: [] }, at: [[0, 0.5], [0.33, 0.5], [0.67, 0.5], [1, 0.5]] },
];

const trace: AlgoTrace<Input> = {
  presets: PRESETS.map(({ label, input }) => ({ label, input })),
  validate: ({ n, deps }) => {
    if (!Number.isInteger(n) || n < 1 || n > 8) return 'Use 1 to 8 tasks.';
    const task = (v: number) => Number.isInteger(v) && v >= 0 && v < n;
    if (!Array.isArray(deps) || deps.length > 12) return 'Use at most 12 dependencies.';
    return deps.every((d) => Array.isArray(d) && task(d[0]) && task(d[1])) ? null : 'Each dependency is [before, after] with task numbers below n.';
  },
  frames: ({ n, deps }) => {
    const frames: Frame[] = [];
    const layout = PRESETS.find((p) => JSON.stringify(p.input) === JSON.stringify({ n, deps }))?.at;
    const after: number[][] = Array.from({ length: n }, () => []);
    const waiting = Array<number>(n).fill(0);
    for (const [a, b] of deps) {
      after[a].push(b);
      waiting[b]++;
    }
    let ready = waiting.map((_, t) => t).filter((t) => waiting[t] === 0);
    let unlocked: number[] = [];
    const waves: number[][] = [];
    const placed = new Set<number>();
    let current: number | null = null;

    const show = (title: string, note: string, code: Frame['code'], extra: Partial<Frame> = {}) => {
      const tone = (t: number): Tone =>
        t === current ? 'active' : placed.has(t) ? 'done' : ready.includes(t) ? 'compare' : unlocked.includes(t) ? 'alt' : 'idle';
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'graph',
            label: 'Tasks (badge = prerequisites still unfinished)',
            nodes: Array.from({ length: n }, (_, t) => ({
              id: String(t),
              tone: tone(t),
              badge: String(waiting[t]),
              ...(layout ? { x: layout[t][0], y: layout[t][1] } : {}),
            })),
            edges: deps.map(([a, b]) => ({ from: String(a), to: String(b), directed: true, tone: a === current ? ('active' as const) : undefined })),
          },
          { kind: 'queue', label: 'Unlocked for the next wave', items: unlocked.map((t) => ({ id: String(t), value: t, tone: 'alt' as const })) },
          { kind: 'text', label: 'Waves so far', value: waves.length ? waves.map((w) => `[${w.join(', ')}]`).join('  then  ') : 'none yet' },
        ],
        vars: { placed: placed.size, total: n },
        ...extra,
      });
    };

    show('Count what each task is waiting for', 'A task with a count of 0 can start right now.', { ts: 'waiting[b]++;', py: 'waiting[b] += 1' });

    while (ready.length > 0) {
      waves.push(ready);
      show(`Wave ${waves.length}: run ${ready.join(', ')}`, 'None of these waits for another, so they can all run at the same time.', { ts: 'waves.push(ready);', py: 'waves.append(ready)' });
      unlocked = [];
      for (const task of ready) {
        current = task;
        placed.add(task);
        const freed: number[] = [];
        for (const next of after[task]) {
          waiting[next]--;
          if (waiting[next] === 0) {
            unlocked.push(next);
            freed.push(next);
          }
        }
        show(
          after[task].length ? `Finish ${task}: cross it off ${after[task].join(', ')}` : `Finish ${task}: nothing waits for it`,
          freed.length
            ? `${freed.join(', ')} just reached 0, so it joins the next wave.`
            : after[task].length
              ? 'The tasks after it still wait for something else.'
              : 'No counts change.',
          freed.length ? { ts: 'unlocked.push(next);', py: 'unlocked.append(nxt)' } : after[task].length ? { ts: 'waiting[next]--;', py: 'waiting[nxt] -= 1' } : { ts: 'for (const task of ready) {', py: 'for task in ready:' }
        );
      }
      current = null;
      ready = [...unlocked].sort((x, y) => x - y);
      unlocked = [];
    }

    const ok = placed.size === n;
    show(
      ok ? `All ${n} tasks placed in ${waves.length} wave${waves.length > 1 ? 's' : ''}` : `Stuck: only ${placed.size} of ${n} placed`,
      ok ? 'The waves, read in order, are a valid schedule.' : 'Every remaining task has a count above 0. They wait on a loop, so no order exists.',
      { ts: 'return placed === n ? waves : [];', py: 'return waves if placed == n else []' },
      { result: ok ? waves : [] }
    );
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/graphs/topological-sort',
  title: 'Schedule Tasks in Waves',
  entryFnName: 'buildWaves',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def build_waves(n: int, deps: list[list[int]]) -> list[list[int]]:
    """Group tasks into waves that can run together. [] if there is a loop."""
    after = [[] for _ in range(n)]
    waiting = [0] * n
    for a, b in deps:
        after[a].append(b)
        waiting[b] += 1

    ready = [t for t in range(n) if waiting[t] == 0]
    waves = []
    placed = 0

    while ready:
        waves.append(ready)
        placed += len(ready)
        unlocked = []
        for task in ready:
            for nxt in after[task]:
                waiting[nxt] -= 1
                if waiting[nxt] == 0:
                    unlocked.append(nxt)
        ready = sorted(unlocked)

    return waves if placed == n else []
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function buildWaves(n: number, deps: number[][]): number[][] {
  const after: number[][] = Array.from({ length: n }, () => []);
  const waiting = new Array<number>(n).fill(0);
  for (const [a, b] of deps) {
    after[a].push(b);
    waiting[b]++;
  }

  let ready = waiting.map((_, t) => t).filter((t) => waiting[t] === 0);
  const waves: number[][] = [];
  let placed = 0;

  while (ready.length > 0) {
    waves.push(ready);
    placed += ready.length;
    const unlocked: number[] = [];
    for (const task of ready) {
      for (const next of after[task]) {
        waiting[next]--;
        if (waiting[next] === 0) {
          unlocked.push(next);
        }
      }
    }
    ready = unlocked.sort((x, y) => x - y);
  }

  return placed === n ? waves : [];
}
`,
      },
    ],
  },
  testCases: [
    { id: 'pipe', name: 'Release pipeline', inputDisplay: 'n=6', args: [6, [[0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [4, 5]]], expected: [[0, 1], [2, 3], [4], [5]] },
    { id: 'loop', name: 'Loop in the middle', inputDisplay: 'n=5', args: [5, [[0, 1], [1, 2], [2, 3], [3, 1], [3, 4]]], expected: [] },
    { id: 'one', name: 'One task', inputDisplay: 'n=1, []', args: [1, []], expected: [[0]] },
    { id: 'labels', name: 'Order differs from labels', inputDisplay: 'n=4', args: [4, [[3, 1], [3, 0], [1, 2], [0, 2]]], expected: [[3], [0, 1], [2]] },
    { id: 'dupe', name: 'Repeated dependency', inputDisplay: 'n=2, [[0,1],[0,1]]', args: [2, [[0, 1], [0, 1]]], expected: [[0], [1]] },
    { id: 'self', name: 'Depends on itself', inputDisplay: 'n=2, [[1,1]]', args: [2, [[1, 1]]], expected: [] },
    { id: 'free', name: 'No dependencies', inputDisplay: 'n=3, []', args: [3, []], expected: [[0, 1, 2]] },
  ],
  complexity: { bruteForce: 'O(V × E) time: rescan every dependency for each wave', optimal: 'O(V log V + E) time, O(V + E) space' },
  trace,
};

export default spec;
