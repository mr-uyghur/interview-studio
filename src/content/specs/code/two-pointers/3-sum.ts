import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  nums: number[];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Ledger entries', input: { nums: [3, -2, 0, -1, 1, -2, 4] } },
    { label: 'All zeros', input: { nums: [0, 0, 0, 0] } },
    { label: 'All positive', input: { nums: [5, 2, 7, 1] } },
  ],
  validate: ({ nums }) =>
    !Array.isArray(nums) || nums.length < 3 || nums.length > 9 || !nums.every((v) => Number.isInteger(v) && Math.abs(v) <= 99)
      ? 'Use 3 to 9 whole numbers between -99 and 99.'
      : null,
  frames: ({ nums: input }) => {
    const frames: Frame[] = [];
    const nums = [...input];
    const n = nums.length;
    const ids = nums.map((_, i) => i);
    const triples: number[][] = [];
    let i = -1;
    let left = -1;
    let right = -1;

    const show = (title: string, note: string, code: Frame['code'], done = false) => {
      const pointers = [];
      if (!done && i >= 0) pointers.push({ name: 'i', index: i, tone: 'alt' as const });
      if (!done && left > i && left < n) pointers.push({ name: 'left', index: left, tone: 'active' as const });
      if (!done && right > left && right < n) pointers.push({ name: 'right', index: right, tone: 'compare' as const });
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
            tones: done || i < 0 ? {} : toneMap(range(0, i - 1), 'mute', [i], 'alt', pointers.slice(1).map((p) => p.index), 'active'),
            pointers,
          },
          { kind: 'stack', label: 'Triples found', items: triples.map((t) => ({ value: t.join(', ') })) },
        ],
        vars: !done && left >= 0 && left < right ? { sum: nums[i] + nums[left] + nums[right] } : {},
        ...(done ? { result: triples.map((t) => [...t]) } : {}),
      });
    };

    show('Unsorted input', 'With no order, moving a pointer tells us nothing. Sort first.', { ts: 'const triples: number[][] = [];', py: 'triples = []' });
    const order = ids.slice().sort((a, b) => input[a] - input[b]);
    order.forEach((from, k) => {
      nums[k] = input[from];
      ids[k] = from;
    });
    show('Sorted', 'Equal values now sit side by side, and Two Sum moves work again.', { ts: 'nums.sort((a, b) => a - b);', py: 'nums.sort()' });

    for (i = 0; i < n - 2; i++) {
      left = -1;
      right = -1;
      if (nums[i] > 0) {
        show(`Smallest is ${nums[i]}: stop`, 'Everything from here is positive, so no three of them can reach 0.', { ts: 'if (nums[i] > 0) break;', py: 'break' });
        break;
      }
      if (i > 0 && nums[i] === nums[i - 1]) {
        show(`Skip the repeated ${nums[i]}`, 'The earlier copy already searched with this first value, over an even longer range.', { ts: 'if (i > 0 && nums[i] === nums[i - 1]) continue;', py: 'continue' });
        continue;
      }
      left = i + 1;
      right = n - 1;
      show(`Fix ${nums[i]}, look for a pair summing to ${0 - nums[i]}`, 'The rest of the array is sorted, so this is Two Sum on it.', { ts: 'let right = nums.length - 1;', py: 'left, right = i + 1, len(nums) - 1' });
      while (left < right) {
        const sum = nums[i] + nums[left] + nums[right];
        if (sum < 0) {
          left++;
          show(`Sum ${sum} is below 0: raise left`, 'Only a bigger small value can help.', { ts: 'left++;', py: 'left += 1' });
        } else if (sum > 0) {
          right--;
          show(`Sum ${sum} is above 0: lower right`, 'Only a smaller big value can help.', { ts: 'right--;', py: 'right -= 1' });
        } else {
          triples.push([nums[i], nums[left], nums[right]]);
          show(`Found ${nums[i]}, ${nums[left]}, ${nums[right]}`, 'Record it. Keep going: other pairs may work with the same first value.', { ts: 'triples.push([nums[i], nums[left], nums[right]]);', py: 'triples.append([nums[i], nums[left], nums[right]])' });
          left++;
          right--;
          show('Move both inward', 'With the first value fixed, a used middle value has exactly one partner. Neither can give a new triple.', { ts: 'left++;@@2', py: 'left += 1@@2' });
          while (left < right && nums[left] === nums[left - 1]) {
            left++;
            show(`Skip the repeated ${nums[left - 1]}`, 'The same middle value would rebuild the triple just recorded.', { ts: 'while (left < right && nums[left] === nums[left - 1]) left++;', py: 'left += 1@@3' });
          }
        }
      }
    }
    i = -1;
    show(`${triples.length} distinct ${triples.length === 1 ? 'triple' : 'triples'}`, 'Duplicates were skipped as they appeared, so no set or cleanup pass is needed.', { ts: 'return triples;', py: 'return triples' }, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/two-pointers/3-sum',
  title: '3-Sum',
  entryFnName: 'threeSum',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def three_sum(nums: list[int]) -> list[list[int]]:
    """Every distinct triple of values that adds to zero."""
    nums.sort()
    triples = []

    for i in range(len(nums) - 2):
        if nums[i] > 0:
            break
        if i > 0 and nums[i] == nums[i - 1]:
            continue

        left, right = i + 1, len(nums) - 1
        while left < right:
            total = nums[i] + nums[left] + nums[right]
            if total < 0:
                left += 1
            elif total > 0:
                right -= 1
            else:
                triples.append([nums[i], nums[left], nums[right]])
                left += 1
                right -= 1
                while left < right and nums[left] == nums[left - 1]:
                    left += 1

    return triples
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function threeSum(nums: number[]): number[][] {
  nums.sort((a, b) => a - b);
  const triples: number[][] = [];

  for (let i = 0; i < nums.length - 2; i++) {
    if (nums[i] > 0) break;
    if (i > 0 && nums[i] === nums[i - 1]) continue;

    let left = i + 1;
    let right = nums.length - 1;
    while (left < right) {
      const total = nums[i] + nums[left] + nums[right];
      if (total < 0) {
        left++;
      } else if (total > 0) {
        right--;
      } else {
        triples.push([nums[i], nums[left], nums[right]]);
        left++;
        right--;
        while (left < right && nums[left] === nums[left - 1]) left++;
      }
    }
  }

  return triples;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'ledger', name: 'Ledger entries', inputDisplay: '[3,-2,0,-1,1,-2,4]', args: [[3, -2, 0, -1, 1, -2, 4]], expected: [[-2, -2, 4], [-2, -1, 3], [-1, 0, 1]], unorderedArray: true },
    { id: 'zeros', name: 'Four zeros give one triple', inputDisplay: '[0,0,0,0]', args: [[0, 0, 0, 0]], expected: [[0, 0, 0]], unorderedArray: true },
    { id: 'none', name: 'All positive', inputDisplay: '[5,2,7,1]', args: [[5, 2, 7, 1]], expected: [], unorderedArray: true },
    { id: 'short', name: 'Only two numbers', inputDisplay: '[2,-2]', args: [[2, -2]], expected: [], unorderedArray: true },
    { id: 'dups', name: 'Repeats on both sides', inputDisplay: '[-3,1,1,1,2,2]', args: [[-3, 1, 1, 1, 2, 2]], expected: [[-3, 1, 2]], unorderedArray: true },
    { id: 'two', name: 'Two triples, one first value', inputDisplay: '[-5,0,1,4,5,5]', args: [[-5, 0, 1, 4, 5, 5]], expected: [[-5, 0, 5], [-5, 1, 4]], unorderedArray: true },
  ],
  complexity: { bruteForce: 'O(n³) time, O(1) extra space', optimal: 'O(n²) time, O(1) extra space besides sorting and output' },
  trace,
};

export default spec;
