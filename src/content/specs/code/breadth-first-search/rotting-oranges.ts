import type { CodingSpec } from '@/content/specs/types';
import { toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  grid: number[][];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Two rotten corners', input: { grid: [[2, 1, 1, 0], [1, 1, 0, 1], [0, 1, 1, 2]] } },
    { label: 'One orange is cut off', input: { grid: [[2, 1, 0], [1, 0, 0], [0, 0, 1]] } },
    { label: 'Nothing fresh', input: { grid: [[0, 2], [2, 0]] } },
  ],
  validate: ({ grid }) =>
    !Array.isArray(grid) || grid.length < 1 || grid.length > 4 || !grid.every((r) => Array.isArray(r) && r.length === grid[0].length && r.length >= 1 && r.length <= 5)
      ? 'Use a rectangle of up to 4 rows and 5 columns.'
      : grid.some((r) => r.some((v) => v !== 0 && v !== 1 && v !== 2))
        ? 'Cells must be 0, 1 or 2.'
        : null,
  frames: ({ grid: input }) => {
    const frames: Frame[] = [];
    const grid = input.map((r) => [...r]);
    const rows = grid.length;
    const cols = grid[0].length;
    const queue: [number, number][] = [];
    let fresh = 0;
    let minutes = 0;
    let left = 0;
    let current: string | null = null;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        if (grid[r][c] === 2) queue.push([r, c]);
        if (grid[r][c] === 1) fresh++;
      }
    left = queue.length;

    const show = (title: string, note: string, code: Frame['code'], added: string[] = [], extra: Partial<Frame> = {}) => {
      const tones: string[][] = [[], []];
      grid.forEach((row, r) => row.forEach((v, c) => v && tones[v - 1].push(`${r},${c}`)));
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'grid',
            label: 'F = fresh, R = rotten, blank = no orange',
            cells: grid.map((r) => r.map((v) => (v === 0 ? '' : v === 1 ? 'F' : 'R'))),
            tones: toneMap(tones[0], 'idle', tones[1], 'bad', queue.map(String), 'compare', queue.slice(0, left).map(String), 'alt', added, 'compare', current ? [current] : [], 'active'),
          },
          {
            kind: 'queue',
            label: `Queue (row,col) · level ${minutes}: ${left} left, ${queue.length - left} for level ${minutes + 1}`,
            items: queue.map(([r, c], i) => ({ id: `${r},${c}`, value: `${r},${c}`, tone: i < left ? ('alt' as const) : ('compare' as const) })),
          },
        ],
        vars: { 'level (minute)': minutes, fresh },
        ...extra,
      });
    };

    show(`Start: ${queue.length} rotten, ${fresh} fresh`, 'All rotten oranges spread at the same time, so they all go into the queue together as level 0.', {
      ts: 'if (grid[r][c] === 2) queue.pushBack([r, c]);',
      py: 'queue.append((r, c))',
    });
    if (!fresh)
      show('Nothing fresh, so no minute passes', 'The loop condition fails before the first round. Without the fresh count, a round of spreading would be counted anyway.', {
        ts: 'while (queue.size > 0 && fresh > 0) {',
        py: 'while queue and fresh:',
      });
    while (queue.length > 0 && fresh > 0) {
      const size = queue.length;
      left = size;
      for (let i = 0; i < size; i++) {
        const [r, c] = queue.shift()!;
        left--;
        current = `${r},${c}`;
        const added: string[] = [];
        for (const [nr, nc] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] === 1) {
            grid[nr][nc] = 2;
            fresh--;
            queue.push([nr, nc]);
            added.push(`${nr},${nc}`);
          }
        }
        show(
          added.length ? `${r},${c} rots ${added.join(' and ')}` : `${r},${c} has no fresh neighbour`,
          added.length ? `Mark them rotten now, so no other orange queues them again. They will spread in minute ${minutes + 2}.` : 'It can never spread again, so it just leaves the queue.',
          added.length ? { ts: 'grid[nr][nc] = 2;', py: 'grid[nr][nc] = 2' } : { ts: 'const [r, c] = queue.popFront()!;', py: 'r, c = queue.popleft()' },
          added
        );
      }
      minutes++;
      current = null;
      left = queue.length;
      show(`Minute ${minutes} is over`, fresh ? `${fresh} still fresh. The queue holds only the oranges that rotted during this minute.` : 'No fresh oranges remain, so stop before counting an empty round.', {
        ts: 'minutes++;',
        py: 'minutes += 1',
      });
    }
    const result = fresh ? -1 : minutes;
    show(
      fresh ? `${fresh} can never rot: return -1` : `All rotten after ${minutes} minute${minutes === 1 ? '' : 's'}`,
      fresh ? 'The spread has stopped and fresh oranges remain.' : 'The last level that rotted anything gives the answer.',
      { ts: 'return fresh > 0 ? -1 : minutes;', py: 'return -1 if fresh else minutes' },
      [],
      { result }
    );
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/breadth-first-search/rotting-oranges',
  title: 'Rotting Oranges',
  entryFnName: 'orangesRotting',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def oranges_rotting(grid: list[list[int]]) -> int:
    """Minutes until no fresh orange is left, or -1. Changes the grid."""
    rows, cols = len(grid), len(grid[0])
    queue = deque()
    fresh = 0

    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == 2:
                queue.append((r, c))
            elif grid[r][c] == 1:
                fresh += 1

    minutes = 0
    while queue and fresh:
        for _ in range(len(queue)):
            r, c = queue.popleft()
            for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == 1:
                    grid[nr][nc] = 2
                    fresh -= 1
                    queue.append((nr, nc))
        minutes += 1

    return -1 if fresh else minutes
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function orangesRotting(grid: number[][]): number {
  const rows = grid.length;
  const cols = grid[0].length;
  const queue = new Deque<[number, number]>();
  let fresh = 0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === 2) queue.pushBack([r, c]);
      else if (grid[r][c] === 1) fresh++;
    }
  }

  let minutes = 0;
  while (queue.size > 0 && fresh > 0) {
    for (let i = queue.size; i > 0; i--) {
      const [r, c] = queue.popFront()!;
      for (const [nr, nc] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] === 1) {
          grid[nr][nc] = 2;
          fresh--;
          queue.pushBack([nr, nc]);
        }
      }
    }
    minutes++;
  }

  return fresh > 0 ? -1 : minutes;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'two', name: 'Two rotten corners', inputDisplay: '3×4', args: [[[2, 1, 1, 0], [1, 1, 0, 1], [0, 1, 1, 2]]], expected: 2 },
    { id: 'cut', name: 'One orange is cut off', inputDisplay: '3×3', args: [[[2, 1, 0], [1, 0, 0], [0, 0, 1]]], expected: -1 },
    { id: 'none', name: 'Nothing fresh', inputDisplay: '[[0,2]]', args: [[[0, 2]]], expected: 0 },
    { id: 'empty', name: 'No oranges', inputDisplay: '[[0]]', args: [[[0]]], expected: 0 },
    { id: 'nosource', name: 'Fresh but nothing rotten', inputDisplay: '[[1]]', args: [[[1]]], expected: -1 },
    { id: 'line', name: 'A long line', inputDisplay: '[[2,1,1,1,1]]', args: [[[2, 1, 1, 1, 1]]], expected: 4 },
  ],
  complexity: { bruteForce: 'O((R·C)²) time: rescan the grid every minute', optimal: 'O(R·C) time, O(R·C) space' },
  trace,
};

export default spec;
