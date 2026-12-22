import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  nums: number[];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Gappy shelf', input: { nums: [7, 0, 4, 0, 0, 9, 2] } },
    { label: 'Zeros first', input: { nums: [0, 0, 5] } },
    { label: 'No zeros', input: { nums: [3, 1, 2] } },
  ],
  validate: ({ nums }) =>
    !Array.isArray(nums) || nums.length < 1 || nums.length > 12 || !nums.every((v) => Number.isInteger(v) && Math.abs(v) <= 99)
      ? 'Use 1 to 12 whole numbers between -99 and 99.'
      : null,
  frames: ({ nums: input }) => {
    const frames: Frame[] = [];
    const nums = [...input];
    const n = nums.length;
    const ids = nums.map((_, i) => i);
    let write = 0;
    let read = 0;

    const show = (title: string, note: string, code: Frame['code'], done = false) => {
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
            tones: done
              ? toneMap(range(0, write - 1), 'done', range(write, n - 1), 'mute')
              : toneMap(range(0, write - 1), 'done', range(write, read - 1), 'mute', read < n ? [read] : [], 'active'),
            pointers: done ? [] : [{ name: 'write', index: write }, ...(read < n ? [{ name: 'read', index: read, tone: 'compare' as const }] : [])],
          },
        ],
        vars: { kept: write },
        ...(done ? { result: [...nums] } : {}),
      });
    };

    show('Nothing placed yet', 'write marks the first slot that does not yet hold its final value.', { ts: 'let write = 0;', py: 'write = 0' });
    for (read = 0; read < n; read++) {
      if (nums[read] === 0) {
        show('A zero: read moves on alone', 'write stays, so it keeps pointing at the first zero of the gap.', { ts: 'if (nums[read] !== 0) {', py: 'if nums[read] != 0:' });
        continue;
      }
      const value = nums[read];
      if (read === write) {
        write++;
        show(`${value} is already in place`, 'No zero has appeared before it, so there is nothing to swap.', { ts: 'write++;', py: 'write += 1' });
      } else {
        [nums[write], nums[read]] = [nums[read], nums[write]];
        [ids[write], ids[read]] = [ids[read], ids[write]];
        show(`Swap ${value} back to slot ${write}`, 'The item at write is a zero, so the swap pushes a zero forward and pulls the value into order.', { ts: '[nums[write], nums[read]] = [nums[read], nums[write]];', py: 'nums[write], nums[read] = nums[read], nums[write]' });
        write++;
      }
    }
    show('Done', `${write} values sit in their original order, and every zero is behind them.`, { ts: 'for (let read = 0; read < nums.length; read++) {', py: 'for read in range(len(nums)):' }, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/two-pointers/move-zeroes',
  title: 'Move Zeroes',
  entryFnName: 'moveZeroes',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def move_zeroes(nums: list[int]) -> None:
    """Push zeros to the back in place, keeping the other values in order."""
    write = 0
    for read in range(len(nums)):
        if nums[read] != 0:
            if read != write:
                nums[write], nums[read] = nums[read], nums[write]
            write += 1
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function moveZeroes(nums: number[]): void {
  let write = 0;
  for (let read = 0; read < nums.length; read++) {
    if (nums[read] !== 0) {
      if (read !== write) {
        [nums[write], nums[read]] = [nums[read], nums[write]];
      }
      write++;
    }
  }
}
`,
      },
    ],
  },
  testCases: [
    { id: 'shelf', name: 'Gappy shelf', inputDisplay: '[7,0,4,0,0,9,2]', args: [[7, 0, 4, 0, 0, 9, 2]], expected: [7, 4, 9, 2, 0, 0, 0], inPlaceArgIndex: 0 },
    { id: 'front', name: 'Zeros first', inputDisplay: '[0,0,5]', args: [[0, 0, 5]], expected: [5, 0, 0], inPlaceArgIndex: 0 },
    { id: 'none', name: 'No zeros', inputDisplay: '[3,1,2]', args: [[3, 1, 2]], expected: [3, 1, 2], inPlaceArgIndex: 0 },
    { id: 'all', name: 'Only zeros', inputDisplay: '[0,0]', args: [[0, 0]], expected: [0, 0], inPlaceArgIndex: 0 },
    { id: 'neg', name: 'Negatives are not zeros', inputDisplay: '[0,-3,0,-1]', args: [[0, -3, 0, -1]], expected: [-3, -1, 0, 0], inPlaceArgIndex: 0 },
    { id: 'empty', name: 'Empty array', inputDisplay: '[]', args: [[]], expected: [], inPlaceArgIndex: 0 },
  ],
  complexity: { bruteForce: 'O(n²) time, O(1) space (shift for every zero)', optimal: 'O(n) time, O(1) space' },
  trace,
};

export default spec;
