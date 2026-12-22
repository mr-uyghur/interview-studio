import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  nums: number[];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Mixed parcels', input: { nums: [1, 2, 0, 2, 1, 0, 1] } },
    { label: 'Reversed', input: { nums: [2, 2, 1, 0, 0] } },
    { label: 'One class only', input: { nums: [1, 1, 1] } },
  ],
  validate: ({ nums }) =>
    !Array.isArray(nums) || nums.length < 1 || nums.length > 12 || !nums.every((v) => v === 0 || v === 1 || v === 2)
      ? 'Use 1 to 12 values, each 0, 1 or 2.'
      : null,
  frames: ({ nums: input }) => {
    const frames: Frame[] = [];
    const nums = [...input];
    const n = nums.length;
    const ids = nums.map((_, i) => i);
    let low = 0;
    let mid = 0;
    let high = n - 1;
    const swap = (a: number, b: number) => {
      [nums[a], nums[b]] = [nums[b], nums[a]];
      [ids[a], ids[b]] = [ids[b], ids[a]];
    };

    const show = (title: string, note: string, code: Frame['code'], done = false) => {
      const windows = [
        ...(low > 0 ? [{ from: 0, to: low - 1, label: '0s', tone: 'done' as const }] : []),
        ...(!done && mid <= high ? [{ from: mid, to: high, label: 'unknown', tone: 'compare' as const }] : []),
        ...(high < n - 1 ? [{ from: high + 1, to: n - 1, label: '2s', tone: 'alt' as const }] : []),
      ];
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            label: 'nums',
            values: [...nums],
            ids: [...ids],
            tones: toneMap(range(0, low - 1), 'done', range(high + 1, n - 1), 'alt', !done && mid <= high ? [mid] : [], 'active'),
            pointers: done
              ? []
              : [
                  { name: 'low', index: low },
                  ...(mid < n ? [{ name: 'mid', index: mid, tone: 'active' as const }] : []),
                  ...(high >= 0 ? [{ name: 'high', index: high, tone: 'compare' as const }] : []),
                ],
            windows,
          },
        ],
        vars: { unknown: Math.max(0, high - mid + 1) },
        ...(done ? { result: [...nums] } : {}),
      });
    };

    show('Everything is unknown', 'low ends the 0s, high starts the 2s, mid inspects. Both settled regions are empty.', { ts: 'let low = 0;', py: 'low, mid, high = 0, 0, len(nums) - 1' });
    while (mid <= high) {
      if (nums[mid] === 0) {
        swap(low, mid);
        low++;
        mid++;
        show('A 0: swap it to the front', 'What came back from low is a 1, or the same item. It is already understood, so mid advances too.', { ts: '[nums[low], nums[mid]] = [nums[mid], nums[low]];', py: 'nums[low], nums[mid] = nums[mid], nums[low]' });
      } else if (nums[mid] === 1) {
        mid++;
        show('A 1: leave it', 'It belongs in the middle, which is exactly the stretch between low and mid.', { ts: 'mid++;@@2', py: 'mid += 1@@2' });
      } else {
        swap(mid, high);
        high--;
        show('A 2: swap it to the back, keep mid', 'The item that arrived from high has never been inspected. Look at it next.', { ts: '[nums[mid], nums[high]] = [nums[high], nums[mid]];', py: 'nums[mid], nums[high] = nums[high], nums[mid]' });
      }
    }
    show('Nothing unknown is left', 'The three regions now cover the whole array, after one pass.', { ts: 'while (mid <= high) {', py: 'while mid <= high:' }, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/two-pointers/sort-colors',
  title: 'Sort Colors',
  entryFnName: 'sortColors',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def sort_colors(nums: list[int]) -> None:
    """Sort an array of 0s, 1s and 2s in place in one pass."""
    low, mid, high = 0, 0, len(nums) - 1

    while mid <= high:
        if nums[mid] == 0:
            nums[low], nums[mid] = nums[mid], nums[low]
            low += 1
            mid += 1
        elif nums[mid] == 1:
            mid += 1
        else:
            nums[mid], nums[high] = nums[high], nums[mid]
            high -= 1
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function sortColors(nums: number[]): void {
  let low = 0;
  let mid = 0;
  let high = nums.length - 1;

  while (mid <= high) {
    if (nums[mid] === 0) {
      [nums[low], nums[mid]] = [nums[mid], nums[low]];
      low++;
      mid++;
    } else if (nums[mid] === 1) {
      mid++;
    } else {
      [nums[mid], nums[high]] = [nums[high], nums[mid]];
      high--;
    }
  }
}
`,
      },
    ],
  },
  testCases: [
    { id: 'mixed', name: 'Mixed parcels', inputDisplay: '[1,2,0,2,1,0,1]', args: [[1, 2, 0, 2, 1, 0, 1]], expected: [0, 0, 1, 1, 1, 2, 2], inPlaceArgIndex: 0 },
    { id: 'reversed', name: 'Reversed', inputDisplay: '[2,2,1,0,0]', args: [[2, 2, 1, 0, 0]], expected: [0, 0, 1, 2, 2], inPlaceArgIndex: 0 },
    { id: 'late-zero', name: 'A 0 arrives from the back', inputDisplay: '[2,1,0]', args: [[2, 1, 0]], expected: [0, 1, 2], inPlaceArgIndex: 0 },
    { id: 'one', name: 'Single item', inputDisplay: '[2]', args: [[2]], expected: [2], inPlaceArgIndex: 0 },
    { id: 'same', name: 'All ones', inputDisplay: '[1,1,1]', args: [[1, 1, 1]], expected: [1, 1, 1], inPlaceArgIndex: 0 },
    { id: 'empty', name: 'Empty array', inputDisplay: '[]', args: [[]], expected: [], inPlaceArgIndex: 0 },
  ],
  complexity: { bruteForce: 'O(n log n) time with a comparison sort', optimal: 'O(n) time, O(1) space' },
  trace,
};

export default spec;
