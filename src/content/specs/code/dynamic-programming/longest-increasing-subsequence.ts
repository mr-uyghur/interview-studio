import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  nums: number[];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Eight readings', input: { nums: [4, 9, 2, 5, 3, 7, 8, 6] } },
    { label: 'All equal', input: { nums: [5, 5, 5] } },
    { label: 'Falling', input: { nums: [9, 7, 4, 1] } },
  ],
  validate: ({ nums }) =>
    !Array.isArray(nums) || nums.length < 1 || nums.length > 10
      ? 'Use 1 to 10 numbers.'
      : nums.some((x) => !Number.isInteger(x) || x < -99 || x > 99)
        ? 'Use whole numbers from -99 to 99.'
        : null,
  frames: ({ nums }) => {
    const frames: Frame[] = [];
    const n = nums.length;
    const dp: number[] = new Array(n).fill(1);
    const prev: number[] = new Array(n).fill(-1);
    const all = range(0, n - 1);
    let filled = 0;

    const chain = (i: number) => {
      const out: number[] = [];
      for (let k = i; k >= 0; k = prev[k]) out.unshift(k);
      return out;
    };

    const push = (title: string, note: string, code: Frame['code'], i: number | null, from: number[] = [], mark: number[] = []) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'grid',
            label: 'len = longest rising run that ends at each value',
            rowLabels: ['value', 'len', 'now'],
            colLabels: all.map(String),
            cells: [[...nums], all.map((k) => (k < filled ? dp[k] : null)), all.map((k) => (k === i ? dp[k] : ''))],
            tones: {
              ...toneMap(range(0, filled - 1).map((k) => `1,${k}`), 'done'),
              ...toneMap(from.flatMap((k) => [`0,${k}`, `1,${k}`]), 'compare'),
              ...toneMap(mark.map((k) => `0,${k}`), 'done'),
              ...(i === null ? {} : { [`0,${i}`]: 'active' as const, [`2,${i}`]: 'active' as const }),
            },
            arrows: i === null ? [] : from.map((k) => ({ from: [1, k] as [number, number], to: [2, i] as [number, number], tone: k === prev[i] ? ('done' as const) : ('compare' as const) })),
          },
        ],
      });
    };

    push('Every value is a run of length 1 by itself', 'For each position we ask: which earlier, smaller value can I attach to?', { ts: 'const len = new Array<number>(nums.length).fill(1);', py: 'length = [1] * len(nums)' }, null);
    for (let i = 0; i < n; i++) {
      const from = range(0, i - 1).filter((j) => nums[j] < nums[i]);
      for (const j of from) {
        if (dp[j] + 1 > dp[i]) {
          dp[i] = dp[j] + 1;
          prev[i] = j;
        }
      }
      push(
        prev[i] < 0 ? `${nums[i]} starts its own run` : `${nums[i]} extends the run ending at ${nums[prev[i]]}: length ${dp[i]}`,
        from.length === 0
          ? 'No earlier value is smaller, so nothing can come before it.'
          : `Arrows come from every earlier value below ${nums[i]}. The longest of those runs (${dp[i] - 1}) gets this value added.`,
        from.length
          ? { ts: 'len[i] = Math.max(len[i], len[j] + 1);', py: 'length[i] = max(length[i], length[j] + 1)' }
          : { ts: 'for (let j = 0; j < i; j++) {', py: 'for j in range(i):' },
        i,
        from
      );
      filled = i + 1;
    }
    const best = Math.max(...dp);
    const end = dp.indexOf(best);
    push(
      `Answer: ${best}, ending at ${nums[end]}`,
      `The best run can end anywhere, so take the largest cell. One such run: ${chain(end).map((k) => nums[k]).join(', ')}.`,
      { ts: 'return Math.max(0, ...len);', py: 'return max(length, default=0)' },
      null,
      [],
      chain(end)
    );
    frames[frames.length - 1].result = best;
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/dynamic-programming/longest-increasing-subsequence',
  title: 'Longest Increasing Subsequence',
  entryFnName: 'longestRising',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def longest_rising(nums: list[int]) -> int:
    """Length of the longest strictly increasing subsequence."""
    length = [1] * len(nums)

    for i in range(len(nums)):
        for j in range(i):
            if nums[j] < nums[i]:
                length[i] = max(length[i], length[j] + 1)

    return max(length, default=0)
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function longestRising(nums: number[]): number {
  const len = new Array<number>(nums.length).fill(1);

  for (let i = 0; i < nums.length; i++) {
    for (let j = 0; j < i; j++) {
      if (nums[j] < nums[i]) {
        len[i] = Math.max(len[i], len[j] + 1);
      }
    }
  }

  return Math.max(0, ...len);
}
`,
      },
    ],
  },
  testCases: [
    { id: 'normal', name: 'Eight readings', inputDisplay: '[4,9,2,5,3,7,8,6]', args: [[4, 9, 2, 5, 3, 7, 8, 6]], expected: 4 },
    { id: 'empty', name: 'Empty list', inputDisplay: '[]', args: [[]], expected: 0 },
    { id: 'one', name: 'One value', inputDisplay: '[3]', args: [[3]], expected: 1 },
    { id: 'equal', name: 'All equal', inputDisplay: '[5,5,5]', args: [[5, 5, 5]], expected: 1 },
    { id: 'down', name: 'Falling', inputDisplay: '[9,7,4,1]', args: [[9, 7, 4, 1]], expected: 1 },
    { id: 'neg', name: 'Negatives', inputDisplay: '[-5,-2,-8,0]', args: [[-5, -2, -8, 0]], expected: 3 },
    { id: 'middle', name: 'Best run ends early', inputDisplay: '[1,2,3,0]', args: [[1, 2, 3, 0]], expected: 3 },
  ],
  complexity: { bruteForce: 'O(2ⁿ × n) time, O(n) space', optimal: 'O(n²) time with this table; O(n log n) with binary search; O(n) space' },
  trace,
};

export default spec;
