import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  matrix: number[][];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'A 3 × 3 hides inside', input: { matrix: [[1, 0, 1, 1, 1], [1, 1, 1, 1, 1], [0, 1, 1, 1, 1], [1, 1, 0, 1, 1]] } },
    { label: 'Ring with a hole', input: { matrix: [[1, 1, 1], [1, 0, 1], [1, 1, 1]] } },
    { label: 'One row', input: { matrix: [[1, 1, 1, 1]] } },
  ],
  validate: ({ matrix }) =>
    !Array.isArray(matrix) || matrix.length < 1 || matrix.length > 5
      ? 'Use 1 to 5 rows.'
      : matrix.some((row) => !Array.isArray(row) || row.length !== matrix[0].length || row.length < 1 || row.length > 6 || row.some((v) => v !== 0 && v !== 1))
        ? 'Rows need the same length, 1 to 6 cells, each 0 or 1.'
        : null,
  frames: ({ matrix }) => {
    const frames: Frame[] = [];
    const rows = matrix.length;
    const cols = matrix[0].length;
    const table: (number | null)[][] = matrix.map((line) => line.map(() => null));
    const side = new Array<number>(cols + 1).fill(0);
    let best = 0;
    let corner: [number, number] | null = null;

    const square = (r: number, c: number, size: number) =>
      range(r - size + 1, r).flatMap((y) => range(c - size + 1, c).map((x) => `${y},${x}`));

    const push = (title: string, note: string, code: Frame['code'], at: [number, number] | null, done = false) => {
      const from: [number, number][] = [];
      if (at && matrix[at[0]][at[1]] === 1) {
        const [r, c] = at;
        if (r > 0) from.push([r - 1, c]);
        if (c > 0) from.push([r, c - 1]);
        if (r > 0 && c > 0) from.push([r - 1, c - 1]);
      }
      const ones = matrix.flatMap((line, r) => line.map((v, c) => (v === 0 ? `${r},${c}` : '')).filter(Boolean));
      const now = at ? table[at[0]][at[1]] ?? 0 : 0;
      const shaded = done && corner ? square(corner[0], corner[1], best) : at && now > 0 ? square(at[0], at[1], now) : [];
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'grid',
            label: 'Input',
            cells: matrix.map((line) => [...line]),
            tones: { ...toneMap(ones, 'mute'), ...toneMap(shaded, done ? 'done' : 'alt') },
          },
          {
            kind: 'grid',
            label: 'Side of the largest all-ones square ending at each cell',
            cells: table.map((line) => [...line]),
            tones: {
              ...toneMap(from.map((x) => x.join(',')), 'compare'),
              ...(at ? { [at.join(',')]: 'active' as const } : {}),
              ...(done && corner ? { [corner.join(',')]: 'done' as const } : {}),
            },
            arrows: at ? from.map((x) => ({ from: x, to: at, tone: 'compare' as const })) : [],
          },
        ],
        vars: { best },
      });
    };

    push('Start with an empty table', 'Each cell will answer one question: how big is the biggest square whose bottom-right corner is here?', { ts: 'const side = new Array<number>(cols + 1).fill(0);', py: 'side = [0] * (cols + 1)' }, null);
    for (let r = 0; r < rows; r++) {
      let diagonal = 0;
      for (let c = 1; c <= cols; c++) {
        const above = side[c];
        const left = side[c - 1];
        const at: [number, number] = [r, c - 1];
        if (matrix[r][c - 1] === 1) {
          side[c] = 1 + Math.min(above, left, diagonal);
          table[r][c - 1] = side[c];
          const better = side[c] > best;
          if (better) {
            best = side[c];
            corner = at;
          }
          push(
            `1 + min(${above}, ${left}, ${diagonal}) = ${side[c]}${better ? ', new best' : ''}`,
            r === 0 || c === 1
              ? 'On the top or left edge a neighbour is missing and counts as 0, so a 1 here makes only a 1 × 1 square.'
              : 'Up, left and diagonal must all reach far enough. The smallest of the three is the weak side.',
            { ts: 'side[c] = 1 + Math.min(above, side[c - 1], diagonal);', py: 'side[c] = 1 + min(above, side[c - 1], diagonal)' },
            at
          );
        } else {
          side[c] = 0;
          table[r][c - 1] = 0;
          push('A 0 ends no square', 'No square of ones can have a 0 as its corner.', { ts: 'side[c] = 0;', py: 'side[c] = 0' }, at);
        }
        diagonal = above;
      }
    }
    push(`Largest side ${best}, area ${best * best}`, 'The table holds side lengths, so square the biggest one before returning.', { ts: 'return best * best;', py: 'return best * best' }, null, true);
    frames[frames.length - 1].result = best * best;
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/dynamic-programming/maximal-square',
  title: 'Maximal Square',
  entryFnName: 'maximalSquare',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def maximal_square(matrix: list[list[int]]) -> int:
    """Area of the largest square made only of ones."""
    cols = len(matrix[0])
    side = [0] * (cols + 1)
    best = 0

    for row in matrix:
        diagonal = 0
        for c in range(1, cols + 1):
            above = side[c]
            if row[c - 1] == 1:
                side[c] = 1 + min(above, side[c - 1], diagonal)
                best = max(best, side[c])
            else:
                side[c] = 0
            diagonal = above

    return best * best
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function maximalSquare(matrix: number[][]): number {
  const cols = matrix[0].length;
  const side = new Array<number>(cols + 1).fill(0);
  let best = 0;

  for (const row of matrix) {
    let diagonal = 0;
    for (let c = 1; c <= cols; c++) {
      const above = side[c];
      if (row[c - 1] === 1) {
        side[c] = 1 + Math.min(above, side[c - 1], diagonal);
        best = Math.max(best, side[c]);
      } else {
        side[c] = 0;
      }
      diagonal = above;
    }
  }

  return best * best;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'normal', name: 'Square of side 3', inputDisplay: '4 × 5', args: [[[1, 0, 1, 1, 1], [1, 1, 1, 1, 1], [0, 1, 1, 1, 1], [1, 1, 0, 1, 1]]], expected: 9 },
    { id: 'zero', name: 'Single 0', inputDisplay: '[[0]]', args: [[[0]]], expected: 0 },
    { id: 'one', name: 'Single 1', inputDisplay: '[[1]]', args: [[[1]]], expected: 1 },
    { id: 'ring', name: 'Hole in the middle', inputDisplay: '3 × 3 ring', args: [[[1, 1, 1], [1, 0, 1], [1, 1, 1]]], expected: 1 },
    { id: 'row', name: 'One row', inputDisplay: '[[1,1,1,1]]', args: [[[1, 1, 1, 1]]], expected: 1 },
    { id: 'wide', name: 'All ones, wide', inputDisplay: '2 × 5', args: [[[1, 1, 1, 1, 1], [1, 1, 1, 1, 1]]], expected: 4 },
    { id: 'diagonal', name: 'Missing diagonal corner', inputDisplay: '[[0,1],[1,1]]', args: [[[0, 1], [1, 1]]], expected: 1 },
  ],
  complexity: { bruteForce: 'O((m × n)²) time, O(1) space', optimal: 'O(m × n) time, O(n) space' },
  trace,
};

export default spec;
