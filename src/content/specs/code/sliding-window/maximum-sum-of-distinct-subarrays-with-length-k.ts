import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  nums: number[];
  k: number;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Repeats come and go', input: { nums: [9, 4, 9, 2, 7, 7, 3, 5, 6], k: 3 } },
    { label: 'Never distinct', input: { nums: [6, 6, 6, 6], k: 2 } },
    { label: 'Big sum is illegal', input: { nums: [8, 8, 1, 2, 3], k: 3 } },
  ],
  validate: ({ nums, k }) =>
    !Array.isArray(nums) || nums.length < 1 || nums.length > 14
      ? 'Use 1 to 14 numbers.'
      : nums.some((x) => !Number.isInteger(x) || x < 1 || x > 99)
        ? 'Use whole numbers from 1 to 99.'
        : !Number.isInteger(k) || k < 1 || k > nums.length
          ? 'k must be a whole number from 1 to the array length.'
          : null,
  frames: ({ nums, k }) => {
    const frames: Frame[] = [];
    const counts = new Map<number, number>();
    let total = 0;
    let best = 0;
    const show = (title: string, note: string, code: Frame['code'], from: number, to: number, extra: Record<string, 'bad' | 'active'> = {}, done = false) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            label: 'nums',
            values: nums,
            tones: { ...toneMap(range(from, to), 'compare'), ...extra },
            windows: to >= from ? [{ from, to, label: `sum ${total}` }] : [],
          },
          { kind: 'map', label: 'Copies in the window', entries: [...counts].map(([key, value]) => ({ key, value, tone: value > 1 ? 'bad' as const : 'idle' as const })) },
        ],
        vars: { distinct: counts.size, total, best },
        ...(done ? { result: best } : {}),
      });
    };

    show('Nothing in the window yet', `We want ${k} neighbours that are all different. The map counts copies of each value.`, { ts: 'let best = 0;', py: 'best = 0' }, 0, -1);
    for (let right = 0; right < nums.length; right++) {
      const x = nums[right];
      counts.set(x, (counts.get(x) ?? 0) + 1);
      total += x;
      const from = Math.max(0, right - k + 1);
      if (right >= k) {
        const old = nums[right - k];
        const left = counts.get(old)! - 1;
        counts.set(old, left);
        total -= old;
        if (left === 0) counts.delete(old);
        show(
          `${x} enters, ${old} leaves`,
          left === 0 ? `No copy of ${old} remains, so its key is deleted. Otherwise it would still be counted as distinct.` : `Another ${old} is still inside, so the key stays with a lower count.`,
          left === 0 ? { ts: 'counts.delete(old);', py: 'del counts[old]' } : { ts: 'total -= old;', py: 'total -= old' },
          from,
          right,
          { [right - k]: 'bad', [right]: 'active' }
        );
      } else {
        show(`${x} enters`, 'The window is still filling.', { ts: 'total += nums[right];', py: 'total += x' }, from, right, { [right]: 'active' });
      }
      if (right >= k - 1) {
        const valid = counts.size === k;
        const record = valid && total > best;
        if (record) best = total;
        show(
          !valid ? `Repeat inside: ${total} is not allowed` : record ? `New best: ${best}` : `${total} does not beat ${best}`,
          valid ? `${k} different keys for ${k} items, so every value appears once.` : `Only ${counts.size} keys for ${k} items, so some value appears twice.`,
          valid ? { ts: 'best = Math.max(best, total);', py: 'best = max(best, total)' } : { ts: 'if (counts.size === k) {', py: 'if len(counts) == k:' },
          from,
          right
        );
      }
    }
    show('End of the array', best === 0 ? 'No block was all different, so the answer is 0.' : `The best all-different block sums to ${best}.`, { ts: 'return best;', py: 'return best' }, 0, -1, {}, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/sliding-window/maximum-sum-of-distinct-subarrays-with-length-k',
  title: 'Maximum Sum of Distinct Subarrays With Length K',
  entryFnName: 'maxDistinctSum',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def max_distinct_sum(nums: list[int], k: int) -> int:
    """Largest sum of k neighbours that are all different, or 0."""
    counts = {}
    total = 0
    best = 0

    for right, x in enumerate(nums):
        counts[x] = counts.get(x, 0) + 1
        total += x

        if right >= k:
            old = nums[right - k]
            counts[old] -= 1
            total -= old
            if counts[old] == 0:
                del counts[old]

        if len(counts) == k:
            best = max(best, total)

    return best
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function maxDistinctSum(nums: number[], k: number): number {
  const counts = new Map<number, number>();
  let total = 0;
  let best = 0;

  for (let right = 0; right < nums.length; right++) {
    counts.set(nums[right], (counts.get(nums[right]) || 0) + 1);
    total += nums[right];

    if (right >= k) {
      const old = nums[right - k];
      counts.set(old, counts.get(old)! - 1);
      total -= old;
      if (counts.get(old) === 0) {
        counts.delete(old);
      }
    }

    if (counts.size === k) {
      best = Math.max(best, total);
    }
  }

  return best;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'mixed', name: 'Repeats come and go', inputDisplay: '[9,4,9,2,7,7,3,5,6], 3', args: [[9, 4, 9, 2, 7, 7, 3, 5, 6], 3], expected: 18 },
    { id: 'one', name: 'One value', inputDisplay: '[5], 1', args: [[5], 1], expected: 5 },
    { id: 'none', name: 'Never distinct', inputDisplay: '[6,6,6,6], 2', args: [[6, 6, 6, 6], 2], expected: 0 },
    { id: 'illegal', name: 'Big sum is illegal', inputDisplay: '[8,8,1,2,3], 3', args: [[8, 8, 1, 2, 3], 3], expected: 11 },
    { id: 'whole', name: 'k equals length', inputDisplay: '[1,2,3], 3', args: [[1, 2, 3], 3], expected: 6 },
    { id: 'kone', name: 'k is 1 with repeats', inputDisplay: '[4,4,2], 1', args: [[4, 4, 2], 1], expected: 4 },
    { id: 'apart', name: 'Same value, far apart', inputDisplay: '[7,2,3,7], 3', args: [[7, 2, 3, 7], 3], expected: 12 },
  ],
  complexity: { bruteForce: 'O(nk) time, O(k) space', optimal: 'O(n) time, O(k) space' },
  trace,
};

export default spec;
