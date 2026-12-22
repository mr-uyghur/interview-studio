import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  n: number;
  flights: [number, number, number][];
  src: number;
  dst: number;
  k: number;
}

const HOPS: [number, number, number][] = [[0, 1, 50], [1, 2, 50], [2, 3, 50], [0, 2, 200], [0, 3, 400]];
const SQUARE: [number, number][] = [[0, 0.75], [0.33, 0], [0.7, 0], [1, 0.75]];
const PRESETS: { label: string; input: Input; at: [number, number][] }[] = [
  { label: 'One stop allowed', input: { n: 4, flights: HOPS, src: 0, dst: 3, k: 1 }, at: SQUARE },
  { label: 'No stops allowed', input: { n: 4, flights: HOPS, src: 0, dst: 3, k: 0 }, at: SQUARE },
  { label: 'Too few stops to arrive', input: { n: 4, flights: [[0, 1, 10], [1, 2, 10], [2, 3, 10]], src: 0, dst: 3, k: 1 }, at: [[0, 0.5], [0.33, 0.5], [0.67, 0.5], [1, 0.5]] },
];

const trace: AlgoTrace<Input> = {
  presets: PRESETS.map(({ label, input }) => ({ label, input })),
  validate: ({ n, flights, src, dst, k }) => {
    if (!Number.isInteger(n) || n < 1 || n > 8) return 'Use 1 to 8 cities.';
    const city = (v: number) => Number.isInteger(v) && v >= 0 && v < n;
    if (!Array.isArray(flights) || flights.length > 10) return 'Use at most 10 flights.';
    if (!flights.every((f) => Array.isArray(f) && city(f[0]) && city(f[1]) && Number.isInteger(f[2]) && f[2] >= 0 && f[2] <= 999))
      return 'Each flight is [from, to, price] with prices 0 to 999.';
    if (!city(src) || !city(dst)) return 'src and dst must be city numbers below n.';
    return Number.isInteger(k) && k >= 0 && k <= 5 ? null : 'k must be 0 to 5.';
  },
  frames: ({ n, flights, src, dst, k }) => {
    const frames: Frame[] = [];
    const layout = PRESETS.find((p) => JSON.stringify(p.input) === JSON.stringify({ n, flights, src, dst, k }))?.at;
    let cost = Array<number>(n).fill(Infinity);
    cost[src] = 0;
    let updated = [...cost];
    const money = (v: number) => (Number.isFinite(v) ? v : '∞');

    const show = (title: string, note: string, code: Frame['code'], flight: number | null, extra: Partial<Frame> = {}) => {
      const tones: Record<number, Tone> = {};
      updated.forEach((v, i) => {
        if (v < cost[i]) tones[i] = 'done';
      });
      const hot = flight === null ? null : flights[flight];
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'graph',
            label: `From ${src} to ${dst}, at most ${k} stop${k === 1 ? '' : 's'}`,
            nodes: Array.from({ length: n }, (_, i) => ({
              id: String(i),
              tone: hot?.[1] === i ? ('compare' as const) : hot?.[0] === i ? ('active' as const) : i === src || i === dst ? ('alt' as const) : ('idle' as const),
              badge: String(money(updated[i])),
              ...(layout ? { x: layout[i][0], y: layout[i][1] } : {}),
            })),
            edges: flights.map(([a, b, p], i) => ({ from: String(a), to: String(b), label: String(p), directed: true, tone: i === flight ? ('active' as const) : undefined })),
          },
          { kind: 'array', label: 'cost: last round, read only', values: cost.map(money) },
          { kind: 'array', label: 'updated: this round, written', values: updated.map(money), tones },
        ],
        ...extra,
      });
    };

    show('Zero flights taken', `Only city ${src} can be reached, for free.`, { ts: 'cost[src] = 0;', py: 'cost[src] = 0' }, null);

    for (let round = 1; round <= k + 1; round++) {
      updated = [...cost];
      show(`Round ${round}: routes of up to ${round} flight${round > 1 ? 's' : ''}`, 'Copy the table. Extend only from last round, so one round adds at most one flight.', { ts: 'const updated = [...cost];', py: 'updated = cost[:]' }, null);
      for (let i = 0; i < flights.length; i++) {
        const [start, end, price] = flights[i];
        if (!Number.isFinite(cost[start])) continue;
        const offer = cost[start] + price;
        const better = offer < updated[end];
        const before = money(updated[end]);
        if (better) updated[end] = offer;
        show(
          better ? `${start}→${end}: ${offer} beats ${before}` : `${start}→${end}: ${offer} is not better than ${before}`,
          `Last round reached city ${start} for ${cost[start]}. Adding this ${price} flight gives ${offer}.`,
          better ? { ts: 'updated[end] = cost[start] + price;', py: 'updated[end] = cost[start] + price' } : { ts: 'if (cost[start] + price < updated[end]) {', py: 'if cost[start] + price < updated[end]:' },
          i
        );
      }
      cost = updated;
    }

    const answer = Number.isFinite(cost[dst]) ? cost[dst] : -1;
    show(
      answer < 0 ? `City ${dst} cannot be reached` : `Cheapest fare: ${answer}`,
      `${k + 1} round${k ? 's' : ''} cover every route with at most ${k} stop${k === 1 ? '' : 's'}, and nothing longer.`,
      { ts: 'return cost[dst] === Infinity ? -1 : cost[dst];', py: 'return -1 if cost[dst] == math.inf else cost[dst]' },
      null,
      { result: answer }
    );
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/graphs/cheapest-flights-k-stops',
  title: 'Cheapest Flights Within K Stops',
  entryFnName: 'findCheapestPrice',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def find_cheapest_price(n: int, flights: list[list[int]], src: int, dst: int, k: int) -> int:
    """Cheapest fare from src to dst with at most k stops, or -1."""
    cost = [math.inf] * n
    cost[src] = 0

    for _ in range(k + 1):
        updated = cost[:]
        for start, end, price in flights:
            if cost[start] + price < updated[end]:
                updated[end] = cost[start] + price
        cost = updated

    return -1 if cost[dst] == math.inf else cost[dst]
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function findCheapestPrice(n: number, flights: number[][], src: number, dst: number, k: number): number {
  let cost = new Array<number>(n).fill(Infinity);
  cost[src] = 0;

  for (let round = 0; round <= k; round++) {
    const updated = [...cost];
    for (const [start, end, price] of flights) {
      if (cost[start] + price < updated[end]) {
        updated[end] = cost[start] + price;
      }
    }
    cost = updated;
  }

  return cost[dst] === Infinity ? -1 : cost[dst];
}
`,
      },
    ],
  },
  testCases: [
    { id: 'one-stop', name: 'One stop allowed', inputDisplay: 'k=1', args: [4, HOPS, 0, 3, 1], expected: 250 },
    { id: 'direct', name: 'No stops allowed', inputDisplay: 'k=0', args: [4, HOPS, 0, 3, 0], expected: 400 },
    { id: 'two-stops', name: 'Two stops allowed', inputDisplay: 'k=2', args: [4, HOPS, 0, 3, 2], expected: 150 },
    { id: 'short', name: 'Too few stops', inputDisplay: 'k=1', args: [4, [[0, 1, 10], [1, 2, 10], [2, 3, 10]], 0, 3, 1], expected: -1 },
    { id: 'wrong-way', name: 'Flight points the other way', inputDisplay: 'n=2', args: [2, [[1, 0, 5]], 0, 1, 1], expected: -1 },
    { id: 'same', name: 'Already there', inputDisplay: 'src = dst', args: [2, [[0, 1, 5]], 0, 0, 0], expected: 0 },
    { id: 'loop', name: 'Spare rounds and a loop', inputDisplay: 'k=5', args: [3, [[0, 1, 4], [1, 0, 1], [1, 2, 3]], 0, 2, 5], expected: 7 },
  ],
  complexity: { bruteForce: 'Exponential time: every route of up to k + 1 flights', optimal: 'O(k × E) time, O(V) space' },
  trace,
};

export default spec;
