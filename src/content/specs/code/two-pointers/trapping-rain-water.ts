import type { CodingSpec } from '@/content/specs/types';

export const trappingRainWaterSpec: CodingSpec = {
  id: 'code/two-pointers/trapping-rain-water',
  title: 'Trapping Rain Water',
  entryFnName: 'trap',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def trap(height: list[int]) -> int:
    """
    Compute total trapped rainwater in O(N) time and O(1) extra space.
    """
    if len(height) < 3:
        return 0

    left, right = 0, len(height) - 1
    left_max, right_max = height[left], height[right]
    water = 0

    while left < right:
        if left_max <= right_max:
            left += 1
            left_max = max(left_max, height[left])
            water += left_max - height[left]
        else:
            right -= 1
            right_max = max(right_max, height[right])
            water += right_max - height[right]

    return water
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function trap(height: number[]): number {
  if (height.length < 3) return 0;

  let left = 0;
  let right = height.length - 1;
  let leftMax = height[left];
  let rightMax = height[right];
  let water = 0;

  while (left < right) {
    if (leftMax <= rightMax) {
      left++;
      leftMax = Math.max(leftMax, height[left]);
      water += leftMax - height[left];
    } else {
      right--;
      rightMax = Math.max(rightMax, height[right]);
      water += rightMax - height[right];
    }
  }

  return water;
}
`,
      },
    ],
  },
  testCases: [
    {
      id: 'classic-12',
      name: 'Classic 12-bar landscape',
      inputDisplay: 'height=[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]',
      args: [[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]],
      expected: 6,
    },
    {
      id: 'deep-valley',
      name: 'Deep asymmetric valley',
      inputDisplay: 'height=[4, 2, 0, 3, 2, 5]',
      args: [[4, 2, 0, 3, 2, 5]],
      expected: 9,
    },
    {
      id: 'double-basin',
      name: 'Double basin',
      inputDisplay: 'height=[3, 0, 2, 0, 4]',
      args: [[3, 0, 2, 0, 4]],
      expected: 7,
    },
    {
      id: 'ascending-slope',
      name: 'Strictly ascending slope',
      inputDisplay: 'height=[1, 2, 3, 4, 5]',
      args: [[1, 2, 3, 4, 5]],
      expected: 0,
    },
    {
      id: 'descending-slope',
      name: 'Strictly descending slope',
      inputDisplay: 'height=[5, 4, 3, 2, 1]',
      args: [[5, 4, 3, 2, 1]],
      expected: 0,
    },
    {
      id: 'short-2',
      name: 'Length 2 (no basin)',
      inputDisplay: 'height=[4, 1]',
      args: [[4, 1]],
      expected: 0,
    },
    {
      id: 'empty',
      name: 'Empty array',
      inputDisplay: 'height=[]',
      args: [[]],
      expected: 0,
    },
  ],
  traceGeneratorId: 'trapping-rain-water',
  defaultInput: '{"height":[0,1,0,2,1,0,1,3,2,1,2,1]}',
  inputLabel: 'Elevation heights',
  inputPlaceholder: '{"height":[0,1,0,2,1,0,1,3,2,1,2,1]}',
  complexity: {
    bruteForce: 'O(N²) time · O(1) space',
    optimal: 'O(N) time · O(1) space',
  },
};

export default trappingRainWaterSpec;
