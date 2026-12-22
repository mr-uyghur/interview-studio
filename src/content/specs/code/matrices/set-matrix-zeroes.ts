import type { CodingSpec } from '@/content/specs/types';
import { toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame, GridPanel } from '@/visuals/algo/types';

interface Input {
  matrix: number[][];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Two zeros', input: { matrix: [[1, 2, 3, 4], [5, 0, 7, 8], [9, 10, 11, 0]] } },
    { label: 'Zero in first row', input: { matrix: [[1, 0, 3], [4, 5, 6], [7, 8, 9]] } },
    { label: 'No zeros', input: { matrix: [[1, 2], [3, 4]] } },
  ],
  validate: ({ matrix }) =>
    !Array.isArray(matrix) || matrix.length < 1 || matrix.length > 5 || !Array.isArray(matrix[0]) || matrix[0].length < 1 || matrix[0].length > 5
      ? 'Use 1 to 5 rows and columns.'
      : matrix.some((r) => !Array.isArray(r) || r.length !== matrix[0].length || r.some((v) => !Number.isInteger(v)))
        ? 'Every row must have the same number of whole numbers.'
        : null,
  frames: ({ matrix }) => {
    const frames: Frame[] = [];
    const m = matrix.map((r) => [...r]);
    const rows = m.length;
    const cols = m[0].length;
    const firstRow = m[0].includes(0);
    const firstCol = m.some((r) => r[0] === 0);
    const rowCells = (r: number) => Array.from({ length: cols }, (_, c) => `${r},${c}`);
    const colCells = (c: number) => Array.from({ length: rows }, (_, r) => `${r},${c}`);
    const markers = [...rowCells(0), ...colCells(0)];

    const show = (title: string, note: string, code: Frame['code'], tones: GridPanel['tones'] = {}, done = false) => {
      frames.push({
        title,
        note,
        code,
        panels: [{ kind: 'grid', label: 'matrix', cells: m.map((r) => [...r]), tones }],
        vars: { firstRowHadZero: firstRow, firstColHadZero: firstCol },
        ...(done ? { result: m.map((r) => [...r]) } : {}),
      });
    };

    show('Remember the edges first', 'The first row and column will become the notepad, so record now whether they had a zero of their own.', { ts: 'const firstCol = matrix.some((row) => row[0] === 0);', py: 'first_col = any(row[0] == 0 for row in matrix)' }, toneMap(markers, 'alt'));
    for (let r = 1; r < rows; r++) {
      for (let c = 1; c < cols; c++) {
        if (m[r][c] !== 0) continue;
        m[r][0] = 0;
        m[0][c] = 0;
        show(`Zero at (${r},${c}): leave two notes`, `Mark the start of row ${r} and the top of column ${c}. Nothing else changes yet.`, { ts: 'matrix[0][c] = 0;', py: 'matrix[0][c] = 0' }, toneMap([`${r},${c}`], 'active', [`${r},0`, `0,${c}`], 'done'));
      }
    }
    for (let r = 1; r < rows; r++) {
      for (let c = 1; c < cols; c++) {
        if (m[r][0] !== 0 && m[0][c] !== 0) continue;
        const was = m[r][c];
        m[r][c] = 0;
        if (was !== 0) show(`Clear (${r},${c})`, m[r][0] === 0 ? `Row ${r} is marked.` : `Column ${c} is marked.`, { ts: 'if (matrix[r][0] === 0 || matrix[0][c] === 0) matrix[r][c] = 0;', py: 'matrix[r][c] = 0' }, toneMap([`${r},${c}`], 'active', [`${r},0`, `0,${c}`], 'compare'));
      }
    }
    show('Inner cells are settled', 'The notes are no longer needed, so the edges can be cleared safely.', { ts: 'if (firstRow) matrix[0].fill(0);', py: 'if first_row:' }, toneMap(markers, 'alt'));
    if (firstRow) {
      m[0].fill(0);
      show('Clear the first row', 'It had a zero at the start.', { ts: 'if (firstRow) matrix[0].fill(0);', py: 'matrix[0] = [0] * cols@@1' }, toneMap(rowCells(0), 'active'));
    }
    if (firstCol) {
      m.forEach((row) => (row[0] = 0));
      show('Clear the first column', 'It had a zero at the start.', { ts: 'for (const row of matrix) row[0] = 0;', py: 'row[0] = 0' }, toneMap(colCells(0), 'active'));
    }
    show('Every marked line is zero', 'The work used two booleans besides the grid itself.', { ts: 'if (firstRow) matrix[0].fill(0);', py: 'if first_col:' }, {}, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/matrices/set-matrix-zeroes',
  title: 'Set Matrix Zeroes',
  entryFnName: 'setZeroes',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def set_zeroes(matrix: list[list[int]]) -> None:
    """Zero every row and column that holds a zero, in place."""
    rows, cols = len(matrix), len(matrix[0])
    first_row = 0 in matrix[0]
    first_col = any(row[0] == 0 for row in matrix)

    for r in range(1, rows):
        for c in range(1, cols):
            if matrix[r][c] == 0:
                matrix[r][0] = 0
                matrix[0][c] = 0

    for r in range(1, rows):
        for c in range(1, cols):
            if matrix[r][0] == 0 or matrix[0][c] == 0:
                matrix[r][c] = 0

    if first_row:
        matrix[0] = [0] * cols
    if first_col:
        for row in matrix:
            row[0] = 0
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function setZeroes(matrix: number[][]): void {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const firstRow = matrix[0].includes(0);
  const firstCol = matrix.some((row) => row[0] === 0);

  for (let r = 1; r < rows; r++) {
    for (let c = 1; c < cols; c++) {
      if (matrix[r][c] === 0) {
        matrix[r][0] = 0;
        matrix[0][c] = 0;
      }
    }
  }

  for (let r = 1; r < rows; r++) {
    for (let c = 1; c < cols; c++) {
      if (matrix[r][0] === 0 || matrix[0][c] === 0) matrix[r][c] = 0;
    }
  }

  if (firstRow) matrix[0].fill(0);
  if (firstCol) {
    for (const row of matrix) row[0] = 0;
  }
}
`,
      },
    ],
  },
  testCases: [
    { id: 'two', name: 'Two zeros', inputDisplay: '3×4', args: [[[1, 2, 3, 4], [5, 0, 7, 8], [9, 10, 11, 0]]], expected: [[1, 0, 3, 0], [0, 0, 0, 0], [0, 0, 0, 0]], inPlaceArgIndex: 0 },
    { id: 'none', name: 'No zeros', inputDisplay: '[[1,2],[3,4]]', args: [[[1, 2], [3, 4]]], expected: [[1, 2], [3, 4]], inPlaceArgIndex: 0 },
    { id: 'row', name: 'Zero in first row only', inputDisplay: '3×3', args: [[[1, 0, 3], [4, 5, 6], [7, 8, 9]]], expected: [[0, 0, 0], [4, 0, 6], [7, 0, 9]], inPlaceArgIndex: 0 },
    { id: 'col', name: 'Zero in first column only', inputDisplay: '3×3', args: [[[1, 2, 3], [0, 5, 6], [7, 8, 9]]], expected: [[0, 2, 3], [0, 0, 0], [0, 8, 9]], inPlaceArgIndex: 0 },
    { id: 'corner', name: 'Zero in the corner', inputDisplay: '[[0,2],[3,4]]', args: [[[0, 2], [3, 4]]], expected: [[0, 0], [0, 4]], inPlaceArgIndex: 0 },
    { id: 'single', name: 'One row', inputDisplay: '[[1,0,3]]', args: [[[1, 0, 3]]], expected: [[0, 0, 0]], inPlaceArgIndex: 0 },
  ],
  complexity: { bruteForce: 'O(mn) time, O(m + n) space', optimal: 'O(mn) time, O(1) space' },
  trace,
};

export default spec;
