import type { CodingSpec } from '@/content/specs/types';

export const containerWithMostWaterSpec: CodingSpec = {
  id: 'code/two-pointers/container-with-most-water',
  title: 'Container With Most Water',
  entryFnName: 'maxArea',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def max_area(height: list[int]) -> int:
    """
    Return the maximum water area formed by two vertical lines in \`height\`.
    """
    left, right = 0, len(height) - 1
    best = 0

    while left < right:
        width = right - left
        if height[left] <= height[right]:
            best = max(best, height[left] * width)
            left += 1
        else:
            best = max(best, height[right] * width)
            right -= 1

    return best
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function maxArea(height: number[]): number {
  let left = 0;
  let right = height.length - 1;
  let best = 0;

  while (left < right) {
    const width = right - left;
    if (height[left] <= height[right]) {
      best = Math.max(best, height[left] * width);
      left++;
    } else {
      best = Math.max(best, height[right] * width);
      right--;
    }
  }

  return best;
}
`,
      },
    ],
  },
  testCases: [
    {
      id: 'classic',
      name: 'Classic 9-wall container',
      inputDisplay: 'height=[1, 8, 6, 2, 5, 4, 8, 3, 7]',
      args: [[1, 8, 6, 2, 5, 4, 8, 3, 7]],
      expected: 49,
    },
    {
      id: 'two-unit-bars',
      name: 'Minimum length [1, 1]',
      inputDisplay: 'height=[1, 1]',
      args: [[1, 1]],
      expected: 1,
    },
    {
      id: 'equal-outer-walls',
      name: 'Equal outer walls [4, 3, 2, 1, 4]',
      inputDisplay: 'height=[4, 3, 2, 1, 4]',
      args: [[4, 3, 2, 1, 4]],
      expected: 16,
    },
    {
      id: 'peak-middle',
      name: 'Tall middle bar ignored [1, 2, 1]',
      inputDisplay: 'height=[1, 2, 1]',
      args: [[1, 2, 1]],
      expected: 2,
    },
    {
      id: 'zero-boundaries',
      name: 'Zero outer walls [0, 5, 0, 5, 0]',
      inputDisplay: 'height=[0, 5, 0, 5, 0]',
      args: [[0, 5, 0, 5, 0]],
      expected: 10,
    },
    {
      id: 'monotonic-ascending',
      name: 'Monotonic ascending [1, 2, 3, 4, 5]',
      inputDisplay: 'height=[1, 2, 3, 4, 5]',
      args: [[1, 2, 3, 4, 5]],
      expected: 6,
    },
    {
      id: 'one-zero-bar',
      name: 'Zero capacity pair [5, 0]',
      inputDisplay: 'height=[5, 0]',
      args: [[5, 0]],
      expected: 0,
    },
  ],
  traceGeneratorId: 'container-with-most-water',
  defaultInput: '{"height":[1,8,6,2,5,4,8,3,7]}',
  inputLabel: 'Wall heights',
  inputPlaceholder: '{"height":[1,8,6,2,5,4,8,3,7]}',
  complexity: {
    bruteForce: 'O(N²) time · O(1) space',
    optimal: 'O(N) time · O(1) space',
  },
};

export default containerWithMostWaterSpec;
