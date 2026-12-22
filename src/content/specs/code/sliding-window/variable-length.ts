import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  nums: number[];
  budget: number;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Errands, 8 hours', input: { nums: [3, 1, 2, 1, 5, 2, 2, 1], budget: 8 } },
    { label: 'One task too long', input: { nums: [2, 2, 9, 1, 1, 1], budget: 5 } },
    { label: 'Nothing fits', input: { nums: [7, 8, 9], budget: 4 } },
  ],
  validate: ({ nums, budget }) =>
    !Array.isArray(nums) || nums.length < 1 || nums.length > 14
      ? 'Use 1 to 14 numbers.'
      : nums.some((x) => !Number.isInteger(x) || x < 0 || x > 99)
        ? 'Use whole numbers from 0 to 99. Negatives break this method.'
        : !Number.isInteger(budget) || budget < 0 || budget > 999
          ? 'The budget must be a whole number from 0 to 999.'
          : null,
  frames: ({ nums, budget }) => {
    const frames: Frame[] = [];
    let left = 0;
    let total = 0;
    let best = 0;
    let bestFrom = 0;
    const show = (title: string, note: string, code: Frame['code'], right: number, extra: Record<string, 'bad' | 'active'> = {}, done = false) => {
      const from = done ? bestFrom : left;
      const to = done ? bestFrom + best - 1 : right;
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            label: 'Hours per task',
            values: nums,
            tones: { ...toneMap(range(from, to), done ? 'done' : 'compare'), ...extra },
            pointers: done ? [] : [...(left < nums.length ? [{ name: 'left', index: left }] : []), ...(right >= 0 ? [{ name: 'right', index: right, tone: 'compare' as const }] : [])],
            windows: to >= from ? [{ from, to, label: done ? `${best} tasks` : `total ${total}`, tone: total > budget && !done ? 'bad' as const : 'active' as const }] : [],
          },
        ],
        vars: { budget, total, best },
        ...(done ? { result: best } : {}),
      });
    };

    show('Empty window', `We want the most neighbouring tasks whose hours add up to at most ${budget}.`, { ts: 'let left = 0;', py: 'left = 0' }, -1);
    for (let right = 0; right < nums.length; right++) {
      total += nums[right];
      show(
        `Grow: take ${nums[right]}`,
        total > budget ? `The total is ${total}, over ${budget}. The window must shrink before it can count.` : `The total is ${total}, still within ${budget}.`,
        { ts: 'total += nums[right];', py: 'total += x' },
        right,
        { [right]: 'active' }
      );
      while (total > budget) {
        const out = nums[left];
        total -= out;
        left++;
        show(
          `Shrink: drop ${out}`,
          total > budget ? `Still ${total}, over budget. Keep removing from the left.` : left > right ? 'The task alone was too long, so the window is now empty.' : `Back to ${total}. The window is valid again.`,
          { ts: 'total -= nums[left];', py: 'total -= nums[left]' },
          right,
          { [left - 1]: 'bad' }
        );
      }
      const length = right - left + 1;
      const record = length > best;
      if (record) {
        best = length;
        bestFrom = left;
      }
      show(
        record ? `New longest: ${best}` : `Length ${length} does not beat ${best}`,
        'This is the longest valid window that ends at right.',
        { ts: 'best = Math.max(best, right - left + 1);', py: 'best = max(best, right - left + 1)' },
        right
      );
    }
    show('Done', `Both edges only moved forward. The longest run within budget has ${best} tasks.`, { ts: 'return best;', py: 'return best' }, nums.length - 1, {}, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/sliding-window/variable-length',
  title: 'Longest Run Within a Budget',
  entryFnName: 'longestWithin',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def longest_within(nums: list[int], budget: int) -> int:
    """Longest run of non-negative values with sum at most budget."""
    left = 0
    total = 0
    best = 0

    for right, x in enumerate(nums):
        total += x
        while total > budget:
            total -= nums[left]
            left += 1
        best = max(best, right - left + 1)

    return best
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function longestWithin(nums: number[], budget: number): number {
  let left = 0;
  let total = 0;
  let best = 0;

  for (let right = 0; right < nums.length; right++) {
    total += nums[right];
    while (total > budget) {
      total -= nums[left];
      left++;
    }
    best = Math.max(best, right - left + 1);
  }

  return best;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'errands', name: 'Errands', inputDisplay: '[3,1,2,1,5,2,2,1], 8', args: [[3, 1, 2, 1, 5, 2, 2, 1], 8], expected: 4 },
    { id: 'empty', name: 'No tasks', inputDisplay: '[], 5', args: [[], 5], expected: 0 },
    { id: 'none', name: 'Nothing fits', inputDisplay: '[7,8,9], 4', args: [[7, 8, 9], 4], expected: 0 },
    { id: 'long', name: 'One task too long', inputDisplay: '[2,2,9,1,1,1], 5', args: [[2, 2, 9, 1, 1, 1], 5], expected: 3 },
    { id: 'all', name: 'Everything fits', inputDisplay: '[1,2,3], 10', args: [[1, 2, 3], 10], expected: 3 },
    { id: 'zeros', name: 'Zeros with no budget', inputDisplay: '[0,0,4,0,0,0], 0', args: [[0, 0, 4, 0, 0, 0], 0], expected: 3 },
  ],
  complexity: { bruteForce: 'O(n²) time, O(1) space', optimal: 'O(n) time, O(1) space' },
  trace,
};

export default spec;
