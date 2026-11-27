import type { CodingSpec } from '@/content/specs/types';

export const twoSumSpec: CodingSpec = {
  id: 'code/two-pointers/two-sum',
  title: 'Two Sum (Sorted)',
  entryFnName: 'twoSum',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def two_sum(nums: list[int], target: int) -> list[int]:
    """
    Given a non-decreasing integer array \`nums\` and \`target\`,
    return 0-based indices [left, right] of two distinct elements summing to target.
    Return [] if no valid pair exists.
    """
    left, right = 0, len(nums) - 1

    while left < right:
        curr = nums[left] + nums[right]
        if curr == target:
            return [left, right]
        if curr < target:
            left += 1
        else:
            right -= 1

    return []
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function twoSum(nums: number[], target: number): number[] {
  let left = 0;
  let right = nums.length - 1;

  while (left < right) {
    const sum = nums[left] + nums[right];
    if (sum === target) {
      return [left, right];
    }
    if (sum < target) {
      left++;
    } else {
      right--;
    }
  }

  return [];
}
`,
      },
    ],
  },
  testCases: [
    {
      id: 'classic',
      name: 'Classic sorted pair',
      inputDisplay: 'nums=[2, 7, 11, 15], target=9',
      args: [[2, 7, 11, 15], 9],
      expected: [0, 1],
    },
    {
      id: 'inner-sweep',
      name: 'Inner convergence',
      inputDisplay: 'nums=[1, 3, 4, 6, 8, 11, 14], target=14',
      args: [[1, 3, 4, 6, 8, 11, 14], 14],
      expected: [1, 5],
    },
    {
      id: 'negatives',
      name: 'Negative values',
      inputDisplay: 'nums=[-5, -2, 0, 3, 6, 10], target=4',
      args: [[-5, -2, 0, 3, 6, 10], 4],
      expected: [1, 4],
    },
    {
      id: 'duplicates',
      name: 'Duplicate values at distinct indices',
      inputDisplay: 'nums=[1, 3, 3, 7], target=6',
      args: [[1, 3, 3, 7], 6],
      expected: [1, 2],
    },
    {
      id: 'two-elements',
      name: 'Minimum valid pair (2 elements)',
      inputDisplay: 'nums=[-3, 3], target=0',
      args: [[-3, 3], 0],
      expected: [0, 1],
    },
    {
      id: 'no-solution',
      name: 'No valid pair returns []',
      inputDisplay: 'nums=[1, 2, 4, 9], target=8',
      args: [[1, 2, 4, 9], 8],
      expected: [],
    },
    {
      id: 'empty',
      name: 'Empty array edge case',
      inputDisplay: 'nums=[], target=0',
      args: [[], 0],
      expected: [],
    },
  ],
  traceGeneratorId: 'two-sum',
  defaultInput: '{"nums":[2,7,11,15],"target":9}',
  inputLabel: 'Sorted array & target',
  inputPlaceholder: '{"nums":[2,7,11,15],"target":9}',
  complexity: {
    bruteForce: 'O(N²) time · O(1) space',
    optimal: 'O(N) time · O(1) space',
  },
};

export default twoSumSpec;
