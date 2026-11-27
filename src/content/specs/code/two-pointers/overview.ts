import type { CodingSpec } from '@/content/specs/types';

export const overviewSpec: CodingSpec = {
  id: 'code/two-pointers/overview',
  title: 'Two Pointers Overview',
  entryFnName: 'twoSumSorted',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'helpers.py',
        readOnly: true,
        content: `# Shared sanity helper available in the multi-file sandbox
def is_non_decreasing(nums: list[int]) -> bool:
    return all(nums[i] <= nums[i + 1] for i in range(len(nums) - 1))
`,
      },
      {
        path: 'solution.py',
        content: `from helpers import is_non_decreasing


def two_sum_sorted(nums: list[int], target: int) -> list[int]:
    """
    Given a sorted array of integers \`nums\` and an integer \`target\`,
    return the 0-based indices [left, right] of two numbers that sum to target.
    Return [] if no such pair exists.
    """
    assert is_non_decreasing(nums), "Input must be sorted"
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
        path: 'helpers.ts',
        readOnly: true,
        content: `// Shared helper compiled alongside solution.ts via Sucrase
export function isNonDecreasing(nums: number[]): boolean {
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] < nums[i - 1]) return false;
  }
  return true;
}
`,
      },
      {
        path: 'solution.ts',
        content: `import { isNonDecreasing } from './helpers';

export function twoSumSorted(nums: number[], target: number): number[] {
  if (!isNonDecreasing(nums)) {
    throw new Error('Input must be sorted ascending');
  }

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
      name: 'Duplicate values summing to target',
      inputDisplay: 'nums=[1, 3, 3, 7], target=6',
      args: [[1, 3, 3, 7], 6],
      expected: [1, 2],
    },
    {
      id: 'two-elements',
      name: 'Minimum length (2 elements)',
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
      id: 'single-element',
      name: 'Single element (no self-pairing)',
      inputDisplay: 'nums=[4], target=8',
      args: [[4], 8],
      expected: [],
    },
  ],
  traceGeneratorId: 'two-sum-sorted',
  defaultInput: '{"nums":[2,7,11,15],"target":9}',
  inputLabel: 'Sorted array & target',
  inputPlaceholder: '{"nums":[2,7,11,15],"target":9}',
  complexity: {
    bruteForce: 'O(N²) time · O(1) space',
    optimal: 'O(N) time · O(1) space',
  },
};

export default overviewSpec;
