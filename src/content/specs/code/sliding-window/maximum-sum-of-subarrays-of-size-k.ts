import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  nums: number[];
  k: number;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Daily takings', input: { nums: [4, 2, 7, 1, 8, 2, 8, 1], k: 3 } },
    { label: 'All negative', input: { nums: [-5, -2, -8, -1, -4], k: 2 } },
    { label: 'Only two windows', input: { nums: [3, 1, 2], k: 2 } },
  ],
  validate: ({ nums, k }) =>
    !Array.isArray(nums) || nums.length < 1 || nums.length > 14
      ? 'Use 1 to 14 numbers.'
      : nums.some((x) => !Number.isInteger(x) || Math.abs(x) > 99)
        ? 'Use whole numbers from -99 to 99.'
        : !Number.isInteger(k) || k < 1 || k > nums.length
          ? 'k must be a whole number from 1 to the array length.'
          : null,
  frames: ({ nums, k }) => {
    const frames: Frame[] = [];
    let window = nums.slice(0, k).reduce((a, b) => a + b, 0);
    let best = window;
    let bestFrom = 0;
    const show = (title: string, note: string, code: Frame['code'], from: number, tones: ReturnType<typeof toneMap>, done = false) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            label: 'nums',
            values: nums,
            tones,
            windows: [{ from, to: from + k - 1, label: `sum ${done ? best : window}` }],
          },
        ],
        vars: { window, best },
        ...(done ? { result: best } : {}),
      });
    };

    show(
      `Add up the first ${k}`,
      'This is the only window summed item by item. It is also the first best, which keeps all-negative input correct.',
      { ts: 'let best = window;', py: 'best = window' },
      0,
      toneMap(range(0, k - 1), 'active')
    );
    for (let right = k; right < nums.length; right++) {
      const out = nums[right - k];
      const from = right - k + 1;
      window += nums[right] - out;
      show(
        `Slide: ${nums[right]} in, ${out} out`,
        `Add the difference ${nums[right] - out} to the old sum. The ${k - 1} shared items are not touched.`,
        { ts: 'window += nums[right] - nums[right - k];', py: 'window += nums[right] - nums[right - k]' },
        from,
        toneMap([right - k], 'bad', range(from, right - 1), 'compare', [right], 'active')
      );
      const record = window > best;
      if (record) {
        best = window;
        bestFrom = from;
      }
      show(
        record ? `New best: ${best}` : `${window} does not beat ${best}`,
        record ? 'Remember this sum. We never need to store the window itself.' : 'Keep the old best and slide on.',
        { ts: 'best = Math.max(best, window);', py: 'best = max(best, window)' },
        from,
        toneMap(range(from, right), record ? 'done' : 'compare')
      );
    }
    show('No windows left', `The largest sum of ${k} neighbours is ${best}.`, { ts: 'return best;', py: 'return best' }, bestFrom, toneMap(range(bestFrom, bestFrom + k - 1), 'done'), true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/sliding-window/maximum-sum-of-subarrays-of-size-k',
  title: 'Maximum Sum of Subarrays of Size K',
  entryFnName: 'maxSumOfSizeK',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def max_sum_of_size_k(nums: list[int], k: int) -> int:
    """Largest sum of k neighbouring values."""
    window = sum(nums[:k])
    best = window

    for right in range(k, len(nums)):
        window += nums[right] - nums[right - k]
        best = max(best, window)

    return best
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function maxSumOfSizeK(nums: number[], k: number): number {
  let window = 0;
  for (let i = 0; i < k; i++) {
    window += nums[i];
  }
  let best = window;

  for (let right = k; right < nums.length; right++) {
    window += nums[right] - nums[right - k];
    best = Math.max(best, window);
  }

  return best;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'takings', name: 'Daily takings', inputDisplay: '[4,2,7,1,8,2,8,1], 3', args: [[4, 2, 7, 1, 8, 2, 8, 1], 3], expected: 18 },
    { id: 'single', name: 'One value', inputDisplay: '[6], 1', args: [[6], 1], expected: 6 },
    { id: 'negative', name: 'All negative', inputDisplay: '[-5,-2,-8,-1,-4], 2', args: [[-5, -2, -8, -1, -4], 2], expected: -5 },
    { id: 'whole', name: 'k equals length', inputDisplay: '[3,1,2], 3', args: [[3, 1, 2], 3], expected: 6 },
    { id: 'kone', name: 'k is 1', inputDisplay: '[2,9,4], 1', args: [[2, 9, 4], 1], expected: 9 },
    { id: 'ties', name: 'All equal', inputDisplay: '[5,5,5,5], 2', args: [[5, 5, 5, 5], 2], expected: 10 },
  ],
  complexity: { bruteForce: 'O(nk) time, O(1) space', optimal: 'O(n) time, O(1) space' },
  trace,
};

export default spec;
