import type { CodingSpec } from '@/content/specs/types';

export const threeSumSpec: CodingSpec = {
  id: 'code/two-pointers/3-sum',
  title: '3-Sum',
  entryFnName: 'threeSum',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def three_sum(nums: list[int]) -> list[list[int]]:
    """
    Return all unique triplets [a, b, c] such that a + b + c == 0.
    """
    nums.sort()
    res: list[list[int]] = []
    n = len(nums)

    for i in range(n - 2):
        # Sorted array: if smallest value > 0, sum can never reach 0
        if nums[i] > 0:
            break
        # Skip duplicate anchors
        if i > 0 and nums[i] == nums[i - 1]:
            continue

        left, right = i + 1, n - 1
        while left < right:
            total = nums[i] + nums[left] + nums[right]
            if total == 0:
                res.append([nums[i], nums[left], nums[right]])
                while left < right and nums[left] == nums[left + 1]:
                    left += 1
                while left < right and nums[right] == nums[right - 1]:
                    right -= 1
                left += 1
                right -= 1
            elif total < 0:
                left += 1
            else:
                right -= 1

    return res
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function threeSum(nums: number[]): number[][] {
  nums.sort((a, b) => a - b);
  const res: number[][] = [];
  const n = nums.length;

  for (let i = 0; i < n - 2; i++) {
    if (nums[i] > 0) break;
    if (i > 0 && nums[i] === nums[i - 1]) continue;

    let left = i + 1;
    let right = n - 1;

    while (left < right) {
      const sum = nums[i] + nums[left] + nums[right];
      if (sum === 0) {
        res.push([nums[i], nums[left], nums[right]]);
        while (left < right && nums[left] === nums[left + 1]) left++;
        while (left < right && nums[right] === nums[right - 1]) right--;
        left++;
        right--;
      } else if (sum < 0) {
        left++;
      } else {
        right--;
      }
    }
  }

  return res;
}
`,
      },
    ],
  },
  testCases: [
    {
      id: 'classic',
      name: 'Classic mixed array',
      inputDisplay: 'nums=[-1, 0, 1, 2, -1, -4]',
      args: [[-1, 0, 1, 2, -1, -4]],
      expected: [
        [-1, -1, 2],
        [-1, 0, 1],
      ],
      unorderedArray: true,
    },
    {
      id: 'no-triplet',
      name: 'No valid triplet',
      inputDisplay: 'nums=[0, 1, 1]',
      args: [[0, 1, 1]],
      expected: [],
      unorderedArray: true,
    },
    {
      id: 'all-zeros-3',
      name: 'Exactly three zeros',
      inputDisplay: 'nums=[0, 0, 0]',
      args: [[0, 0, 0]],
      expected: [[0, 0, 0]],
      unorderedArray: true,
    },
    {
      id: 'all-zeros-4',
      name: 'Four zeros (dedup check)',
      inputDisplay: 'nums=[0, 0, 0, 0]',
      args: [[0, 0, 0, 0]],
      expected: [[0, 0, 0]],
      unorderedArray: true,
    },
    {
      id: 'heavy-dups',
      name: 'Inner duplicate L & R skip',
      inputDisplay: 'nums=[-2, 0, 0, 2, 2]',
      args: [[-2, 0, 0, 2, 2]],
      expected: [[-2, 0, 2]],
      unorderedArray: true,
    },
    {
      id: 'short-array',
      name: 'Length < 3 edge case',
      inputDisplay: 'nums=[1, -1]',
      args: [[1, -1]],
      expected: [],
      unorderedArray: true,
    },
    {
      id: 'dense-multi',
      name: 'Dense duplicate clusters',
      inputDisplay: 'nums=[-4, -2, -2, -2, 0, 1, 2, 2, 2, 3, 3, 4, 4, 6, 6]',
      args: [[-4, -2, -2, -2, 0, 1, 2, 2, 2, 3, 3, 4, 4, 6, 6]],
      expected: [
        [-4, -2, 6],
        [-4, 0, 4],
        [-4, 1, 3],
        [-4, 2, 2],
        [-2, -2, 4],
        [-2, 0, 2],
      ],
      unorderedArray: true,
    },
  ],
  traceGeneratorId: '3-sum',
  defaultInput: '{"nums":[-1,0,1,2,-1,-4]}',
  inputLabel: 'Integer array',
  inputPlaceholder: '{"nums":[-1,0,1,2,-1,-4]}',
  complexity: {
    bruteForce: 'O(N³) time · O(N) set space',
    optimal: 'O(N²) time · O(1) aux space',
  },
};

export default threeSumSpec;
