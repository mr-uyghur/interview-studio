import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  n: number;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Up to 9', input: { n: 9 } },
    { label: 'Up to 12', input: { n: 12 } },
    { label: 'Just zero', input: { n: 0 } },
  ],
  validate: ({ n }) => (!Number.isInteger(n) || n < 0 || n > 12 ? 'Use a whole number from 0 to 12.' : null),
  frames: ({ n }) => {
    const frames: Frame[] = [];
    const ones: number[] = [0];
    const all = range(0, n);

    const push = (title: string, note: string, code: Frame['code'], i: number | null) => {
      const half = i === null ? null : i >> 1;
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'grid',
            label: 'Ones in each number',
            rowLabels: ['binary', 'ones', 'now'],
            colLabels: all.map(String),
            cells: [all.map((k) => k.toString(2)), all.map((k) => ones[k] ?? null), all.map((k) => (k === i ? ones[k] : ''))],
            tones: {
              ...toneMap(range(0, ones.length - 1).map((k) => `1,${k}`), 'done'),
              ...(i === null ? {} : { [`0,${i}`]: 'active' as const, [`2,${i}`]: 'active' as const, [`0,${half}`]: 'compare' as const, [`1,${half}`]: 'compare' as const }),
            },
            arrows: i === null ? [] : [{ from: [1, half!] as [number, number], to: [2, i] as [number, number], tone: 'compare' as const }],
          },
        ],
      });
    };

    push('Write the numbers in binary', 'Drop the last bit of any number and you get a smaller number, i >> 1, which we will already have counted.', { ts: 'const ones = new Array<number>(n + 1).fill(0);', py: 'ones = [0] * (n + 1)' }, null);
    push('0 has no ones', 'The starting value of the table is the base case.', { ts: 'const ones = new Array<number>(n + 1).fill(0);', py: 'ones = [0] * (n + 1)' }, null);
    for (let i = 1; i <= n; i++) {
      const half = i >> 1;
      const bit = i & 1;
      ones[i] = ones[half] + bit;
      push(
        `${i} is ${half} followed by a ${bit}: ${ones[i]} one${ones[i] === 1 ? '' : 's'}`,
        `${i.toString(2)} without its last bit is ${half.toString(2)}, which has ${ones[half]}. The dropped bit adds ${bit}.`,
        { ts: 'ones[i] = ones[i >> 1] + (i & 1);', py: 'ones[i] = ones[i >> 1] + (i & 1)' },
        i
      );
    }
    push('Return the whole table', 'One lookup and one addition per number, so the work grows linearly with n.', { ts: 'return ones;', py: 'return ones' }, null);
    frames[frames.length - 1].result = [...ones];
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/dynamic-programming/counting-bits',
  title: 'Counting Bits',
  entryFnName: 'countBits',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def count_bits(n: int) -> list[int]:
    """Number of 1 bits in every integer from 0 to n."""
    ones = [0] * (n + 1)

    for i in range(1, n + 1):
        ones[i] = ones[i >> 1] + (i & 1)

    return ones
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function countBits(n: number): number[] {
  const ones = new Array<number>(n + 1).fill(0);

  for (let i = 1; i <= n; i++) {
    ones[i] = ones[i >> 1] + (i & 1);
  }

  return ones;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'zero', name: 'Just zero', inputDisplay: '0', args: [0], expected: [0] },
    { id: 'one', name: 'One', inputDisplay: '1', args: [1], expected: [0, 1] },
    { id: 'five', name: 'Up to five', inputDisplay: '5', args: [5], expected: [0, 1, 1, 2, 1, 2] },
    { id: 'power', name: 'Ends on a power of two', inputDisplay: '8', args: [8], expected: [0, 1, 1, 2, 1, 2, 2, 3, 1] },
    { id: 'all-ones', name: 'Ends on all ones', inputDisplay: '7', args: [7], expected: [0, 1, 1, 2, 1, 2, 2, 3] },
  ],
  complexity: { bruteForce: 'O(n log n) time, O(1) extra space', optimal: 'O(n) time, O(1) extra space' },
  trace,
};

export default spec;
