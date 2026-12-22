import type { CodingSpec } from '@/content/specs/types';
import { toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame, GridPanel } from '@/visuals/algo/types';

interface Input {
  matrix: number[][];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: '3 by 3', input: { matrix: [[1, 2, 3], [4, 5, 6], [7, 8, 9]] } },
    { label: '4 by 4', input: { matrix: [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16]] } },
    { label: '1 by 1', input: { matrix: [[7]] } },
  ],
  validate: ({ matrix }) =>
    !Array.isArray(matrix) || matrix.length < 1 || matrix.length > 5 || matrix.some((r) => !Array.isArray(r) || r.length !== matrix.length)
      ? 'Use a square grid from 1 by 1 to 5 by 5.'
      : matrix.some((r) => r.some((v) => !Number.isInteger(v)))
        ? 'Use whole numbers.'
        : null,
  frames: ({ matrix }) => {
    const frames: Frame[] = [];
    const m = matrix.map((r) => [...r]);
    const n = m.length;

    const show = (title: string, note: string, code: Frame['code'], tones: GridPanel['tones'] = {}, done = false) => {
      frames.push({
        title,
        note,
        code,
        panels: [{ kind: 'grid', label: 'matrix', cells: m.map((r) => [...r]), tones }],
        ...(done ? { result: m.map((r) => [...r]) } : {}),
      });
    };

    show('Goal: the left column becomes the top row', 'A clockwise quarter turn is a flip over the main diagonal followed by a left-right mirror.', { ts: 'const n = matrix.length;', py: 'n = len(matrix)' }, toneMap(Array.from({ length: n }, (_, r) => `${r},0`), 'compare'));
    for (let r = 0; r < n; r++) {
      for (let c = r + 1; c < n; c++) {
        const a = m[r][c];
        const b = m[c][r];
        [m[r][c], m[c][r]] = [b, a];
        show(`Transpose: swap ${a} and ${b}`, `Cells (${r},${c}) and (${c},${r}) mirror each other across the diagonal.`, { ts: '[matrix[r][c], matrix[c][r]] = [matrix[c][r], matrix[r][c]];', py: 'matrix[r][c], matrix[c][r] = matrix[c][r], matrix[r][c]' }, toneMap(Array.from({ length: n }, (_, i) => `${i},${i}`), 'alt', [`${r},${c}`, `${c},${r}`], 'active'));
      }
    }
    for (let r = 0; r < n; r++) {
      m[r].reverse();
      show(`Mirror row ${r}`, 'Reversing the row puts each column where the turn needs it.', { ts: 'row.reverse();', py: 'row.reverse()' }, toneMap(Array.from({ length: n }, (_, c) => `${r},${c}`), 'active'));
    }
    show('Rotated 90° clockwise', 'Done inside the original grid with one temporary value at a time.', { ts: 'for (const row of matrix) {', py: 'for row in matrix:' }, {}, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/matrices/rotate-image',
  title: 'Rotate Image',
  entryFnName: 'rotate',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def rotate(matrix: list[list[int]]) -> None:
    """Turn a square matrix 90 degrees clockwise, in place."""
    n = len(matrix)

    for r in range(n):
        for c in range(r + 1, n):
            matrix[r][c], matrix[c][r] = matrix[c][r], matrix[r][c]

    for row in matrix:
        row.reverse()
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function rotate(matrix: number[][]): void {
  const n = matrix.length;

  for (let r = 0; r < n; r++) {
    for (let c = r + 1; c < n; c++) {
      [matrix[r][c], matrix[c][r]] = [matrix[c][r], matrix[r][c]];
    }
  }

  for (const row of matrix) {
    row.reverse();
  }
}
`,
      },
    ],
  },
  testCases: [
    { id: 'three', name: '3 by 3', inputDisplay: '3×3', args: [[[1, 2, 3], [4, 5, 6], [7, 8, 9]]], expected: [[7, 4, 1], [8, 5, 2], [9, 6, 3]], inPlaceArgIndex: 0 },
    { id: 'one', name: '1 by 1', inputDisplay: '[[7]]', args: [[[7]]], expected: [[7]], inPlaceArgIndex: 0 },
    { id: 'two', name: '2 by 2', inputDisplay: '[[1,2],[3,4]]', args: [[[1, 2], [3, 4]]], expected: [[3, 1], [4, 2]], inPlaceArgIndex: 0 },
    { id: 'four', name: '4 by 4', inputDisplay: '4×4', args: [[[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16]]], expected: [[13, 9, 5, 1], [14, 10, 6, 2], [15, 11, 7, 3], [16, 12, 8, 4]], inPlaceArgIndex: 0 },
    { id: 'dupes', name: 'Repeats and negatives', inputDisplay: '[[0,-1],[0,-1]]', args: [[[0, -1], [0, -1]]], expected: [[0, 0], [-1, -1]], inPlaceArgIndex: 0 },
  ],
  complexity: { bruteForce: 'O(n²) time, O(n²) space', optimal: 'O(n²) time, O(1) space' },
  trace,
};

export default spec;
