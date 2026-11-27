import type { CodingSpec } from '@/content/specs/types';

export const sortColorsSpec: CodingSpec = {
  id: 'code/two-pointers/sort-colors',
  title: 'Sort Colors',
  entryFnName: 'sortColors',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def sort_colors(nums: list[int]) -> None:
    """
    Sort 0s, 1s, and 2s in-place in a single pass using Dutch National Flag.
    """
    low, mid, high = 0, 0, len(nums) - 1

    while mid <= high:
        if nums[mid] == 0:
            nums[low], nums[mid] = nums[mid], nums[low]
            low += 1
            mid += 1
        elif nums[mid] == 1:
            mid += 1
        else:
            nums[mid], nums[high] = nums[high], nums[mid]
            high -= 1
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function sortColors(nums: number[]): void {
  let low = 0;
  let mid = 0;
  let high = nums.length - 1;

  while (mid <= high) {
    if (nums[mid] === 0) {
      [nums[low], nums[mid]] = [nums[mid], nums[low]];
      low++;
      mid++;
    } else if (nums[mid] === 1) {
      mid++;
    } else {
      [nums[mid], nums[high]] = [nums[high], nums[mid]];
      high--;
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
      name: 'Classic 6-element Dutch Flag',
      inputDisplay: 'nums=[2, 0, 2, 1, 1, 0]',
      args: [[2, 0, 2, 1, 1, 0]],
      expected: [0, 0, 1, 1, 2, 2],
      inPlaceArgIndex: 0,
    },
    {
      id: 'mid-equals-high-trap',
      name: 'Classic 3-element [2, 0, 1]',
      inputDisplay: 'nums=[2, 0, 1]',
      args: [[2, 0, 1]],
      expected: [0, 1, 2],
      inPlaceArgIndex: 0,
    },
    {
      id: 'rotate-trap',
      name: 'Off-by-one guard [1, 2, 0]',
      inputDisplay: 'nums=[1, 2, 0]',
      args: [[1, 2, 0]],
      expected: [0, 1, 2],
      inPlaceArgIndex: 0,
    },
    {
      id: 'already-sorted',
      name: 'Already sorted',
      inputDisplay: 'nums=[0, 0, 1, 1, 2, 2]',
      args: [[0, 0, 1, 1, 2, 2]],
      expected: [0, 0, 1, 1, 2, 2],
      inPlaceArgIndex: 0,
    },
    {
      id: 'reverse-sorted',
      name: 'Reverse sorted',
      inputDisplay: 'nums=[2, 2, 1, 1, 0, 0]',
      args: [[2, 2, 1, 1, 0, 0]],
      expected: [0, 0, 1, 1, 2, 2],
      inPlaceArgIndex: 0,
    },
    {
      id: 'all-twos',
      name: 'Uniform color [2, 2, 2]',
      inputDisplay: 'nums=[2, 2, 2]',
      args: [[2, 2, 2]],
      expected: [2, 2, 2],
      inPlaceArgIndex: 0,
    },
    {
      id: 'single',
      name: 'Single element [1]',
      inputDisplay: 'nums=[1]',
      args: [[1]],
      expected: [1],
      inPlaceArgIndex: 0,
    },
  ],
  traceGeneratorId: 'sort-colors',
  defaultInput: '{"nums":[2,0,2,1,1,0]}',
  inputLabel: 'Colors (0, 1, 2)',
  inputPlaceholder: '{"nums":[2,0,2,1,1,0]}',
  complexity: {
    bruteForce: 'O(N log N) time · O(1) space',
    optimal: 'O(N) 1-pass · O(1) space',
  },
};

export default sortColorsSpec;
