import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  nums: number[];
  k: number;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Target 5', input: { nums: [2, 3, -2, 4, -1, 2], k: 5 } },
    { label: 'Zeros, target 0', input: { nums: [0, 0, 0], k: 0 } },
    { label: 'Returns to a total', input: { nums: [1, -1, 1, -1], k: 0 } },
  ],
  validate: ({ nums, k }) =>
    !Array.isArray(nums) || nums.length < 1 || nums.length > 10 || nums.some((v) => !Number.isInteger(v) || Math.abs(v) > 99)
      ? 'Use 1 to 10 whole numbers from -99 to 99.'
      : !Number.isInteger(k)
        ? 'The target must be a whole number.'
        : null,
  frames: ({ nums, k }) => {
    const frames: Frame[] = [];
    const seen = new Map<number, number>([[0, 1]]);
    // Indices where each running total was reached; -1 is the empty start.
    const where = new Map<number, number[]>([[0, [-1]]]);
    let total = 0;
    let count = 0;

    const show = (
      title: string,
      note: string,
      code: Frame['code'],
      opts: { i?: number; need?: number; hits?: number[]; done?: boolean } = {}
    ) => {
      const { i, need, hits = [], done } = opts;
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            label: 'nums',
            values: nums,
            tones: i === undefined ? {} : toneMap(range(0, i - 1), 'mute', [i], 'active'),
            windows: i === undefined ? [] : hits.map((start) => ({ from: start + 1, to: i, label: `sum ${k}`, tone: 'done' as const })),
          },
          {
            kind: 'map',
            label: 'running total → times seen',
            entries: [...seen].map(([key, value]) => ({ key, value, tone: key === need ? ('done' as const) : undefined })),
          },
        ],
        vars: { total, count, ...(need === undefined ? {} : { need }) },
        ...(done ? { result: count } : {}),
      });
    };

    show('One way to have total 0: take nothing', 'This lets a block that starts at index 0 be found like any other.', { ts: 'const seen = new Map<number, number>([[0, 1]]);', py: 'seen = {0: 1}' });
    nums.forEach((x, i) => {
      total += x;
      show(`Add ${x}: running total ${total}`, 'This is the sum of everything up to here.', { ts: 'total += x;', py: 'total += x' }, { i });
      const need = total - k;
      const hits = [...(where.get(need) ?? [])];
      count += hits.length;
      show(
        hits.length ? `${need} was seen ${hits.length} time${hits.length > 1 ? 's' : ''}: +${hits.length}` : `No earlier total of ${need}`,
        hits.length
          ? `Cutting the front off where the total was ${need} leaves exactly ${total} - ${need} = ${k}.`
          : `A block ending here sums to ${k} only if an earlier total was ${total} - ${k} = ${need}.`,
        { ts: 'count += seen.get(total - k) ?? 0;', py: 'count += seen.get(total - k, 0)' },
        { i, need, hits }
      );
      seen.set(total, (seen.get(total) ?? 0) + 1);
      where.set(total, [...(where.get(total) ?? []), i]);
      show(`Remember total ${total}`, 'Store it after the lookup, so a block is never empty.', { ts: 'seen.set(total, (seen.get(total) ?? 0) + 1);', py: 'seen[total] = seen.get(total, 0) + 1' }, { i });
    });
    show(`${count} subarrays sum to ${k}`, 'One pass, one lookup per item.', { ts: 'return count;', py: 'return count' }, { done: true });
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/prefix-sum/subarray-sum-equals-k',
  title: 'Subarray Sum Equals K',
  entryFnName: 'subarraySum',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def subarray_sum(nums: list[int], k: int) -> int:
    """Number of contiguous subarrays whose sum is k."""
    seen = {0: 1}
    total = 0
    count = 0

    for x in nums:
        total += x
        count += seen.get(total - k, 0)
        seen[total] = seen.get(total, 0) + 1

    return count
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function subarraySum(nums: number[], k: number): number {
  const seen = new Map<number, number>([[0, 1]]);
  let total = 0;
  let count = 0;

  for (const x of nums) {
    total += x;
    count += seen.get(total - k) ?? 0;
    seen.set(total, (seen.get(total) ?? 0) + 1);
  }

  return count;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'mixed', name: 'With negatives', inputDisplay: '[2,3,-2,4,-1,2], 5', args: [[2, 3, -2, 4, -1, 2], 5], expected: 3 },
    { id: 'zeros', name: 'All zeros', inputDisplay: '[0,0,0], 0', args: [[0, 0, 0], 0], expected: 6 },
    { id: 'back', name: 'Returns to a total', inputDisplay: '[1,-1,1,-1], 0', args: [[1, -1, 1, -1], 0], expected: 4 },
    { id: 'one', name: 'Single match', inputDisplay: '[7], 7', args: [[7], 7], expected: 1 },
    { id: 'none', name: 'No match', inputDisplay: '[1,2,3], 100', args: [[1, 2, 3], 100], expected: 0 },
    { id: 'neg', name: 'Negative target', inputDisplay: '[-2,-3,5], -5', args: [[-2, -3, 5], -5], expected: 1 },
  ],
  complexity: { bruteForce: 'O(n²) time, O(1) space', optimal: 'O(n) expected time, O(n) space' },
  trace,
};

export default spec;
