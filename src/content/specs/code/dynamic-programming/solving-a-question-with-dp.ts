import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  weights: number[];
  values: number[];
  capacity: number;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Camera, stove, filter', input: { weights: [3, 2, 2], values: [5, 3, 3], capacity: 4 } },
    { label: 'Everything fits', input: { weights: [1, 2], values: [2, 3], capacity: 4 } },
    { label: 'Nothing fits', input: { weights: [5, 6], values: [9, 9], capacity: 3 } },
  ],
  validate: ({ weights, values, capacity }) =>
    !Array.isArray(weights) || !Array.isArray(values) || weights.length !== values.length || weights.length < 1 || weights.length > 4
      ? 'Give 1 to 4 items, with one weight and one value each.'
      : weights.some((w) => !Number.isInteger(w) || w < 1 || w > 20) || values.some((v) => !Number.isInteger(v) || v < 0 || v > 99)
        ? 'Weights must be 1 to 20 and values 0 to 99, whole numbers.'
        : !Number.isInteger(capacity) || capacity < 0 || capacity > 8
          ? 'Use a capacity from 0 to 8.'
          : null,
  frames: ({ weights, values, capacity }) => {
    const frames: Frame[] = [];
    const n = weights.length;
    const dp: number[][] = range(0, n).map(() => new Array<number>(capacity + 1).fill(0));
    const filled = new Set<string>(range(0, capacity).map((w) => `0,${w}`));
    range(1, n).forEach((i) => filled.add(`${i},0`));

    const push = (title: string, note: string, code: Frame['code'], at: [number, number] | null, from: [number, number][] = [], win = -1) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'grid',
            label: 'Best value: items allowed (rows) by room in the bag (columns)',
            rowLabels: ['none', ...weights.map((w, i) => `#${i + 1}: ${w}kg/${values[i]}`)],
            colLabels: range(0, capacity).map((w) => `${w}kg`),
            cells: dp.map((row, r) => row.map((v, w) => (filled.has(`${r},${w}`) ? v : null))),
            tones: {
              ...toneMap([...filled], 'done'),
              ...toneMap(from.map((c) => c.join(',')), 'compare'),
              ...(at ? { [at.join(',')]: 'active' as const } : {}),
            },
            arrows: at ? from.map((c, i) => ({ from: c, to: at, tone: i === win ? ('done' as const) : ('compare' as const) })) : [],
          },
        ],
      });
    };

    push('Base cases: no items or no room', 'With nothing to choose from, or a bag that holds 0 kg, the best value is 0.', { ts: 'const best = Array.from({ length: n + 1 }, () => new Array<number>(capacity + 1).fill(0));', py: 'best = [[0] * (capacity + 1) for _ in range(n + 1)]' }, null);
    for (let i = 1; i <= n; i++) {
      const weight = weights[i - 1];
      const value = values[i - 1];
      for (let w = 1; w <= capacity; w++) {
        const skip = dp[i - 1][w];
        const from: [number, number][] = [[i - 1, w]];
        dp[i][w] = skip;
        let take = -1;
        if (weight <= w) {
          from.push([i - 1, w - weight]);
          take = dp[i - 1][w - weight] + value;
          dp[i][w] = Math.max(skip, take);
        }
        filled.add(`${i},${w}`);
        const took = take > skip;
        push(
          take < 0 ? `Item ${i} is too heavy for ${w}kg` : took ? `Take item ${i}: ${take} beats ${skip}` : `Skip item ${i}: keep ${skip}`,
          take < 0
            ? `It weighs ${weight}kg. Copy the answer from the row above.`
            : `Skip it: ${skip}. Take it: ${value} plus the best for the ${w - weight}kg left, which is ${take}. Both read the row above, so the item is used at most once.`,
          take < 0
            ? { ts: 'best[i][w] = best[i - 1][w];', py: 'best[i][w] = best[i - 1][w]' }
            : { ts: 'best[i][w] = Math.max(best[i][w], best[i - 1][w - weight] + value);', py: 'best[i][w] = max(best[i][w], best[i - 1][w - weight] + value)' },
          [i, w],
          from,
          took ? 1 : 0
        );
      }
    }
    push(`Answer: ${dp[n][capacity]}`, 'The bottom-right cell allows every item and the full capacity.', { ts: 'return best[n][capacity];', py: 'return best[n][capacity]' }, null);
    frames[frames.length - 1].result = dp[n][capacity];
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/dynamic-programming/solving-a-question-with-dp',
  title: 'Pack the Bag',
  entryFnName: 'bestValue',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def best_value(weights: list[int], values: list[int], capacity: int) -> int:
    """Highest total value that fits. Each item can be taken once."""
    n = len(weights)
    best = [[0] * (capacity + 1) for _ in range(n + 1)]

    for i in range(1, n + 1):
        weight, value = weights[i - 1], values[i - 1]
        for w in range(1, capacity + 1):
            best[i][w] = best[i - 1][w]
            if weight <= w:
                best[i][w] = max(best[i][w], best[i - 1][w - weight] + value)

    return best[n][capacity]
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function bestValue(weights: number[], values: number[], capacity: number): number {
  const n = weights.length;
  const best = Array.from({ length: n + 1 }, () => new Array<number>(capacity + 1).fill(0));

  for (let i = 1; i <= n; i++) {
    const weight = weights[i - 1];
    const value = values[i - 1];
    for (let w = 1; w <= capacity; w++) {
      best[i][w] = best[i - 1][w];
      if (weight <= w) {
        best[i][w] = Math.max(best[i][w], best[i - 1][w - weight] + value);
      }
    }
  }

  return best[n][capacity];
}
`,
      },
    ],
  },
  testCases: [
    { id: 'trap', name: 'Greedy would fail', inputDisplay: 'w=[3,2,2] v=[5,3,3] cap=4', args: [[3, 2, 2], [5, 3, 3], 4], expected: 6 },
    { id: 'zero', name: 'No room', inputDisplay: 'w=[1] v=[10] cap=0', args: [[1], [10], 0], expected: 0 },
    { id: 'heavy', name: 'Nothing fits', inputDisplay: 'w=[5,6] v=[9,9] cap=3', args: [[5, 6], [9, 9], 3], expected: 0 },
    { id: 'once', name: 'No reuse', inputDisplay: 'w=[2] v=[7] cap=6', args: [[2], [7], 6], expected: 7 },
    { id: 'all', name: 'Everything fits', inputDisplay: 'w=[1,2] v=[2,3] cap=4', args: [[1, 2], [2, 3], 4], expected: 5 },
    { id: 'mix', name: 'Four items', inputDisplay: 'w=[6,5,5,1] v=[9,7,7,1] cap=10', args: [[6, 5, 5, 1], [9, 7, 7, 1], 10], expected: 14 },
  ],
  complexity: { bruteForce: 'O(2ⁿ) time, O(n) space', optimal: 'O(n × capacity) time, O(n × capacity) space (O(capacity) with one row)' },
  trace,
};

export default spec;
