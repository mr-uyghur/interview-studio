import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  matrix: number[][];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: '3 by 4', input: { matrix: [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]] } },
    { label: 'One row', input: { matrix: [[1, 2, 3, 4]] } },
    { label: 'Tall 4 by 2', input: { matrix: [[1, 2], [3, 4], [5, 6], [7, 8]] } },
  ],
  validate: ({ matrix }) =>
    !Array.isArray(matrix) || matrix.length < 1 || matrix.length > 6 || !Array.isArray(matrix[0]) || matrix[0].length < 1 || matrix[0].length > 6
      ? 'Use 1 to 6 rows and columns.'
      : matrix.some((r) => !Array.isArray(r) || r.length !== matrix[0].length || r.some((v) => !Number.isInteger(v)))
        ? 'Every row must have the same number of whole numbers.'
        : null,
  frames: ({ matrix }) => {
    const frames: Frame[] = [];
    const out: number[] = [];
    const seen = new Set<string>();
    let top = 0;
    let bottom = matrix.length - 1;
    let left = 0;
    let right = matrix[0].length - 1;

    const show = (title: string, note: string, code: Frame['code'], now: string[] = [], done = false) => {
      const tones: Record<string, Tone> = {};
      seen.forEach((key) => (tones[key] = 'mute'));
      now.forEach((key) => (tones[key] = 'active'));
      frames.push({
        title,
        note,
        code,
        panels: [
          { kind: 'grid', label: 'matrix', cells: matrix, tones },
          { kind: 'array', label: 'Output', values: [...out], hideIndex: true },
        ],
        vars: { top, bottom, left, right },
        ...(done ? { result: [...out] } : {}),
      });
    };
    const walk = (cells: [number, number][]) =>
      cells.map(([r, c]) => {
        out.push(matrix[r][c]);
        seen.add(`${r},${c}`);
        return `${r},${c}`;
      });
    const span = (from: number, to: number) => {
      const step = from <= to ? 1 : -1;
      return Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => from + i * step);
    };

    show('Fence in the unread cells', 'top, bottom, left and right are the edges of what is still unread.', { ts: 'let right = matrix[0].length - 1;', py: 'left, right = 0, len(matrix[0]) - 1' });
    while (top <= bottom && left <= right) {
      let now = walk(span(left, right).map((c) => [top, c]));
      top++;
      show('Top row, left to right', `That row is finished, so top moves down to ${top}.`, { ts: 'top++;', py: 'top += 1' }, now);
      if (top <= bottom) {
        now = walk(span(top, bottom).map((r) => [r, right]));
        right--;
        show('Right column, downward', `That column is finished, so right moves in to ${right}.`, { ts: 'right--;', py: 'right -= 1' }, now);
      }
      if (top <= bottom && left <= right) {
        now = walk(span(right, left).map((c) => [bottom, c]));
        bottom--;
        show('Bottom row, right to left', `A row and a column still remain, so this side is new. bottom moves up to ${bottom}.`, { ts: 'bottom--;', py: 'bottom -= 1' }, now);
      }
      if (top <= bottom && left <= right) {
        now = walk(span(bottom, top).map((r) => [r, left]));
        left++;
        show('Left column, upward', `left moves in to ${left}. One full ring is gone.`, { ts: 'left++;', py: 'left += 1' }, now);
      }
    }
    show('The fence closed', `top passed bottom or left passed right, so all ${out.length} cells are out.`, { ts: 'return result;', py: 'return result' }, [], true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/matrices/spiral-matrix',
  title: 'Spiral Matrix',
  entryFnName: 'spiralOrder',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def spiral_order(matrix: list[list[int]]) -> list[int]:
    """Values of the matrix, clockwise from the top left."""
    top, bottom = 0, len(matrix) - 1
    left, right = 0, len(matrix[0]) - 1
    result = []

    while top <= bottom and left <= right:
        result.extend(matrix[top][c] for c in range(left, right + 1))
        top += 1

        result.extend(matrix[r][right] for r in range(top, bottom + 1))
        right -= 1

        if top <= bottom and left <= right:
            result.extend(matrix[bottom][c] for c in range(right, left - 1, -1))
            bottom -= 1

        if top <= bottom and left <= right:
            result.extend(matrix[r][left] for r in range(bottom, top - 1, -1))
            left += 1

    return result
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function spiralOrder(matrix: number[][]): number[] {
  let top = 0;
  let bottom = matrix.length - 1;
  let left = 0;
  let right = matrix[0].length - 1;
  const result: number[] = [];

  while (top <= bottom && left <= right) {
    for (let c = left; c <= right; c++) result.push(matrix[top][c]);
    top++;

    for (let r = top; r <= bottom; r++) result.push(matrix[r][right]);
    right--;

    if (top <= bottom && left <= right) {
      for (let c = right; c >= left; c--) result.push(matrix[bottom][c]);
      bottom--;
    }

    if (top <= bottom && left <= right) {
      for (let r = bottom; r >= top; r--) result.push(matrix[r][left]);
      left++;
    }
  }

  return result;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'wide', name: '3 by 4', inputDisplay: '3×4', args: [[[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]]], expected: [1, 2, 3, 4, 8, 12, 11, 10, 9, 5, 6, 7] },
    { id: 'one', name: 'One cell', inputDisplay: '[[5]]', args: [[[5]]], expected: [5] },
    { id: 'row', name: 'One row', inputDisplay: '[[1,2,3,4]]', args: [[[1, 2, 3, 4]]], expected: [1, 2, 3, 4] },
    { id: 'col', name: 'One column', inputDisplay: '[[1],[2],[3]]', args: [[[1], [2], [3]]], expected: [1, 2, 3] },
    { id: 'tall', name: 'Tall 4 by 2', inputDisplay: '4×2', args: [[[1, 2], [3, 4], [5, 6], [7, 8]]], expected: [1, 2, 4, 6, 8, 7, 5, 3] },
    { id: 'square', name: 'Square', inputDisplay: '3×3', args: [[[1, 2, 3], [4, 5, 6], [7, 8, 9]]], expected: [1, 2, 3, 6, 9, 8, 7, 4, 5] },
  ],
  complexity: { bruteForce: 'O(mn) time, O(mn) space for a visited grid', optimal: 'O(mn) time, O(1) extra space' },
  trace,
};

export default spec;
