import type { CodingSpec } from '@/content/specs/types';
import { range } from '@/visuals/algo/build';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  matrix: number[][];
  k: number;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: '3 by 3, k = 5', input: { matrix: [[2, 6, 11], [5, 9, 14], [10, 13, 18]], k: 5 } },
    { label: 'Duplicates', input: { matrix: [[1, 4, 4], [4, 4, 7], [4, 8, 9]], k: 6 } },
    { label: 'Negatives', input: { matrix: [[-9, -4], [-6, -1]], k: 2 } },
  ],
  validate: ({ matrix, k }) => {
    const n = Array.isArray(matrix) ? matrix.length : 0;
    if (n < 1 || n > 5 || matrix.some((r) => !Array.isArray(r) || r.length !== n || r.some((v) => !Number.isInteger(v) || Math.abs(v) > 99))) return 'Use a square grid up to 5 by 5 with numbers from -99 to 99.';
    if (matrix.some((r, i) => r.some((v, j) => (j > 0 && v < r[j - 1]) || (i > 0 && v < matrix[i - 1][j])))) return 'Rows and columns must be ascending.';
    return Number.isInteger(k) && k >= 1 && k <= n * n ? null : `k must be between 1 and ${n * n}.`;
  },
  frames: ({ matrix, k }) => {
    const frames: Frame[] = [];
    const n = matrix.length;
    const lowest = matrix[0][0];
    const highest = matrix[n - 1][n - 1];
    let left = lowest;
    let right = highest;

    const show = (
      title: string,
      note: string,
      code: Frame['code'],
      opts: { mid?: number; counted?: number[]; at?: [number, number]; count?: number; result?: number } = {}
    ) => {
      const { mid, counted = [], at, count, result } = opts;
      const tones: Record<string, Tone> = {};
      counted.forEach((rows, col) => range(0, rows - 1).forEach((r) => (tones[`${r},${col}`] = 'done')));
      if (at) tones[`${at[0]},${at[1]}`] = 'compare';
      if (result !== undefined) {
        const r = matrix.findIndex((row) => row.includes(result));
        tones[`${r},${matrix[r].indexOf(result)}`] = 'done';
      }
      frames.push({
        title,
        note,
        code,
        panels: [
          { kind: 'grid', label: mid === undefined ? 'Matrix' : `Counting values up to ${mid}`, cells: matrix, tones },
          {
            kind: 'intervals',
            label: 'Values still possible',
            items: [{ id: 'range', start: left, end: right, label: `${left} to ${right}`, tone: result === undefined ? 'active' : 'done' }],
            cursors: mid === undefined ? [] : [{ at: mid, label: 'mid' }],
            min: lowest,
            max: Math.max(highest, lowest + 1),
          },
        ],
        vars: { left, right, k, ...(mid === undefined ? {} : { mid }), ...(count === undefined ? {} : { count }) },
        ...(result !== undefined ? { result } : {}),
      });
    };

    show('Search values, not positions', `The answer lies between the top left value ${lowest} and the bottom right value ${highest}.`, { ts: 'let right = matrix[n - 1][n - 1];', py: 'left, right = matrix[0][0], matrix[n - 1][n - 1]' });
    let round = 0;
    while (left < right) {
      const mid = Math.floor((left + right) / 2);
      show(`How many values are at most ${mid}?`, 'Start at the bottom left. From there, up means smaller and right means bigger.', { ts: 'const mid = Math.floor((left + right) / 2);', py: 'mid = (left + right) // 2' }, { mid });
      let row = n - 1;
      let col = 0;
      let count = 0;
      const counted: number[] = [];
      while (row >= 0 && col < n) {
        const value = matrix[row][col];
        if (value <= mid) {
          count += row + 1;
          counted[col] = row + 1;
          if (round === 0) show(`${value} fits: take ${row + 1} at once`, 'Everything above it in this column is no bigger. Count them all and step right.', { ts: 'count += row + 1;', py: 'count += row + 1' }, { mid, counted: [...counted], at: [row, col], count });
          col++;
        } else {
          if (round === 0) show(`${value} is too big: step up`, 'Everything to its right in this row is at least as big, so the row is finished.', { ts: 'row--;', py: 'row -= 1' }, { mid, counted: [...counted], at: [row, col], count });
          row--;
        }
      }
      round++;
      if (count < k) {
        left = mid + 1;
        show(`Only ${count} values: ${mid} is too low`, `We need ${k} values at or below the answer, so it is larger than ${mid}.`, { ts: 'left = mid + 1;', py: 'left = mid + 1' }, { mid, counted: [...counted], count });
      } else {
        right = mid;
        show(`${count} values: ${mid} is high enough`, `At least ${k} values are at or below ${mid}. The answer is ${mid} or smaller.`, { ts: 'right = mid;', py: 'right = mid' }, { mid, counted: [...counted], count });
      }
    }
    show(`The answer is ${left}`, `${left} is the smallest value with at least ${k} entries at or below it, so it is in the matrix.`, { ts: 'return left;', py: 'return left' }, { result: left });
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/binary-search/kth-smallest-element-in-a-sorted-matrix',
  title: 'Kth Smallest Element in a Sorted Matrix',
  entryFnName: 'kthSmallest',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def kth_smallest(matrix: list[list[int]], k: int) -> int:
    """K-th smallest value (1-indexed) in a row and column sorted n x n matrix."""
    n = len(matrix)

    def count_at_most(limit: int) -> int:
        row, col, count = n - 1, 0, 0
        while row >= 0 and col < n:
            if matrix[row][col] <= limit:
                count += row + 1
                col += 1
            else:
                row -= 1
        return count

    left, right = matrix[0][0], matrix[n - 1][n - 1]
    while left < right:
        mid = (left + right) // 2
        if count_at_most(mid) < k:
            left = mid + 1
        else:
            right = mid

    return left
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function kthSmallest(matrix: number[][], k: number): number {
  const n = matrix.length;

  const countAtMost = (limit: number): number => {
    let row = n - 1;
    let col = 0;
    let count = 0;
    while (row >= 0 && col < n) {
      if (matrix[row][col] <= limit) {
        count += row + 1;
        col++;
      } else {
        row--;
      }
    }
    return count;
  };

  let left = matrix[0][0];
  let right = matrix[n - 1][n - 1];
  while (left < right) {
    const mid = Math.floor((left + right) / 2);
    if (countAtMost(mid) < k) {
      left = mid + 1;
    } else {
      right = mid;
    }
  }

  return left;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'three', name: '3 by 3', inputDisplay: '[[2,6,11],[5,9,14],[10,13,18]], 5', args: [[[2, 6, 11], [5, 9, 14], [10, 13, 18]], 5], expected: 10 },
    { id: 'dupes', name: 'Duplicates', inputDisplay: '[[1,4,4],[4,4,7],[4,8,9]], 6', args: [[[1, 4, 4], [4, 4, 7], [4, 8, 9]], 6], expected: 4 },
    { id: 'neg', name: 'Negatives', inputDisplay: '[[-9,-4],[-6,-1]], 2', args: [[[-9, -4], [-6, -1]], 2], expected: -6 },
    { id: 'one', name: 'Single cell', inputDisplay: '[[7]], 1', args: [[[7]], 1], expected: 7 },
    { id: 'first', name: 'k = 1', inputDisplay: '[[1,3],[2,4]], 1', args: [[[1, 3], [2, 4]], 1], expected: 1 },
    { id: 'last', name: 'k = n²', inputDisplay: '[[1,3],[2,4]], 4', args: [[[1, 3], [2, 4]], 4], expected: 4 },
  ],
  complexity: { bruteForce: 'O(n² log n) time, O(n²) space', optimal: 'O(n log R) time, O(1) space, R = largest minus smallest value' },
  trace,
};

export default spec;
