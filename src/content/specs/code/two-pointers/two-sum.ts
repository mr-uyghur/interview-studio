import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  nums: number[];
  target: number;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Gift card of 50', input: { nums: [8, 13, 19, 24, 31, 45], target: 50 } },
    { label: 'No pair', input: { nums: [2, 5, 9, 14, 20], target: 18 } },
    { label: 'Negatives', input: { nums: [-9, -4, 1, 6, 12], target: -8 } },
  ],
  validate: ({ nums, target }) =>
    !Array.isArray(nums) || nums.length > 8 || !nums.every((v) => Number.isInteger(v) && Math.abs(v) <= 99)
      ? 'Use up to 8 whole numbers between -99 and 99.'
      : nums.some((v, i) => i > 0 && v < nums[i - 1])
        ? 'The numbers must be sorted, smallest first.'
        : !Number.isInteger(target)
          ? 'The target must be a whole number.'
          : null,
  frames: ({ nums, target }) => {
    const frames: Frame[] = [];
    const n = nums.length;
    let left = 0;
    let right = n - 1;

    const show = (title: string, note: string, code: Frame['code'], found = false, result?: number[]) => {
      const cells = nums.map((a, i) => nums.map((b, j) => (j > i ? a + b : null)));
      const tones: Record<string, Tone> = {};
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          if (i < left || j > right) tones[`${i},${j}`] = 'mute';
        }
      }
      if (left < right) tones[`${left},${right}`] = found ? 'done' : 'active';
      const live = left < right;
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            label: 'Prices',
            values: nums,
            tones: toneMap(range(0, left - 1), 'mute', range(right + 1, n - 1), 'mute', live ? [left, right] : [], found ? 'done' : 'active'),
            pointers: live ? [{ name: 'left', index: left }, { name: 'right', index: right, tone: 'compare' }] : [],
          },
          {
            kind: 'grid',
            label: 'Sum of every pair (grey = ruled out)',
            cells,
            tones,
            rowLabels: nums.map(String),
            colLabels: nums.map(String),
          },
        ],
        vars: { target, ...(live ? { sum: nums[left] + nums[right] } : {}) },
        ...(result ? { result } : {}),
      });
    };

    show('Cheapest and dearest', 'The table holds every possible pair. We want to find the target without reading most of it.', { ts: 'let left = 0;', py: 'left, right = 0, len(nums) - 1' });
    while (left < right) {
      const sum = nums[left] + nums[right];
      if (sum === target) {
        show(`${nums[left]} + ${nums[right]} = ${target}`, 'Return the two positions.', { ts: 'return [left, right];', py: 'return [left, right]' }, true, [left, right]);
        return frames;
      }
      if (sum < target) {
        const dropped = nums[left];
        left++;
        show(`${sum} is too small: drop ${dropped}`, `${dropped} already had the largest partner available, so all its pairs fall short. A whole row goes.`, { ts: 'left++;', py: 'left += 1' });
      } else {
        const dropped = nums[right];
        right--;
        show(`${sum} is too big: drop ${dropped}`, `${dropped} already had the smallest partner available, so all its pairs overshoot. A whole column goes.`, { ts: 'right--;', py: 'right -= 1' });
      }
    }
    show('No pair works', 'Fewer than two candidates remain, and nothing that was dropped could have worked.', { ts: 'return [];', py: 'return []' }, false, []);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/two-pointers/two-sum',
  title: 'Two Sum (Sorted)',
  entryFnName: 'twoSum',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def two_sum(nums: list[int], target: int) -> list[int]:
    """Positions of two items in sorted nums that add to target, or []."""
    left, right = 0, len(nums) - 1

    while left < right:
        total = nums[left] + nums[right]
        if total == target:
            return [left, right]
        if total < target:
            left += 1
        else:
            right -= 1

    return []
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function twoSum(nums: number[], target: number): number[] {
  let left = 0;
  let right = nums.length - 1;

  while (left < right) {
    const sum = nums[left] + nums[right];
    if (sum === target) {
      return [left, right];
    }
    if (sum < target) {
      left++;
    } else {
      right--;
    }
  }

  return [];
}
`,
      },
    ],
  },
  testCases: [
    { id: 'gift', name: 'Gift card of 50', inputDisplay: 'nums=[8,13,19,24,31,45], target=50', args: [[8, 13, 19, 24, 31, 45], 50], expected: [2, 4] },
    { id: 'none', name: 'No pair', inputDisplay: 'nums=[2,5,9,14,20], target=18', args: [[2, 5, 9, 14, 20], 18], expected: [] },
    { id: 'negatives', name: 'Negative values', inputDisplay: 'nums=[-9,-4,1,6,12], target=-8', args: [[-9, -4, 1, 6, 12], -8], expected: [0, 2] },
    { id: 'twins', name: 'Two equal values', inputDisplay: 'nums=[3,7,7,15], target=14', args: [[3, 7, 7, 15], 14], expected: [1, 2] },
    { id: 'self', name: 'One item cannot be used twice', inputDisplay: 'nums=[5], target=10', args: [[5], 10], expected: [] },
    { id: 'empty', name: 'Empty array', inputDisplay: 'nums=[], target=0', args: [[], 0], expected: [] },
  ],
  complexity: { bruteForce: 'O(n²) time, O(1) space', optimal: 'O(n) time, O(1) space' },
  trace,
};

export default spec;
