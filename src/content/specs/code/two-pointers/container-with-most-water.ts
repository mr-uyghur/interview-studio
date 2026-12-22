import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  height: number[];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Nine walls', input: { height: [1, 8, 6, 2, 5, 4, 8, 3, 7] } },
    { label: 'Equal outer walls', input: { height: [4, 3, 2, 1, 4] } },
    { label: 'Climbing', input: { height: [1, 2, 3, 4, 5] } },
  ],
  validate: ({ height }) =>
    !Array.isArray(height) || height.length < 2 || height.length > 14
      ? 'Use 2 to 14 walls.'
      : height.some((h) => !Number.isInteger(h) || h < 0 || h > 99)
        ? 'Heights must be whole numbers from 0 to 99.'
        : null,
  frames: ({ height }) => {
    const frames: Frame[] = [];
    let left = 0;
    let right = height.length - 1;
    let best = 0;
    let bestPair: [number, number] = [left, right];

    const show = (title: string, note: string, code: Frame['code'], area: number | null, done = false) => {
      const level = Math.min(height[left], height[right]);
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            as: 'bars',
            label: 'Walls',
            values: height,
            tones: done
              ? toneMap(range(0, height.length - 1), 'mute', bestPair, 'done')
              : toneMap(range(0, left - 1), 'mute', range(right + 1, height.length - 1), 'mute', [left, right], 'active'),
            pointers: done ? [] : [{ name: 'left', index: left }, { name: 'right', index: right, tone: 'compare' }],
            windows: done || area === null ? [] : [{ from: left, to: right, label: `${level} high × ${right - left} wide = ${area}` }],
          },
        ],
        vars: { best, ...(area === null ? {} : { area }) },
        ...(done ? { result: best } : {}),
      });
    };

    show('Start as wide as possible', 'Put a pointer on each outer wall. No other pair is wider, so width can only shrink from here.', { ts: 'let left = 0;', py: 'left, right = 0, len(height) - 1' }, null);
    while (left < right) {
      const width = right - left;
      const leftShorter = height[left] <= height[right];
      const area = Math.min(height[left], height[right]) * width;
      const record = area > best;
      if (record) {
        best = area;
        bestPair = [left, right];
      }
      show(
        record ? `New best: ${area}` : `${area} does not beat ${best}`,
        `The ${leftShorter ? 'left' : 'right'} wall is ${height[left] === height[right] ? 'no taller' : 'shorter'} and caps the water. No narrower container using it can hold more, so drop it.`,
        leftShorter
          ? { ts: 'best = Math.max(best, height[left] * width);', py: 'best = max(best, height[left] * width)' }
          : { ts: 'best = Math.max(best, height[right] * width);', py: 'best = max(best, height[right] * width)' },
        area
      );
      if (leftShorter) left++;
      else right--;
    }
    show('The pointers met', `Every pair was measured or safely ruled out. The most water is ${best}.`, { ts: 'return best;', py: 'return best' }, null, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/two-pointers/container-with-most-water',
  title: 'Container With Most Water',
  entryFnName: 'maxArea',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def max_area(height: list[int]) -> int:
    """Most water held between any two walls."""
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
    { id: 'nine', name: 'Nine walls', inputDisplay: '[1,8,6,2,5,4,8,3,7]', args: [[1, 8, 6, 2, 5, 4, 8, 3, 7]], expected: 49 },
    { id: 'two', name: 'Two walls', inputDisplay: '[1,1]', args: [[1, 1]], expected: 1 },
    { id: 'equal', name: 'Equal outer walls', inputDisplay: '[4,3,2,1,4]', args: [[4, 3, 2, 1, 4]], expected: 16 },
    { id: 'peak', name: 'Tall wall in the middle', inputDisplay: '[1,2,1]', args: [[1, 2, 1]], expected: 2 },
    { id: 'zeros', name: 'Zero-height ends', inputDisplay: '[0,5,0,5,0]', args: [[0, 5, 0, 5, 0]], expected: 10 },
    { id: 'climb', name: 'Climbing', inputDisplay: '[1,2,3,4,5]', args: [[1, 2, 3, 4, 5]], expected: 6 },
    { id: 'empty-side', name: 'One wall is flat', inputDisplay: '[5,0]', args: [[5, 0]], expected: 0 },
  ],
  complexity: { bruteForce: 'O(n²) time, O(1) space', optimal: 'O(n) time, O(1) space' },
  trace,
};

export default spec;
