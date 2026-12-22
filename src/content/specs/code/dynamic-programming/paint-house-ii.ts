import type { CodingSpec } from '@/content/specs/types';
import { toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  costs: number[][];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Four colours', input: { costs: [[5, 2, 8, 6], [7, 3, 4, 9], [6, 8, 2, 5]] } },
    { label: 'Two colours must alternate', input: { costs: [[1, 5], [1, 5], [1, 5]] } },
    { label: 'One house', input: { costs: [[9, 4, 6]] } },
  ],
  validate: ({ costs }) =>
    !Array.isArray(costs) || costs.length < 1 || costs.length > 5
      ? 'Use 1 to 5 houses.'
      : costs.some((row) => !Array.isArray(row) || row.length !== costs[0].length || row.length < 2 || row.length > 5 || row.some((v) => !Number.isInteger(v) || v < 0 || v > 99))
        ? 'Every house needs the same 2 to 5 prices, each from 0 to 99.'
        : null,
  frames: ({ costs }) => {
    const frames: Frame[] = [];
    const k = costs[0].length;
    const colLabels = costs[0].map((_, c) => String.fromCharCode(65 + c));
    const rowLabels = costs.map((_, i) => `house ${i + 1}`);
    const table: (number | null)[][] = costs.map(() => new Array<number | null>(k).fill(null));
    let best = 0;
    let second = 0;
    let bestColor = -1;

    const push = (title: string, note: string, code: Frame['code'], at: [number, number] | null, from: [number, number] | null, marks: { best?: string; second?: string } = {}) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'grid',
            label: 'Price per house and colour',
            colLabels,
            rowLabels,
            cells: costs.map((line) => [...line]),
            tones: at ? { [at.join(',')]: 'active' as const } : {},
          },
          {
            kind: 'grid',
            label: 'Cheapest total ending in each colour',
            colLabels,
            rowLabels,
            cells: table.map((line) => [...line]),
            tones: {
              ...toneMap(marks.best ? [marks.best] : [], 'done'),
              ...toneMap(marks.second ? [marks.second] : [], 'alt'),
              ...(from ? { [from.join(',')]: 'compare' as const } : {}),
              ...(at ? { [at.join(',')]: 'active' as const } : {}),
            },
            arrows: at && from ? [{ from, to: at, tone: 'compare' as const }] : [],
          },
        ],
        vars: { best: Number.isFinite(best) ? best : '∞', second: Number.isFinite(second) ? second : '∞' },
      });
    };

    push('Nothing painted yet', 'With no previous house, adding 0 is right, and no colour is forbidden.', { ts: 'let bestColor = -1;', py: 'best, second, best_color = 0, 0, -1' }, null, null);
    let secondColor = -1;
    costs.forEach((row, i) => {
      let newBest = Infinity;
      let newSecond = Infinity;
      let newColor = -1;
      let newSecondColor = -1;
      row.forEach((price, color) => {
        const clash = color === bestColor;
        const total = price + (clash ? second : best);
        table[i][color] = total;
        if (total < newBest) {
          newSecond = newBest;
          newSecondColor = newColor;
          newBest = total;
          newColor = color;
        } else if (total < newSecond) {
          newSecond = total;
          newSecondColor = color;
        }
        const source = i === 0 ? null : ([i - 1, clash ? secondColor : bestColor] as [number, number]);
        push(
          i === 0 ? `${colLabels[color]}: ${price}` : `${colLabels[color]}: ${price} + ${clash ? second : best} = ${total}`,
          i === 0
            ? 'The first house costs exactly its paint.'
            : clash
              ? `${colLabels[color]} is the colour of the cheapest previous total, so it must use the runner-up.`
              : `${colLabels[color]} differs from the cheapest previous colour, so it takes that total.`,
          { ts: 'const total = price + (color === bestColor ? second : best);', py: 'total = price + (second if color == best_color else best)' },
          [i, color],
          source
        );
      });
      best = newBest;
      second = newSecond;
      bestColor = newColor;
      secondColor = newSecondColor;
      push(
        `Carry forward ${best} (${colLabels[bestColor]}) and ${second}`,
        'These two numbers and one colour are all the next house needs from this whole row.',
        { ts: '[best, second, bestColor] = [newBest, newSecond, newColor];', py: 'best, second, best_color = new_best, new_second, new_color' },
        null,
        null,
        { best: `${i},${bestColor}`, second: `${i},${secondColor}` }
      );
    });
    push(`Cheapest street: ${best}`, 'The smallest total in the last row.', { ts: 'return best;', py: 'return best' }, null, null, { best: `${costs.length - 1},${bestColor}` });
    frames[frames.length - 1].result = best;
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/dynamic-programming/paint-house-ii',
  title: 'Paint House II',
  entryFnName: 'minCostKColors',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def min_cost_k_colors(costs: list[list[int]]) -> int:
    """Cheapest painting with k colours and no two neighbours alike."""
    best, second, best_color = 0, 0, -1

    for row in costs:
        new_best, new_second, new_color = math.inf, math.inf, -1
        for color, price in enumerate(row):
            total = price + (second if color == best_color else best)
            if total < new_best:
                new_second = new_best
                new_best, new_color = total, color
            elif total < new_second:
                new_second = total
        best, second, best_color = new_best, new_second, new_color

    return best
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function minCostKColors(costs: number[][]): number {
  let best = 0;
  let second = 0;
  let bestColor = -1;

  for (const row of costs) {
    let [newBest, newSecond, newColor] = [Infinity, Infinity, -1];
    for (let color = 0; color < row.length; color++) {
      const price = row[color];
      const total = price + (color === bestColor ? second : best);
      if (total < newBest) {
        newSecond = newBest;
        [newBest, newColor] = [total, color];
      } else if (total < newSecond) {
        newSecond = total;
      }
    }
    [best, second, bestColor] = [newBest, newSecond, newColor];
  }

  return best;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'normal', name: 'Four colours', inputDisplay: '3 × 4', args: [[[5, 2, 8, 6], [7, 3, 4, 9], [6, 8, 2, 5]]], expected: 10 },
    { id: 'empty', name: 'No houses', inputDisplay: '[]', args: [[]], expected: 0 },
    { id: 'single', name: 'One house, one colour', inputDisplay: '[[7]]', args: [[[7]]], expected: 7 },
    { id: 'two', name: 'Two colours', inputDisplay: '3 × [1,5]', args: [[[1, 5], [1, 5], [1, 5]]], expected: 7 },
    { id: 'ties', name: 'All equal', inputDisplay: '2 × [3,3,3]', args: [[[3, 3, 3], [3, 3, 3]]], expected: 6 },
    { id: 'runner-up', name: 'Needs the runner-up', inputDisplay: '2 × [1,10,10]', args: [[[1, 10, 10], [1, 10, 10]]], expected: 11 },
    { id: 'twin-min', name: 'Two equal minimums', inputDisplay: '[[2,2,9],[1,1,9]]', args: [[[2, 2, 9], [1, 1, 9]]], expected: 3 },
  ],
  complexity: { bruteForce: 'O(n × k²) time, O(k) space', optimal: 'O(n × k) time, O(1) space' },
  trace,
};

export default spec;
