import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  prices: number[];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'A late bargain', input: { prices: [8, 4, 6, 9, 2, 5, 3, 7] } },
    { label: 'Only falling', input: { prices: [9, 7, 6, 4, 1] } },
    { label: 'Cheapest comes last', input: { prices: [3, 10, 4, 1] } },
  ],
  validate: ({ prices }) =>
    !Array.isArray(prices) || prices.length < 1 || prices.length > 14
      ? 'Use 1 to 14 prices.'
      : prices.some((p) => !Number.isInteger(p) || p < 0 || p > 99)
        ? 'Prices must be whole numbers from 0 to 99.'
        : null,
  frames: ({ prices }) => {
    const frames: Frame[] = [];
    let cheapest = prices[0];
    let cheapestDay = 0;
    let best = 0;
    let trade: [number, number] | null = null;

    const show = (title: string, note: string, code: Frame['code'], day: number, done = false) => {
      const buy = done ? trade?.[0] : cheapestDay;
      const sell = done ? trade?.[1] : day;
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            as: 'bars',
            label: 'Price per day',
            values: prices,
            tones: done
              ? toneMap(range(0, prices.length - 1), 'mute', trade ?? [], 'done')
              : toneMap(range(day + 1, prices.length - 1), 'mute', [cheapestDay], 'done', [day], 'active'),
            pointers: [
              ...(buy === undefined ? [] : [{ name: 'buy', index: buy, tone: 'done' as const }]),
              ...(sell === undefined ? [] : [{ name: done ? 'sell' : 'today', index: sell }]),
            ],
          },
        ],
        vars: { cheapest, best },
        ...(done ? { result: best } : {}),
      });
    };

    show(`Day 0 costs ${cheapest}`, 'It is the only price seen, so it is the cheapest so far. No trade yet, so the best profit is 0.', { ts: 'let cheapest = prices[0];', py: 'cheapest = prices[0]' }, 0);
    for (let day = 1; day < prices.length; day++) {
      const price = prices[day];
      if (price < cheapest) {
        cheapest = price;
        cheapestDay = day;
        show(`${price} is a new low`, 'For every later sell day, buying here beats buying on any earlier day. The old low is never needed again.', { ts: 'cheapest = Math.min(cheapest, price);', py: 'cheapest = min(cheapest, price)' }, day);
        continue;
      }
      const profit = price - cheapest;
      const record = profit > best;
      if (record) {
        best = profit;
        trade = [cheapestDay, day];
      }
      show(
        record ? `Sell at ${price}: new best ${best}` : `Sell at ${price}: only ${profit}`,
        `The best buy for a sale today is the cheapest earlier price, ${cheapest}. ${price} − ${cheapest} = ${profit}${record ? '.' : `, which does not beat ${best}.`}`,
        { ts: 'best = Math.max(best, price - cheapest);', py: 'best = max(best, price - cheapest)' },
        day
      );
    }
    show(
      best > 0 ? `Best profit: ${best}` : 'No profitable trade',
      best > 0 ? 'Every day was tried as the sell day, each with its best possible buy.' : 'Prices never rose above an earlier one, so we do not trade.',
      { ts: 'return best;', py: 'return best' },
      prices.length - 1,
      true
    );
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/greedy/best-time-to-buy-and-sell-stock',
  title: 'Best Time to Buy and Sell Stock',
  entryFnName: 'maxProfit',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def max_profit(prices: list[int]) -> int:
    """Best gain from one buy followed by one later sell, or 0."""
    cheapest = prices[0]
    best = 0

    for price in prices:
        cheapest = min(cheapest, price)
        best = max(best, price - cheapest)

    return best
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function maxProfit(prices: number[]): number {
  let cheapest = prices[0];
  let best = 0;

  for (const price of prices) {
    cheapest = Math.min(cheapest, price);
    best = Math.max(best, price - cheapest);
  }

  return best;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'late', name: 'A late bargain', inputDisplay: '[8,4,6,9,2,5,3,7]', args: [[8, 4, 6, 9, 2, 5, 3, 7]], expected: 5 },
    { id: 'one', name: 'A single day', inputDisplay: '[5]', args: [[5]], expected: 0 },
    { id: 'falling', name: 'Only falling', inputDisplay: '[9,7,6,4,1]', args: [[9, 7, 6, 4, 1]], expected: 0 },
    { id: 'low-last', name: 'Cheapest comes last', inputDisplay: '[3,10,4,1]', args: [[3, 10, 4, 1]], expected: 7 },
    { id: 'flat', name: 'Flat prices', inputDisplay: '[4,4,4]', args: [[4, 4, 4]], expected: 0 },
    { id: 'rising', name: 'Only rising', inputDisplay: '[1,2,3,4,5]', args: [[1, 2, 3, 4, 5]], expected: 4 },
  ],
  complexity: { bruteForce: 'O(n²) time, O(1) space', optimal: 'O(n) time, O(1) space' },
  trace,
};

export default spec;
