import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  nums: number[];
  target: number;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Repeated target', input: { nums: [3, 8, 8, 12, 19, 27, 31], target: 8 } },
    { label: 'Missing value', input: { nums: [3, 8, 8, 12, 19, 27, 31], target: 20 } },
    { label: 'Bigger than all', input: { nums: [3, 8, 12], target: 40 } },
  ],
  validate: ({ nums, target }) =>
    !Array.isArray(nums) || nums.length > 14 || nums.some((v) => !Number.isInteger(v))
      ? 'Use up to 14 whole numbers.'
      : nums.some((v, i) => i > 0 && v < nums[i - 1])
        ? 'The numbers must be in ascending order.'
        : !Number.isInteger(target)
          ? 'The target must be a whole number.'
          : null,
  frames: ({ nums, target }) => {
    const frames: Frame[] = [];
    const n = nums.length;
    let left = 0;
    let right = n;

    const show = (title: string, note: string, code: Frame['code'], mid: number | null, done = false) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            label: `Where does ${target} start?`,
            values: [...nums, 'end'],
            tones: done
              ? toneMap(range(0, n), 'mute', [left], 'done')
              : toneMap(range(0, left - 1), 'bad', range(right + 1, n), 'mute', mid === null ? [] : [mid], 'compare'),
            pointers: done
              ? [{ name: 'answer', index: left }]
              : [
                  { name: 'left', index: left },
                  { name: 'right', index: right },
                  ...(mid === null ? [] : [{ name: 'mid', index: mid, tone: 'compare' as const }]),
                ],
            windows: done ? [] : [{ from: left, to: right, label: 'answer is in here' }],
          },
        ],
        vars: { left, right, ...(mid === null ? {} : { mid }) },
        ...(done ? { result: left } : {}),
      });
    };

    show('Every position is possible', `The answer can be any index from 0 to ${n}. Index ${n} means no value is large enough.`, { ts: 'let right = nums.length;', py: 'left, right = 0, len(nums)' }, null);
    while (left < right) {
      const mid = Math.floor((left + right) / 2);
      show(`Ask index ${mid}: is ${nums[mid]} at least ${target}?`, 'One question about the middle settles about half of the positions.', { ts: 'const mid = Math.floor((left + right) / 2);', py: 'mid = (left + right) // 2' }, mid);
      if (nums[mid] < target) {
        left = mid + 1;
        show(`No: ${nums[mid]} is too small`, `Everything up to index ${mid} is too small as well, so the answer starts after it.`, { ts: 'left = mid + 1;', py: 'left = mid + 1' }, null);
      } else {
        right = mid;
        show(`Yes: index ${mid} could be the answer`, 'Keep it, and drop everything to its right: those are later than a position that already works.', { ts: 'right = mid;', py: 'right = mid' }, null);
      }
    }
    show('One position left', left === n ? `No value reaches ${target}, so the answer is ${n}.` : `Index ${left} is the first value that is at least ${target}.`, { ts: 'return left;', py: 'return left' }, null, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/binary-search/overview',
  title: 'First Position at Least Target',
  entryFnName: 'firstAtLeast',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def first_at_least(nums: list[int], target: int) -> int:
    """First index whose value is >= target, or len(nums) if none is."""
    left, right = 0, len(nums)

    while left < right:
        mid = (left + right) // 2
        if nums[mid] < target:
            left = mid + 1
        else:
            right = mid

    return left
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function firstAtLeast(nums: number[], target: number): number {
  let left = 0;
  let right = nums.length;

  while (left < right) {
    const mid = Math.floor((left + right) / 2);
    if (nums[mid] < target) {
      left = mid + 1;
    } else {
      right = mid;
    }
  }

  return left;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'dupes', name: 'Repeated target', inputDisplay: '[3,8,8,12,19], 8', args: [[3, 8, 8, 12, 19], 8], expected: 1 },
    { id: 'gap', name: 'Missing value', inputDisplay: '[3,8,12,19,27], 20', args: [[3, 8, 12, 19, 27], 20], expected: 4 },
    { id: 'high', name: 'Bigger than all', inputDisplay: '[3,8,12], 40', args: [[3, 8, 12], 40], expected: 3 },
    { id: 'low', name: 'Smaller than all', inputDisplay: '[3,8,12], -1', args: [[3, 8, 12], -1], expected: 0 },
    { id: 'empty', name: 'Empty list', inputDisplay: '[], 5', args: [[], 5], expected: 0 },
    { id: 'same', name: 'All equal', inputDisplay: '[4,4,4,4], 4', args: [[4, 4, 4, 4], 4], expected: 0 },
  ],
  complexity: { bruteForce: 'O(n) time, O(1) space', optimal: 'O(log n) time, O(1) space' },
  trace,
};

export default spec;
