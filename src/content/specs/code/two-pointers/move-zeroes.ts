import type { CodingSpec } from '@/content/specs/types';

export const moveZeroesSpec: CodingSpec = {
  id: 'code/two-pointers/move-zeroes',
  title: 'Move Zeroes',
  entryFnName: 'moveZeroes',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def move_zeroes(nums: list[int]) -> None:
    """
    Move all 0s to the end of \`nums\` in-place while preserving
    the relative order of non-zero elements.
    """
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
    {
      id: 'classic',
      name: 'Mixed zeroes and positives',
      inputDisplay: 'nums=[0, 1, 0, 3, 12]',
      args: [[0, 1, 0, 3, 12]],
      expected: [1, 3, 12, 0, 0],
      inPlaceArgIndex: 0,
    },
    {
      id: 'single-zero',
      name: 'Single zero [0]',
      inputDisplay: 'nums=[0]',
      args: [[0]],
      expected: [0],
      inPlaceArgIndex: 0,
    },
    {
      id: 'no-zeroes',
      name: 'No zeroes [1, 2, 3, 4]',
      inputDisplay: 'nums=[1, 2, 3, 4]',
      args: [[1, 2, 3, 4]],
      expected: [1, 2, 3, 4],
      inPlaceArgIndex: 0,
    },
    {
      id: 'all-zeroes',
      name: 'All zeroes [0, 0, 0]',
      inputDisplay: 'nums=[0, 0, 0]',
      args: [[0, 0, 0]],
      expected: [0, 0, 0],
      inPlaceArgIndex: 0,
    },
    {
      id: 'leading-zeroes',
      name: 'Leading zeroes [0, 0, 1]',
      inputDisplay: 'nums=[0, 0, 1]',
      args: [[0, 0, 1]],
      expected: [1, 0, 0],
      inPlaceArgIndex: 0,
    },
    {
      id: 'negatives',
      name: 'Preserves negative numbers',
      inputDisplay: 'nums=[-1, 0, -5, 0, 2]',
      args: [[-1, 0, -5, 0, 2]],
      expected: [-1, -5, 2, 0, 0],
      inPlaceArgIndex: 0,
    },
    {
      id: 'empty',
      name: 'Empty array []',
      inputDisplay: 'nums=[]',
      args: [[]],
      expected: [],
      inPlaceArgIndex: 0,
    },
  ],
  traceGeneratorId: 'move-zeroes',
  defaultInput: '{"nums":[0,1,0,3,12]}',
  inputLabel: 'Integer array',
  inputPlaceholder: '{"nums":[0,1,0,3,12]}',
  complexity: {
    bruteForce: 'O(N²) in-place splice · or O(N) extra array',
    optimal: 'O(N) time · O(1) space',
  },
};

export default moveZeroesSpec;
