import type { CodingSpec } from '@/content/specs/types';
import { toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  prices: number[];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: "Mixed week", input: {"prices": [50, 62, 58, 71, 55, 40, 45]} },
    { label: "Only rising", input: {"prices": [10, 20, 30, 40]} },
    { label: "Equal prices", input: {"prices": [7, 7, 5, 5]} },
  ],
  validate: ({ prices }) =>
    !Array.isArray(prices) || prices.length < 1 || prices.length > 10 || prices.some((p) => !Number.isInteger(p) || p < 0 || p > 999)
      ? 'Use 1 to 10 whole prices from 0 to 999.'
      : null,
  frames: ({ prices }) => {
    const frames: Frame[] = [];
    const answer: number[] = prices.map(() => -1);
    const stack: number[] = [];

    const show = (title: string, note: string, code: Frame['code'], at: number, solved: number | null = null, done = false) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          { kind: 'array', as: 'bars', label: 'prices', values: prices, tones: done ? {} : toneMap(stack, 'alt', solved === null ? [] : [solved], 'done', at >= 0 ? [at] : [], 'active') },
          { kind: 'stack', label: 'days still waiting (day: price)', items: stack.map((d) => ({ value: `${d}: ${prices[d]}`, id: `d${d}`, tone: 'alt' })) },
          { kind: 'array', label: 'answer', values: [...answer], tones: toneMap(solved === null ? [] : [solved], 'done') },
        ],
        ...(done ? { result: [...answer] } : {}),
      });
    };

    show('Every answer starts at -1', 'A day keeps -1 unless a lower price shows up later.', { ts: 'const answer: number[] = prices.map(() => -1);', py: 'answer = [-1] * len(prices)' }, -1);
    prices.forEach((price, i) => {
      while (stack.length && price < prices[stack[stack.length - 1]]) {
        const day = stack.pop()!;
        answer[day] = price;
        show(`${price} is lower than ${prices[day]}: day ${day} is solved`, 'This is the first lower price since that day, or it would have left earlier. Pop it and check the next one.', { ts: 'answer[stack.pop()!] = price;', py: 'answer[stack.pop()] = price' }, i, day);
      }
      stack.push(i);
      show(`Day ${i} (${price}) starts waiting`, 'Nothing left on the stack is higher than it, so prices still rise or stay level from bottom to top.', { ts: 'stack.push(i);', py: 'stack.append(i)' }, i);
    });
    show('Days left on the stack keep -1', 'No later price was lower than theirs. Each day was pushed once and popped at most once.', { ts: 'return answer;', py: 'return answer' }, -1, null, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/stack/monotonic-stack',
  title: 'Monotonic Stack: Next Lower Price',
  entryFnName: 'nextLower',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def next_lower(prices: list[int]) -> list[int]:
    """For each day, the first later price that is lower, or -1."""
    answer = [-1] * len(prices)
    stack = []  # days still waiting

    for i, price in enumerate(prices):
        while stack and price < prices[stack[-1]]:
            answer[stack.pop()] = price
        stack.append(i)

    return answer
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function nextLower(prices: number[]): number[] {
  const answer: number[] = prices.map(() => -1);
  const stack: number[] = []; // days still waiting

  for (let i = 0; i < prices.length; i++) {
    const price = prices[i];
    while (stack.length > 0 && price < prices[stack[stack.length - 1]]) {
      answer[stack.pop()!] = price;
    }
    stack.push(i);
  }

  return answer;
}
`,
      },
    ],
  },
  testCases: [
    { id: "mix", name: "Mixed week", inputDisplay: "[50,62,58,71,55,40,45]", args: [[50, 62, 58, 71, 55, 40, 45]], expected: [40, 58, 55, 55, 40, -1, -1] },
    { id: "rise", name: "Only rising", inputDisplay: "[10,20,30,40]", args: [[10, 20, 30, 40]], expected: [-1, -1, -1, -1] },
    { id: "eq", name: "Equal prices", inputDisplay: "[7,7,5,5]", args: [[7, 7, 5, 5]], expected: [5, 5, -1, -1] },
    { id: "one", name: "One day", inputDisplay: "[9]", args: [[9]], expected: [-1] },
    { id: "fall", name: "Only falling", inputDisplay: "[9,6,3]", args: [[9, 6, 3]], expected: [6, 3, -1] },
    { id: "none", name: "No days", inputDisplay: "[]", args: [[]], expected: [] },
  ],
  complexity: { bruteForce: 'O(n²) time, O(1) extra space', optimal: 'O(n) time, O(n) space' },
  trace,
};

export default spec;
