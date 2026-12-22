import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  arr: number[];
  k: number;
  x: number;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Target between values', input: { arr: [2, 5, 6, 9, 11, 14, 20, 23], k: 3, x: 12 } },
    { label: 'Tie goes left', input: { arr: [1, 3, 5, 7, 9], k: 1, x: 6 } },
    { label: 'Target past the end', input: { arr: [4, 4, 4, 8, 9], k: 2, x: 30 } },
  ],
  validate: ({ arr, k, x }) =>
    !Array.isArray(arr) || arr.length < 1 || arr.length > 14
      ? 'Use 1 to 14 numbers.'
      : arr.some((n, i) => !Number.isInteger(n) || (i > 0 && n < arr[i - 1]))
        ? 'The array must be whole numbers in ascending order.'
        : !Number.isInteger(k) || k < 1 || k > arr.length
          ? 'k must be between 1 and the array length.'
          : !Number.isInteger(x)
            ? 'x must be a whole number.'
            : null,
  frames: ({ arr, k, x }) => {
    const frames: Frame[] = [];
    let low = 0;
    let high = arr.length - k;

    const show = (title: string, note: string, code: Frame['code'], mid: number | null, done = false) => {
      const beyond = mid !== null ? mid + k : null;
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            label: `arr (target ${x})`,
            values: arr,
            tones: done
              ? toneMap(range(0, arr.length - 1), 'mute', range(low, low + k - 1), 'done')
              : mid !== null
                ? toneMap([mid, beyond!], 'compare')
                : {},
            windows: mid !== null ? [{ from: mid, to: mid + k - 1, label: `window of ${k}` }] : done ? [{ from: low, to: low + k - 1, tone: 'done' }] : [],
            pointers: done ? [] : [{ name: 'low', index: low }, { name: 'high', index: high, tone: 'alt' }],
          },
        ],
        vars: { low, high, ...(mid === null ? {} : { mid }) },
        ...(done ? { result: arr.slice(low, low + k) } : {}),
      });
    };

    show('Search for the window start, not for x', `The answer is ${k} neighbours in a row. It can start anywhere from index 0 to ${high}.`, { ts: 'let high = arr.length - k;', py: 'low, high = 0, len(arr) - k' }, null);
    while (low < high) {
      const mid = (low + high) >> 1;
      const left = x - arr[mid];
      const right = arr[mid + k] - x;
      show(`Try start ${mid}: ${arr[mid]} against ${arr[mid + k]}`, `The two differ by one slide. Left gap x − ${arr[mid]} = ${left}, right gap ${arr[mid + k]} − x = ${right}.`, { ts: 'if (x - arr[mid] > arr[mid + k] - x) {', py: 'if x - arr[mid] > arr[mid + k] - x:' }, mid);
      if (left > right) {
        low = mid + 1;
        show(`Left gap is bigger: go right of ${mid}`, `No start at or before ${mid} can be the best one, so move low to ${low}.`, { ts: 'low = mid + 1;', py: 'low = mid + 1' }, null);
      } else {
        high = mid;
        show(`${arr[mid]} is no worse: stay left`, `${left === right ? 'A tie goes to the smaller value. ' : ''}Starts after ${mid} are no better, so high becomes ${mid}.`, { ts: 'high = mid;', py: 'high = mid' }, null);
      }
    }
    show(`The window starts at ${low}`, 'Low met high. Slice k values from there; they are already sorted.', { ts: 'return arr.slice(low, low + k);', py: 'return arr[low:low + k]' }, null, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/heap/find-k-closest-elements',
  title: 'Find K Closest Elements',
  entryFnName: 'findClosestElements',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def find_closest_elements(arr: list[int], k: int, x: int) -> list[int]:
    """The k values of sorted arr closest to x. Ties prefer the smaller value."""
    low, high = 0, len(arr) - k

    while low < high:
        mid = (low + high) // 2
        if x - arr[mid] > arr[mid + k] - x:
            low = mid + 1
        else:
            high = mid

    return arr[low:low + k]
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function findClosestElements(arr: number[], k: number, x: number): number[] {
  let low = 0;
  let high = arr.length - k;

  while (low < high) {
    const mid = (low + high) >> 1;
    if (x - arr[mid] > arr[mid + k] - x) {
      low = mid + 1;
    } else {
      high = mid;
    }
  }

  return arr.slice(low, low + k);
}
`,
      },
    ],
  },
  testCases: [
    { id: 'mid', name: 'Target between values', inputDisplay: '[2,5,6,9,11,14,20,23], k=3, x=12', args: [[2, 5, 6, 9, 11, 14, 20, 23], 3, 12], expected: [9, 11, 14] },
    { id: 'one', name: 'One value', inputDisplay: '[5], k=1, x=-3', args: [[5], 1, -3], expected: [5] },
    { id: 'tie', name: 'Tie prefers smaller', inputDisplay: '[1,3,5,7,9], k=1, x=6', args: [[1, 3, 5, 7, 9], 1, 6], expected: [5] },
    { id: 'past', name: 'x past the end', inputDisplay: '[4,4,4,8,9], k=2, x=30', args: [[4, 4, 4, 8, 9], 2, 30], expected: [8, 9] },
    { id: 'before', name: 'x before the start', inputDisplay: '[10,20,30], k=2, x=1', args: [[10, 20, 30], 2, 1], expected: [10, 20] },
    { id: 'dupes', name: 'Run of duplicates', inputDisplay: '[1,1,1,10,10,10], k=1, x=9', args: [[1, 1, 1, 10, 10, 10], 1, 9], expected: [10] },
    { id: 'all', name: 'k is the length', inputDisplay: '[1,2,3], k=3, x=2', args: [[1, 2, 3], 3, 2], expected: [1, 2, 3] },
  ],
  complexity: { bruteForce: 'O(n log n) time, O(n) space', optimal: 'O(log(n − k) + k) time, O(1) extra space' },
  trace,
};

export default spec;
