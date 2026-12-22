import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  coins: number[];
  amount: number;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Greedy fails: 1, 3, 4 make 6', input: { coins: [1, 3, 4], amount: 6 } },
    { label: 'Longer: make 10', input: { coins: [1, 3, 4], amount: 10 } },
    { label: 'Impossible: 2, 5 make 3', input: { coins: [2, 5], amount: 3 } },
  ],
  validate: ({ coins, amount }) =>
    !Array.isArray(coins) || coins.length < 1 || coins.length > 4 || coins.some((c) => !Number.isInteger(c) || c < 1 || c > 20)
      ? 'Use 1 to 4 whole coin values from 1 to 20.'
      : !Number.isInteger(amount) || amount < 0 || amount > 14
        ? 'Use an amount from 0 to 14.'
        : null,
  frames: ({ coins, amount }) => {
    const frames: Frame[] = [];
    const best: (number | string | null)[] = range(0, amount).map(() => null);
    const cols = range(0, amount).map(String);
    const show = (v: number) => (v === Infinity ? '∞' : v);
    const dp: number[] = new Array(amount + 1).fill(Infinity);

    const push = (title: string, note: string, code: Frame['code'], a: number | null, from: number[] = [], pick: number | null = null) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'grid',
            label: 'Fewest coins for each amount',
            rowLabels: ['best', 'now'],
            colLabels: cols,
            cells: [[...best], range(0, amount).map((i) => (i === a ? show(dp[i]) : ''))],
            tones: {
              ...toneMap(range(0, amount).filter((i) => best[i] !== null).map((i) => `0,${i}`), 'done'),
              ...toneMap(from.map((i) => `0,${i}`), 'compare'),
              ...(a === null ? {} : { [`1,${a}`]: 'active' as const }),
            },
            arrows: a === null ? [] : from.map((i) => ({ from: [0, i] as [number, number], to: [1, a] as [number, number], tone: i === pick ? ('done' as const) : ('compare' as const) })),
          },
        ],
      });
    };

    dp[0] = 0;
    best[0] = 0;
    push('Amount 0 needs 0 coins', 'This is the base case. Every other answer is built on top of it.', { ts: 'best[0] = 0;', py: 'best[0] = 0' }, null);
    for (let a = 1; a <= amount; a++) {
      const from: number[] = [];
      let pick: number | null = null;
      for (const coin of coins) {
        if (coin > a) continue;
        from.push(a - coin);
        if (dp[a - coin] + 1 < dp[a]) {
          dp[a] = dp[a - coin] + 1;
          pick = a - coin;
        }
      }
      const tried = from.map((i) => `${a - i} + best[${i}]`).join(', ');
      push(
        dp[a] === Infinity ? `Amount ${a} cannot be made` : `Amount ${a}: ${dp[a]} coin${dp[a] === 1 ? '' : 's'}`,
        from.length === 0
          ? `Every coin is bigger than ${a}, so there is no last coin to try.`
          : dp[a] === Infinity
            ? `Each possible last coin leaves an amount that cannot be made either.`
            : `Try each last coin (${tried}). Coin ${a - pick!} wins: 1 coin plus ${dp[pick!]} for the rest.`,
        { ts: 'best[a] = Math.min(best[a], best[a - coin] + 1);', py: 'best[a] = min(best[a], best[a - coin] + 1)' },
        a,
        from,
        pick
      );
      best[a] = show(dp[a]);
    }
    const result = dp[amount] === Infinity ? -1 : dp[amount];
    push(
      result === -1 ? 'No way to make it: return -1' : `Answer: ${result}`,
      `Each cell was solved once and read many times. ${amount + 1} cells times ${coins.length} coins of work.`,
      { ts: 'return best[amount] === Infinity ? -1 : best[amount];', py: "return -1 if best[amount] == math.inf else best[amount]" },
      null
    );
    frames[frames.length - 1].result = result;
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/dynamic-programming/fundamentals',
  title: 'Fewest Coins',
  entryFnName: 'fewestCoins',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def fewest_coins(coins: list[int], amount: int) -> int:
    """Fewest coins that add up to amount, or -1 if impossible."""
    best = [math.inf] * (amount + 1)
    best[0] = 0

    for a in range(1, amount + 1):
        for coin in coins:
            if coin <= a:
                best[a] = min(best[a], best[a - coin] + 1)

    return -1 if best[amount] == math.inf else best[amount]
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function fewestCoins(coins: number[], amount: number): number {
  const best = new Array<number>(amount + 1).fill(Infinity);
  best[0] = 0;

  for (let a = 1; a <= amount; a++) {
    for (const coin of coins) {
      if (coin <= a) {
        best[a] = Math.min(best[a], best[a - coin] + 1);
      }
    }
  }

  return best[amount] === Infinity ? -1 : best[amount];
}
`,
      },
    ],
  },
  testCases: [
    { id: 'greedy', name: 'Greedy would fail', inputDisplay: '[1,3,4], 6', args: [[1, 3, 4], 6], expected: 2 },
    { id: 'zero', name: 'Amount zero', inputDisplay: '[2], 0', args: [[2], 0], expected: 0 },
    { id: 'none', name: 'Impossible', inputDisplay: '[2,5], 3', args: [[2, 5], 3], expected: -1 },
    { id: 'one', name: 'Single coin, many times', inputDisplay: '[3], 12', args: [[3], 12], expected: 4 },
    { id: 'big', name: 'Larger amount', inputDisplay: '[1,7,10], 14', args: [[1, 7, 10], 14], expected: 2 },
    { id: 'unsorted', name: 'Unsorted coins', inputDisplay: '[5,1,2], 11', args: [[5, 1, 2], 11], expected: 3 },
  ],
  complexity: { bruteForce: 'Exponential time, O(amount) stack', optimal: 'O(amount × coins) time, O(amount) space' },
  trace,
};

export default spec;
