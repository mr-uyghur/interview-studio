import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  m: number;
  n: number;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: '4 rows × 5 columns', input: { m: 4, n: 5 } },
    { label: '3 × 3', input: { m: 3, n: 3 } },
    { label: 'One row', input: { m: 1, n: 5 } },
  ],
  validate: ({ m, n }) => ([m, n].some((x) => !Number.isInteger(x) || x < 1 || x > 7) ? 'Use 1 to 7 rows and columns.' : null),
  frames: ({ m, n }) => {
    const frames: Frame[] = [];
    const table: (number | null)[][] = range(0, m - 1).map((r) => range(0, n - 1).map((c) => (r === 0 || c === 0 ? 1 : null)));
    const row = new Array<number>(n).fill(1);

    const push = (title: string, note: string, code: Frame['code'], at: [number, number] | null) => {
      const from: [number, number][] = at ? [[at[0] - 1, at[1]], [at[0], at[1] - 1]] : [];
      const done = table.flatMap((line, r) => line.map((v, c) => (v === null ? '' : `${r},${c}`)).filter(Boolean));
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'grid',
            label: 'Paths from the top-left to each cell',
            cells: table.map((line) => [...line]),
            tones: {
              ...toneMap(done, 'done'),
              ...toneMap(from.map((x) => x.join(',')), 'compare'),
              ...(at ? { [at.join(',')]: 'active' as const } : {}),
            },
            arrows: at ? from.map((x) => ({ from: x, to: at, tone: 'compare' as const })) : [],
          },
        ],
        vars: { row: `[${row.join(', ')}]` },
      });
    };

    push('The top row and left column are all 1', 'Along an edge there is only one way: keep going straight.', { ts: 'const row = new Array<number>(n).fill(1);', py: 'row = [1] * n' }, null);
    if (m === 1 || n === 1) {
      push('No inner cells to fill', 'A single row or column is all edge, so the loops do nothing.', { ts: 'for (let r = 1; r < m; r++) {', py: 'for r in range(1, m):' }, null);
    }
    for (let r = 1; r < m; r++) {
      for (let c = 1; c < n; c++) {
        const above = row[c];
        const left = row[c - 1];
        row[c] += left;
        table[r][c] = row[c];
        push(
          `${above} from above + ${left} from the left = ${row[c]}`,
          'The last step into this cell was either down or right. The old value in row[c] is the cell above; row[c - 1] is already this row.',
          { ts: 'row[c] += row[c - 1];', py: 'row[c] += row[c - 1]' },
          [r, c]
        );
      }
    }
    push(`Answer: ${row[n - 1]}`, 'The bottom-right cell is the last entry of the one row we kept.', { ts: 'return row[n - 1];', py: 'return row[-1]' }, null);
    frames[frames.length - 1].result = row[n - 1];
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/dynamic-programming/unique-paths',
  title: 'Unique Paths',
  entryFnName: 'uniquePaths',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def unique_paths(m: int, n: int) -> int:
    """Right/down routes across an m by n grid."""
    row = [1] * n

    for r in range(1, m):
        for c in range(1, n):
            row[c] += row[c - 1]

    return row[-1]
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function uniquePaths(m: number, n: number): number {
  const row = new Array<number>(n).fill(1);

  for (let r = 1; r < m; r++) {
    for (let c = 1; c < n; c++) {
      row[c] += row[c - 1];
    }
  }

  return row[n - 1];
}
`,
      },
    ],
  },
  testCases: [
    { id: 'normal', name: '4 by 5', inputDisplay: '4, 5', args: [4, 5], expected: 35 },
    { id: 'one', name: 'Single cell', inputDisplay: '1, 1', args: [1, 1], expected: 1 },
    { id: 'row', name: 'One row', inputDisplay: '1, 9', args: [1, 9], expected: 1 },
    { id: 'col', name: 'One column', inputDisplay: '9, 1', args: [9, 1], expected: 1 },
    { id: 'square', name: 'Square', inputDisplay: '3, 3', args: [3, 3], expected: 6 },
    { id: 'wide', name: 'Wide', inputDisplay: '3, 7', args: [3, 7], expected: 28 },
  ],
  complexity: { bruteForce: 'Exponential time, O(m + n) space', optimal: 'O(m × n) time, O(n) space' },
  trace,
};

export default spec;
