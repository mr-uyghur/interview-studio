import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  height: number[];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Two basins', input: { height: [4, 1, 0, 2, 5, 0, 1, 3] } },
    { label: 'Staircase', input: { height: [5, 4, 3, 2] } },
    { label: 'Twin peaks', input: { height: [2, 8, 1, 1, 8, 2] } },
  ],
  validate: ({ height }) =>
    !Array.isArray(height) || height.length < 1 || height.length > 14 || !height.every((h) => Number.isInteger(h) && h >= 0 && h <= 20)
      ? 'Use 1 to 14 heights from 0 to 20.'
      : null,
  frames: ({ height }) => {
    const frames: Frame[] = [];
    const n = height.length;
    const fill: number[] = height.map(() => 0);
    let left = 0;
    let right = n - 1;
    let leftMax = 0;
    let rightMax = 0;
    let water = 0;

    const show = (title: string, note: string, code: Frame['code'], done = false) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            as: 'bars',
            label: 'Roof profile (blue fill = water counted)',
            values: height,
            fill: [...fill],
            tones: done ? {} : toneMap(range(0, left - 1), 'done', range(right + 1, n - 1), 'done', [left, right], 'active'),
            pointers: done ? [] : [{ name: 'left', index: left }, { name: 'right', index: right, tone: 'compare' }],
          },
        ],
        vars: { leftMax, rightMax, water },
        ...(done ? { result: water } : {}),
      });
    };

    show('Start at both edges', 'No wall has been seen yet. Each side will remember its tallest.', { ts: 'let left = 0;', py: 'left, right = 0, len(height) - 1' });
    while (left < right) {
      if (height[left] <= height[right]) {
        leftMax = Math.max(leftMax, height[left]);
        const here = leftMax - height[left];
        fill[left] = here;
        water += here;
        const at = left;
        left++;
        show(
          here ? `Column ${at} holds ${here}` : `Column ${at} holds nothing`,
          `The right pointer stands at least as high as column ${at}, so the left side sets the water level: ${leftMax}.`,
          { ts: 'water += leftMax - height[left];', py: 'water += left_max - height[left]' }
        );
      } else {
        rightMax = Math.max(rightMax, height[right]);
        const here = rightMax - height[right];
        fill[right] = here;
        water += here;
        const at = right;
        right--;
        show(
          here ? `Column ${at} holds ${here}` : `Column ${at} holds nothing`,
          `The left pointer stands higher than column ${at}, so the right side sets the water level: ${rightMax}.`,
          { ts: 'water += rightMax - height[right];', py: 'water += right_max - height[right]' }
        );
      }
    }
    show(`Total water: ${water}`, 'The pointers met on a tallest column, which can never hold water, so nothing is missing.', { ts: 'return water;', py: 'return water' }, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/two-pointers/trapping-rain-water',
  title: 'Trapping Rain Water',
  entryFnName: 'trap',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def trap(height: list[int]) -> int:
    """Units of water held by columns of width 1."""
    left, right = 0, len(height) - 1
    left_max = right_max = water = 0

    while left < right:
        if height[left] <= height[right]:
            left_max = max(left_max, height[left])
            water += left_max - height[left]
            left += 1
        else:
            right_max = max(right_max, height[right])
            water += right_max - height[right]
            right -= 1

    return water
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function trap(height: number[]): number {
  let left = 0;
  let right = height.length - 1;
  let leftMax = 0;
  let rightMax = 0;
  let water = 0;

  while (left < right) {
    if (height[left] <= height[right]) {
      leftMax = Math.max(leftMax, height[left]);
      water += leftMax - height[left];
      left++;
    } else {
      rightMax = Math.max(rightMax, height[right]);
      water += rightMax - height[right];
      right--;
    }
  }

  return water;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'basins', name: 'Two basins', inputDisplay: '[4,1,0,2,5,0,1,3]', args: [[4, 1, 0, 2, 5, 0, 1, 3]], expected: 14 },
    { id: 'stairs', name: 'Staircase holds nothing', inputDisplay: '[5,4,3,2]', args: [[5, 4, 3, 2]], expected: 0 },
    { id: 'pit', name: 'One pit', inputDisplay: '[2,0,2]', args: [[2, 0, 2]], expected: 2 },
    { id: 'twins', name: 'Equal peaks', inputDisplay: '[2,8,1,1,8,2]', args: [[2, 8, 1, 1, 8, 2]], expected: 14 },
    { id: 'two', name: 'Two columns', inputDisplay: '[3,1]', args: [[3, 1]], expected: 0 },
    { id: 'empty', name: 'Empty array', inputDisplay: '[]', args: [[]], expected: 0 },
  ],
  complexity: { bruteForce: 'O(n²) time, O(1) space', optimal: 'O(n) time, O(1) space' },
  trace,
};

export default spec;
