import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  nums: number[];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Six sticks', input: { nums: [7, 3, 12, 5, 10, 4] } },
    { label: 'A zero stick', input: { nums: [0, 4, 4, 5] } },
    { label: 'All equal', input: { nums: [6, 6, 6, 6] } },
  ],
  validate: ({ nums }) =>
    !Array.isArray(nums) || nums.length < 3 || nums.length > 9 || !nums.every((v) => Number.isInteger(v) && v >= 0 && v <= 99)
      ? 'Use 3 to 9 whole lengths from 0 to 99.'
      : null,
  frames: ({ nums: input }) => {
    const frames: Frame[] = [];
    const nums = [...input];
    const n = nums.length;
    const ids = nums.map((_, i) => i);
    let count = 0;
    let k = -1;
    let left = -1;
    let right = -1;

    const show = (title: string, note: string, code: Frame['code'], counted = 0, done = false) => {
      const live = !done && k >= 0 && left < right;
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            as: 'bars',
            label: 'Stick lengths',
            values: [...nums],
            ids: [...ids],
            tones: !done && k >= 0 ? toneMap(range(k + 1, n - 1), 'mute', [k], 'alt', live ? [left, right] : [], 'active', range(right - counted, right - 1), 'done') : {},
            pointers: live
              ? [{ name: 'left', index: left }, { name: 'right', index: right, tone: 'compare' }, { name: 'longest', index: k, tone: 'alt' }]
              : [],
            windows: live && counted ? [{ from: left, to: right - 1, label: `${counted} work with ${nums[right]} and ${nums[k]}`, tone: 'done' }] : [],
          },
        ],
        vars: { count },
        ...(done ? { result: count } : {}),
      });
    };

    show('Sticks in any order', 'Checking three sides needs three comparisons. Sorting cuts that to one.', { ts: 'let count = 0;', py: 'count = 0' });
    const order = ids.slice().sort((a, b) => input[a] - input[b]);
    order.forEach((from, i) => {
      nums[i] = input[from];
      ids[i] = from;
    });
    show('Sorted', 'Now pick the longest side. The two shorter sides only need to add up to more than it.', { ts: 'nums.sort((a, b) => a - b);', py: 'nums.sort()' });

    for (k = n - 1; k >= 2; k--) {
      left = 0;
      right = k - 1;
      show(`Longest side: ${nums[k]}`, 'Pair up the sticks before it, starting with the widest spread.', { ts: 'let right = k - 1;', py: 'left, right = 0, k - 1' });
      while (left < right) {
        const sum = nums[left] + nums[right];
        if (sum > nums[k]) {
          const added = right - left;
          count += added;
          show(`${nums[left]} + ${nums[right]} > ${nums[k]}: add ${added}`, `Every stick from left up to just before right is at least ${nums[left]}, so each also works with ${nums[right]}.`, { ts: 'count += right - left;', py: 'count += right - left' }, added);
          right--;
          if (left < right) show(`Done with ${nums[right + 1]} as middle side`, 'All its triangles are counted. Try the next shorter one.', { ts: 'right--;', py: 'right -= 1' });
        } else {
          left++;
          show(`${nums[left - 1]} + ${nums[right]} is only ${sum}`, `${nums[left - 1]} fails even with the biggest partner left, so drop it for this longest side.`, { ts: 'left++;', py: 'left += 1' });
        }
      }
    }
    k = -1;
    show(`${count} triangles`, 'Each was counted once: under its longest side and then its middle side.', { ts: 'return count;', py: 'return count' }, 0, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/two-pointers/valid-triangle-number',
  title: 'Valid Triangle Number',
  entryFnName: 'triangleNumber',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def triangle_number(nums: list[int]) -> int:
    """How many choices of three sticks form a triangle with some area."""
    nums.sort()
    count = 0

    for k in range(len(nums) - 1, 1, -1):
        left, right = 0, k - 1
        while left < right:
            if nums[left] + nums[right] > nums[k]:
                count += right - left
                right -= 1
            else:
                left += 1

    return count
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function triangleNumber(nums: number[]): number {
  nums.sort((a, b) => a - b);
  let count = 0;

  for (let k = nums.length - 1; k >= 2; k--) {
    let left = 0;
    let right = k - 1;
    while (left < right) {
      if (nums[left] + nums[right] > nums[k]) {
        count += right - left;
        right--;
      } else {
        left++;
      }
    }
  }

  return count;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'six', name: 'Six sticks', inputDisplay: '[7,3,12,5,10,4]', args: [[7, 3, 12, 5, 10, 4]], expected: 9 },
    { id: 'equal', name: 'All equal', inputDisplay: '[6,6,6,6]', args: [[6, 6, 6, 6]], expected: 4 },
    { id: 'flat', name: 'Sum equals the longest', inputDisplay: '[1,2,3,6]', args: [[1, 2, 3, 6]], expected: 0 },
    { id: 'zero', name: 'A zero stick', inputDisplay: '[0,4,4,5]', args: [[0, 4, 4, 5]], expected: 1 },
    { id: 'dups', name: 'Two sticks of one length', inputDisplay: '[2,3,4,5,5]', args: [[2, 3, 4, 5, 5]], expected: 8 },
    { id: 'short', name: 'Only two sticks', inputDisplay: '[9,5]', args: [[9, 5]], expected: 0 },
  ],
  complexity: { bruteForce: 'O(n³) time, O(1) space', optimal: 'O(n²) time, O(1) extra space besides sorting' },
  trace,
};

export default spec;
