import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  costs: number[][];
}

const NAMES = ['red', 'blue', 'green'];

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Cheapest-first trap', input: { costs: [[4, 6, 9], [2, 9, 8], [7, 3, 5], [5, 8, 2]] } },
    { label: 'Red is always cheap', input: { costs: [[1, 5, 6], [1, 5, 6], [1, 5, 6]] } },
    { label: 'One house', input: { costs: [[8, 3, 7]] } },
  ],
  validate: ({ costs }) =>
    !Array.isArray(costs) || costs.length < 1 || costs.length > 6
      ? 'Use 1 to 6 houses.'
      : costs.some((row) => !Array.isArray(row) || row.length !== 3 || row.some((v) => !Number.isInteger(v) || v < 0 || v > 99))
        ? 'Each house needs three whole-number prices from 0 to 99.'
        : null,
  frames: ({ costs }) => {
    const frames: Frame[] = [];
    const table: (number | null)[][] = costs.map(() => [null, null, null]);
    let total = [0, 0, 0];

    const push = (title: string, note: string, code: Frame['code'], at: [number, number] | null, path: string[] = []) => {
      const from: [number, number][] = at && at[0] > 0 ? [0, 1, 2].filter((k) => k !== at[1]).map((k) => [at[0] - 1, k]) : [];
      const used = from.length
        ? from.reduce((a, b) => (table[b[0]][b[1]]! < table[a[0]][a[1]]! ? b : a))
        : null;
      const filled = table.flatMap((line, r) => line.map((v, c) => (v === null ? '' : `${r},${c}`)).filter(Boolean));
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'grid',
            label: 'Price per house',
            colLabels: NAMES,
            rowLabels: costs.map((_, i) => `house ${i + 1}`),
            cells: costs.map((line) => [...line]),
            tones: { ...(at ? { [at.join(',')]: 'active' as const } : {}), ...toneMap(path, 'done') },
          },
          {
            kind: 'grid',
            label: 'Cheapest total if this house gets this colour',
            colLabels: NAMES,
            rowLabels: costs.map((_, i) => `house ${i + 1}`),
            cells: table.map((line) => [...line]),
            tones: {
              ...toneMap(filled, 'idle'),
              ...toneMap(from.map((x) => x.join(',')), 'compare'),
              ...(used ? { [used.join(',')]: 'alt' as const } : {}),
              ...(at ? { [at.join(',')]: 'active' as const } : {}),
              ...toneMap(path, 'done'),
            },
            arrows: at ? from.map((x) => ({ from: x, to: at, tone: x === used ? ('alt' as const) : ('compare' as const) })) : [],
          },
        ],
      });
    };

    push('No houses painted yet', 'Keep one running total per colour of the most recently painted house.', { ts: 'let total = [0, 0, 0];', py: 'total = [0, 0, 0]' }, null);
    costs.forEach((price, i) => {
      const next = [0, 1, 2].map((c) => price[c] + Math.min(...total.filter((_, k) => k !== c)));
      next.forEach((value, c) => {
        table[i][c] = value;
        const others = [0, 1, 2].filter((k) => k !== c);
        const line = [
          { ts: 'price[0] + Math.min(total[1], total[2]),', py: 'price[0] + min(total[1], total[2]),' },
          { ts: 'price[1] + Math.min(total[0], total[2]),', py: 'price[1] + min(total[0], total[2]),' },
          { ts: 'price[2] + Math.min(total[0], total[1]),', py: 'price[2] + min(total[0], total[1]),' },
        ][c];
        push(
          i === 0
            ? `House 1 in ${NAMES[c]}: ${value}`
            : `House ${i + 1} in ${NAMES[c]}: ${price[c]} + min(${total[others[0]]}, ${total[others[1]]}) = ${value}`,
          i === 0
            ? 'There is no neighbour before it, so the total is just the paint price.'
            : `The house before cannot also be ${NAMES[c]}, so take the cheaper of the other two totals.`,
          line,
          [i, c]
        );
      });
      total = next;
    });

    let col = total.indexOf(Math.min(...total));
    const path: string[] = [];
    const chosen: string[] = [];
    for (let i = costs.length - 1; i >= 0; i--) {
      path.push(`${i},${col}`);
      chosen.unshift(NAMES[col]);
      if (i > 0) {
        const prev = table[i - 1] as number[];
        col = range(0, 2).filter((k) => k !== col).reduce((a, b) => (prev[b] < prev[a] ? b : a));
      }
    }
    const answer = Math.min(...total);
    push(`Cheapest street: ${answer}`, `Walking back along the choices gives ${chosen.join(', ')}. The code only needs the last row.`, { ts: 'return Math.min(...total);', py: 'return min(total)' }, null, path);
    frames[frames.length - 1].result = answer;
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/dynamic-programming/paint-house',
  title: 'Paint House',
  entryFnName: 'minCost',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def min_cost(costs: list[list[int]]) -> int:
    """Cheapest way to paint a street with no two neighbours alike."""
    total = [0, 0, 0]

    for price in costs:
        total = [
            price[0] + min(total[1], total[2]),
            price[1] + min(total[0], total[2]),
            price[2] + min(total[0], total[1]),
        ]

    return min(total)
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function minCost(costs: number[][]): number {
  let total = [0, 0, 0];

  for (const price of costs) {
    total = [
      price[0] + Math.min(total[1], total[2]),
      price[1] + Math.min(total[0], total[2]),
      price[2] + Math.min(total[0], total[1]),
    ];
  }

  return Math.min(...total);
}
`,
      },
    ],
  },
  testCases: [
    { id: 'trap', name: 'Cheapest-first trap', inputDisplay: '4 houses', args: [[[4, 6, 9], [2, 9, 8], [7, 3, 5], [5, 8, 2]]], expected: 13 },
    { id: 'one', name: 'One house', inputDisplay: '[[8,3,7]]', args: [[[8, 3, 7]]], expected: 3 },
    { id: 'same', name: 'Red always cheapest', inputDisplay: '3 × [1,5,6]', args: [[[1, 5, 6], [1, 5, 6], [1, 5, 6]]], expected: 7 },
    { id: 'ties', name: 'All equal', inputDisplay: '2 × [3,3,3]', args: [[[3, 3, 3], [3, 3, 3]]], expected: 6 },
    { id: 'free', name: 'Free paint', inputDisplay: '2 × [0,0,0]', args: [[[0, 0, 0], [0, 0, 0]]], expected: 0 },
    { id: 'forced', name: 'Pay more now', inputDisplay: '[[1,2,9],[1,9,9]]', args: [[[1, 2, 9], [1, 9, 9]]], expected: 3 },
  ],
  complexity: { bruteForce: 'O(3 × 2ⁿ⁻¹ × n) time, O(n) space', optimal: 'O(n) time, O(1) space' },
  trace,
};

export default spec;
