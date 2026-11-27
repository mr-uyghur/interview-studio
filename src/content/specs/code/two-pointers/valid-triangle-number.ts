import type { CodingSpec } from '@/content/specs/types';

export const validTriangleNumberSpec: CodingSpec = {
  id: 'code/two-pointers/valid-triangle-number',
  title: 'Valid Triangle Number',
  entryFnName: 'triangleNumber',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def triangle_number(nums: list[int]) -> int:
    """
    Count the number of index triplets (i, j, k) with i < j < k that can
    form the sides of a non-degenerate triangle.
    """
    nums.sort()
    count = 0

    for k in range(len(nums) - 1, 1, -1):
        left, right = 0, k - 1
        while left < right:
            if nums[left] + nums[right] > nums[k]:
                count += right - left
                right -= 1
            else:
                left += 1

    return count
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function triangleNumber(nums: number[]): number {
  nums.sort((a, b) => a - b);
  let count = 0;

  for (let k = nums.length - 1; k >= 2; k--) {
    let left = 0;
    let right = k - 1;

    while (left < right) {
      if (nums[left] + nums[right] > nums[k]) {
        count += right - left;
        right--;
      } else {
        left++;
      }
    }
  }

  return count;
}
`,
      },
    ],
  },
  testCases: [
    {
      id: 'classic',
      name: 'Classic [2, 2, 3, 4]',
      inputDisplay: 'nums=[2, 2, 3, 4]',
      args: [[2, 2, 3, 4]],
      expected: 3,
    },
    {
      id: 'unsorted',
      name: 'Unsorted [4, 2, 3, 4]',
      inputDisplay: 'nums=[4, 2, 3, 4]',
      args: [[4, 2, 3, 4]],
      expected: 4,
    },
    {
      id: 'all-equal',
      name: 'All equal equilateral [2, 2, 2, 2]',
      inputDisplay: 'nums=[2, 2, 2, 2]',
      args: [[2, 2, 2, 2]],
      expected: 4,
    },
    {
      id: 'with-zero',
      name: 'Contains zero side [0, 2, 3, 4]',
      inputDisplay: 'nums=[0, 2, 3, 4]',
      args: [[0, 2, 3, 4]],
      expected: 1,
    },
    {
      id: 'all-zeros',
      name: 'All zeroes [0, 0, 0]',
      inputDisplay: 'nums=[0, 0, 0]',
      args: [[0, 0, 0]],
      expected: 0,
    },
    {
      id: 'collinear-none',
      name: 'No valid triangles [1, 2, 3, 10]',
      inputDisplay: 'nums=[1, 2, 3, 10]',
      args: [[1, 2, 3, 10]],
      expected: 0,
    },
    {
      id: 'short-2',
      name: 'Fewer than 3 sides [3, 5]',
      inputDisplay: 'nums=[3, 5]',
      args: [[3, 5]],
      expected: 0,
    },
  ],
  traceGeneratorId: 'valid-triangle-number',
  defaultInput: '{"nums":[2,2,3,4]}',
  inputLabel: 'Side lengths',
  inputPlaceholder: '{"nums":[2,2,3,4]}',
  complexity: {
    bruteForce: 'O(N³) time · O(1) space',
    optimal: 'O(N²) time · O(1) aux space',
  },
};

export default validTriangleNumberSpec;
