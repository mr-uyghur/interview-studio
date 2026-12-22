import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  nums: number[];
  target: number;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Find 13', input: { nums: [30, 35, 41, 52, 8, 13, 21], target: 13 } },
    { label: 'Not there', input: { nums: [30, 35, 41, 52, 8, 13, 21], target: 10 } },
    { label: 'Not rotated', input: { nums: [2, 4, 6, 8, 10], target: 8 } },
  ],
  validate: ({ nums, target }) => {
    if (!Array.isArray(nums) || nums.length > 14 || nums.some((v) => !Number.isInteger(v))) return 'Use up to 14 whole numbers.';
    if (new Set(nums).size !== nums.length) return 'The values must all be different.';
    if (nums.filter((v, i) => nums[(i + 1) % nums.length] < v).length > 1) return 'Use an ascending list that has been rotated.';
    return Number.isInteger(target) ? null : 'The target must be a whole number.';
  },
  frames: ({ nums, target }) => {
    const frames: Frame[] = [];
    const n = nums.length;
    let left = 0;
    let right = n - 1;

    const show = (
      title: string,
      note: string,
      code: Frame['code'],
      opts: { mid?: number; sorted?: [number, number]; result?: number } = {}
    ) => {
      const { mid, sorted, result } = opts;
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            label: `Looking for ${target}`,
            values: nums,
            tones:
              result !== undefined
                ? toneMap(range(0, n - 1), 'mute', result >= 0 ? [result] : [], 'done')
                : toneMap(range(0, left - 1), 'mute', range(right + 1, n - 1), 'mute', sorted ? range(sorted[0], sorted[1]) : [], 'alt', mid === undefined ? [] : [mid], 'compare'),
            pointers:
              result !== undefined || left > right
                ? []
                : [
                    { name: 'left', index: left },
                    { name: 'right', index: right },
                    ...(mid === undefined ? [] : [{ name: 'mid', index: mid, tone: 'compare' as const }]),
                  ],
            windows: sorted ? [{ from: sorted[0], to: sorted[1], label: 'in order', tone: 'alt' }] : [],
          },
        ],
        vars: { left, right, ...(mid === undefined ? {} : { mid }) },
        ...(result !== undefined ? { result } : {}),
      });
    };

    show('Search the whole list', 'It is not sorted, but it is two sorted runs: one high, one low. That is enough to keep halving.', { ts: 'let right = nums.length - 1;', py: 'left, right = 0, len(nums) - 1' });
    while (left <= right) {
      const mid = Math.floor((left + right) / 2);
      show(`Middle value is ${nums[mid]}`, 'Check for a direct hit first.', { ts: 'const mid = Math.floor((left + right) / 2);', py: 'mid = (left + right) // 2' }, { mid });
      if (nums[mid] === target) {
        show(`Found ${target} at index ${mid}`, 'Return the index.', { ts: 'if (nums[mid] === target) return mid;', py: 'return mid' }, { result: mid });
        return frames;
      }
      if (nums[left] <= nums[mid]) {
        show(`Left side is in order: ${nums[left]} to ${nums[mid]}`, `The first value is not above the middle one, so the drop is not on this side.`, { ts: 'if (nums[left] <= nums[mid]) {', py: 'if nums[left] <= nums[mid]:' }, { mid, sorted: [left, mid] });
        if (nums[left] <= target && target < nums[mid]) {
          right = mid - 1;
          show(`${target} is inside that run: keep it`, 'A sorted run has clear ends, so this test is exact.', { ts: 'right = mid - 1;', py: 'right = mid - 1' });
        } else {
          left = mid + 1;
          show(`${target} is outside that run: drop it`, 'If the target exists, it can only be on the other side.', { ts: 'left = mid + 1;', py: 'left = mid + 1' });
        }
      } else {
        show(`Right side is in order: ${nums[mid]} to ${nums[right]}`, 'The first value is above the middle one, so the drop is on the left side and the right side is clean.', { ts: '} else {@@2', py: 'else:@@2' }, { mid, sorted: [mid, right] });
        if (nums[mid] < target && target <= nums[right]) {
          left = mid + 1;
          show(`${target} is inside that run: keep it`, 'A sorted run has clear ends, so this test is exact.', { ts: 'left = mid + 1;@@2', py: 'left = mid + 1@@2' });
        } else {
          right = mid - 1;
          show(`${target} is outside that run: drop it`, 'If the target exists, it can only be on the other side.', { ts: 'right = mid - 1;@@2', py: 'right = mid - 1@@2' });
        }
      }
    }
    show('Nothing left to search', `Every part that could hold ${target} was checked. Return -1.`, { ts: 'return -1;', py: 'return -1' }, { result: -1 });
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/binary-search/search-in-rotated-sorted-array',
  title: 'Search in Rotated Sorted Array',
  entryFnName: 'searchRotated',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def search_rotated(nums: list[int], target: int) -> int:
    """Index of target in a rotated sorted list of distinct values, or -1."""
    left, right = 0, len(nums) - 1

    while left <= right:
        mid = (left + right) // 2
        if nums[mid] == target:
            return mid

        if nums[left] <= nums[mid]:
            if nums[left] <= target < nums[mid]:
                right = mid - 1
            else:
                left = mid + 1
        else:
            if nums[mid] < target <= nums[right]:
                left = mid + 1
            else:
                right = mid - 1

    return -1
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function searchRotated(nums: number[], target: number): number {
  let left = 0;
  let right = nums.length - 1;

  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    if (nums[mid] === target) return mid;

    if (nums[left] <= nums[mid]) {
      if (nums[left] <= target && target < nums[mid]) {
        right = mid - 1;
      } else {
        left = mid + 1;
      }
    } else {
      if (nums[mid] < target && target <= nums[right]) {
        left = mid + 1;
      } else {
        right = mid - 1;
      }
    }
  }

  return -1;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'low', name: 'In the low run', inputDisplay: '[30,35,41,52,8,13,21], 13', args: [[30, 35, 41, 52, 8, 13, 21], 13], expected: 5 },
    { id: 'high', name: 'In the high run', inputDisplay: '[30,35,41,52,8,13,21], 41', args: [[30, 35, 41, 52, 8, 13, 21], 41], expected: 2 },
    { id: 'miss', name: 'Not there', inputDisplay: '[30,35,41,52,8,13,21], 10', args: [[30, 35, 41, 52, 8, 13, 21], 10], expected: -1 },
    { id: 'plain', name: 'Not rotated', inputDisplay: '[2,4,6,8,10], 8', args: [[2, 4, 6, 8, 10], 8], expected: 3 },
    { id: 'two', name: 'Two values', inputDisplay: '[9,4], 4', args: [[9, 4], 4], expected: 1 },
    { id: 'empty', name: 'Empty list', inputDisplay: '[], 5', args: [[], 5], expected: -1 },
    { id: 'one', name: 'One value', inputDisplay: '[7], 7', args: [[7], 7], expected: 0 },
    { id: 'end', name: 'Target at the right end', inputDisplay: '[5,6,1,2,3], 3', args: [[5, 6, 1, 2, 3], 3], expected: 4 },
  ],
  complexity: { bruteForce: 'O(n) time, O(1) space', optimal: 'O(log n) time, O(1) space' },
  trace,
};

export default spec;
