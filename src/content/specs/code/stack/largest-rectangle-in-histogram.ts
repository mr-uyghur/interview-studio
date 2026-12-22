import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  heights: number[];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: "Six bars", input: {"heights": [2, 5, 6, 5, 1, 4]} },
    { label: "Staircase", input: {"heights": [1, 2, 3, 4, 5]} },
    { label: "Equal heights", input: {"heights": [3, 3, 3]} },
  ],
  validate: ({ heights }) =>
    !Array.isArray(heights) || heights.length < 1 || heights.length > 10 || heights.some((h) => !Number.isInteger(h) || h < 0 || h > 99)
      ? 'Use 1 to 10 bars, each 0 to 99.'
      : null,
  frames: ({ heights }) => {
    const frames: Frame[] = [];
    const n = heights.length;
    const stack: number[] = [];
    let best = 0;
    let bestSpan: [number, number] = [0, -1];

    const show = (title: string, note: string, code: Frame['code'], at: number, span: [number, number] | null, label = '', done = false) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            as: 'bars',
            label: 'heights',
            values: heights,
            tones: done
              ? toneMap(range(bestSpan[0], bestSpan[1]), 'done')
              : toneMap(stack.filter((s) => s < n), 'alt', span ? range(span[0], span[1]) : [], 'compare', at >= 0 && at < n ? [at] : [], 'active'),
            windows: span ? [{ from: span[0], to: span[1], label }] : [],
          },
          { kind: 'stack', label: 'open bars (index: height)', items: stack.filter((s) => s < n).map((s) => ({ value: `${s}: ${heights[s]}`, id: `b${s}`, tone: 'alt' })) },
        ],
        vars: { best },
        ...(done ? { result: best } : {}),
      });
    };

    show('No rectangle measured yet', 'The stack keeps bars that can still grow to the right. Their heights rise from bottom to top.', { ts: 'const stack: number[] = []; // indexes with rising heights', py: 'stack = []  # indexes with rising heights' }, -1, null);
    for (let i = 0; i <= n; i++) {
      const height = i < n ? heights[i] : 0;
      while (stack.length && heights[stack[stack.length - 1]] >= height) {
        const top = stack.pop()!;
        const left = stack.length ? stack[stack.length - 1] : -1;
        const width = i - left - 1;
        const area = heights[top] * width;
        const record = area > best;
        if (record) {
          best = area;
          bestSpan = [left + 1, i - 1];
        }
        show(
          `Close height ${heights[top]}: ${heights[top]} × ${width} = ${area}${record ? ', new best' : ''}`,
          `${i < n ? `Bar ${i} is not taller, so this one stops here.` : 'The end of the array stops it.'} On the left it reaches back to just after ${left < 0 ? 'the start' : `index ${left}`}.`,
          { ts: 'best = Math.max(best, heights[top] * (i - left - 1));', py: 'best = max(best, heights[top] * (i - left - 1))' },
          i, [left + 1, i - 1], `${heights[top]} × ${width}`
        );
      }
      stack.push(i);
      if (i < n) show(`Open bar ${i}, height ${height}`, 'Everything left below it is shorter, so we already know its left edge. Its right edge is still unknown.', { ts: 'stack.push(i);', py: 'stack.append(i)' }, i, null);
    }
    show(`Largest area: ${best}`, 'Every bar was closed once, with the widest rectangle of its own height or covered by an equal bar that was.', { ts: 'return best;', py: 'return best' }, -1, best ? bestSpan : null, `area ${best}`, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/stack/largest-rectangle-in-histogram',
  title: 'Largest Rectangle in Histogram',
  entryFnName: 'largestRectangleArea',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def largest_rectangle_area(heights: list[int]) -> int:
    """Area of the biggest rectangle that fits under the bars."""
    stack = []  # indexes with rising heights
    best = 0

    for i in range(len(heights) + 1):
        height = heights[i] if i < len(heights) else 0
        while stack and heights[stack[-1]] >= height:
            top = stack.pop()
            left = stack[-1] if stack else -1
            best = max(best, heights[top] * (i - left - 1))
        stack.append(i)

    return best
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function largestRectangleArea(heights: number[]): number {
  const stack: number[] = []; // indexes with rising heights
  let best = 0;

  for (let i = 0; i <= heights.length; i++) {
    const height = i < heights.length ? heights[i] : 0;
    while (stack.length > 0 && heights[stack[stack.length - 1]] >= height) {
      const top = stack.pop()!;
      const left = stack.length > 0 ? stack[stack.length - 1] : -1;
      best = Math.max(best, heights[top] * (i - left - 1));
    }
    stack.push(i);
  }

  return best;
}
`,
      },
    ],
  },
  testCases: [
    { id: "six", name: "Six bars", inputDisplay: "[2,5,6,5,1,4]", args: [[2, 5, 6, 5, 1, 4]], expected: 15 },
    { id: "stair", name: "Staircase", inputDisplay: "[1,2,3,4,5]", args: [[1, 2, 3, 4, 5]], expected: 9 },
    { id: "eq", name: "Equal heights", inputDisplay: "[3,3,3]", args: [[3, 3, 3]], expected: 9 },
    { id: "one", name: "One bar", inputDisplay: "[7]", args: [[7]], expected: 7 },
    { id: "zero", name: "Zero splits it", inputDisplay: "[4,0,4]", args: [[4, 0, 4]], expected: 4 },
    { id: "down", name: "Falling", inputDisplay: "[6,4,2]", args: [[6, 4, 2]], expected: 8 },
    { id: "none", name: "No bars", inputDisplay: "[]", args: [[]], expected: 0 },
  ],
  complexity: { bruteForce: 'O(n²) time, O(1) space', optimal: 'O(n) time, O(n) space' },
  trace,
};

export default spec;
