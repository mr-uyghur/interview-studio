import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  x: number;
  y: number;
}

const STEPS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Go to (5, 5)', input: { x: 5, y: 5 } },
    { label: 'One square diagonally', input: { x: 1, y: 1 } },
    { label: 'Negative target', input: { x: -4, y: 1 } },
  ],
  validate: ({ x, y }) =>
    Number.isInteger(x) && Number.isInteger(y) && Math.abs(x) <= 6 && Math.abs(y) <= 6 ? null : 'Use whole numbers from -6 to 6.',
  frames: (input) => {
    const frames: Frame[] = [];
    const x = Math.abs(input.x);
    const y = Math.abs(input.y);
    const xs = range(-2, x + 2);
    const ys = range(-2, y + 2);
    const dist = new Map([['0,0', 0]]);
    let level: [number, number][] = [[0, 0]];
    let moves = 0;

    const show = (title: string, note: string, code: Frame['code'], next: [number, number][], extra: Partial<Frame> = {}) => {
      const cell = ([a, b]: [number, number]) => `${b + 2},${a + 2}`;
      const seen = [...dist.keys()].map((k) => k.split(',').map(Number) as [number, number]);
      const queued = [...level, ...next];
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'grid',
            label: 'Fewest moves found per square (row = y, column = x)',
            cells: ys.map((b) => xs.map((a) => dist.get(`${a},${b}`) ?? '')),
            rowLabels: ys.map(String),
            colLabels: xs.map(String),
            tones: toneMap(seen.map(cell), 'done', next.map(cell), 'compare', level.map(cell), 'alt', [cell([x, y])], 'active'),
          },
          {
            kind: 'queue',
            label: `Queue (x,y) · level ${moves}: ${level.length} waiting, ${next.length} for level ${moves + 1}`,
            items: [
              ...queued.slice(0, 8).map(([a, b], i) => ({ id: `${a},${b}`, value: `${a},${b}`, tone: i < level.length ? ('alt' as const) : ('compare' as const) })),
              ...(queued.length > 8 ? [{ id: 'more', value: `+${queued.length - 8} more`, tone: 'mute' as const }] : []),
            ],
          },
        ],
        vars: { level: moves, target: `${x},${y}` },
        ...extra,
      });
    };

    show(
      input.x < 0 || input.y < 0 ? `Mirror (${input.x}, ${input.y}) to (${x}, ${y})` : 'Start at (0, 0)',
      'The move set is symmetric in both axes, so the signs do not change the count. Search toward the positive quadrant only.',
      { ts: 'const tx = Math.abs(x);', py: 'x, y = abs(x), abs(y)' },
      []
    );
    for (;;) {
      const hit = level.some(([a, b]) => a === x && b === y);
      show(
        `Level ${moves}: ${level.length} square${level.length > 1 ? 's' : ''} exactly ${moves} move${moves === 1 ? '' : 's'} away`,
        hit ? `The target (${x}, ${y}) is one of them.` : 'The target is not among them, so it needs more moves.',
        { ts: 'for (let i = queue.size; i > 0; i--) {', py: 'for _ in range(len(queue)):' },
        []
      );
      if (hit) break;
      const next: [number, number][] = [];
      for (const [a, b] of level) {
        for (const [dx, dy] of STEPS) {
          const na = a + dx;
          const nb = b + dy;
          if (na >= -2 && nb >= -2 && !dist.has(`${na},${nb}`)) {
            dist.set(`${na},${nb}`, moves + 1);
            next.push([na, nb]);
          }
        }
      }
      show(`Jump from all of level ${moves}: ${next.length} new squares`, 'Squares seen before are skipped, as are any more than 2 below zero. New ones queue behind this level.', { ts: 'queue.pushBack([na, nb]);', py: 'queue.append((na, nb))' }, next);
      level = next;
      moves++;
    }
    show(`Answer: ${moves} move${moves === 1 ? '' : 's'}`, 'The first level that contains the target is the smallest possible number of moves.', { ts: 'if (a === tx && b === ty) return moves;', py: 'return moves' }, [], { result: moves });
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/breadth-first-search/minimum-knight-moves',
  title: 'Minimum Knight Moves',
  entryFnName: 'minKnightMoves',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def min_knight_moves(x: int, y: int) -> int:
    """Fewest knight moves from (0, 0) to (x, y) on an endless board."""
    x, y = abs(x), abs(y)
    steps = ((1, 2), (2, 1), (2, -1), (1, -2), (-1, -2), (-2, -1), (-2, 1), (-1, 2))
    queue = deque([(0, 0)])
    seen = {(0, 0)}
    moves = 0

    while True:
        for _ in range(len(queue)):
            a, b = queue.popleft()
            if a == x and b == y:
                return moves
            for dx, dy in steps:
                na, nb = a + dx, b + dy
                if na >= -2 and nb >= -2 and (na, nb) not in seen:
                    seen.add((na, nb))
                    queue.append((na, nb))
        moves += 1
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function minKnightMoves(x: number, y: number): number {
  const tx = Math.abs(x);
  const ty = Math.abs(y);
  const steps = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
  const queue = new Deque<[number, number]>([[0, 0]]);
  const seen = new Set<string>(['0,0']);

  for (let moves = 0; ; moves++) {
    for (let i = queue.size; i > 0; i--) {
      const [a, b] = queue.popFront()!;
      if (a === tx && b === ty) return moves;
      for (const [dx, dy] of steps) {
        const na = a + dx;
        const nb = b + dy;
        const key = na + ',' + nb;
        if (na >= -2 && nb >= -2 && !seen.has(key)) {
          seen.add(key);
          queue.pushBack([na, nb]);
        }
      }
    }
  }
}
`,
      },
    ],
  },
  testCases: [
    { id: 'five', name: 'To (5, 5)', inputDisplay: '5, 5', args: [5, 5], expected: 4 },
    { id: 'origin', name: 'Already there', inputDisplay: '0, 0', args: [0, 0], expected: 0 },
    { id: 'one', name: 'One jump', inputDisplay: '2, 1', args: [2, 1], expected: 1 },
    { id: 'diag', name: 'One square diagonally', inputDisplay: '1, 1', args: [1, 1], expected: 2 },
    { id: 'adjacent', name: 'Next door', inputDisplay: '1, 0', args: [1, 0], expected: 3 },
    { id: 'negative', name: 'Negative corner', inputDisplay: '-2, -2', args: [-2, -2], expected: 4 },
    { id: 'far', name: 'Far along one axis', inputDisplay: '30, 0', args: [30, 0], expected: 16 },
  ],
  complexity: { bruteForce: 'O(8^d) time: every sequence of d moves', optimal: 'O(max(|x|, |y|)²) time and space' },
  trace,
};

export default spec;
