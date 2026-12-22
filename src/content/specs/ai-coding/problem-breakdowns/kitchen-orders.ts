import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  dishes: number[][];
  seconds: number[][];
}

const STATIONS = ['prep', 'stove', 'oven'];
const DISHES = ['A', 'B', 'C'];
const SUPPER = [[0, 1, 2], [0, 2], [0, 1]];
const COOKS = [[2, 4, 2], [6, 4, 6]];

interface Booking {
  dish: number;
  chef: number;
  station: number;
  start: number;
  end: number;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Three dishes, two cooks', input: { dishes: SUPPER, seconds: COOKS } },
    { label: 'One station for all', input: { dishes: [[0], [0], [0]], seconds: [[3], [5]] } },
    { label: 'One cook', input: { dishes: [[0, 1], [1]], seconds: [[2, 3, 1]] } },
  ],
  validate: ({ dishes, seconds }) => {
    if (!Array.isArray(dishes) || dishes.length < 1 || dishes.length > 3 || dishes.some((d) => !Array.isArray(d) || d.length < 1)) return 'Use 1 to 3 dishes with at least one step each.';
    if (dishes.flat().length > 7) return 'Use at most 7 steps in total.';
    if (!Array.isArray(seconds) || seconds.length < 1 || seconds.length > 2) return 'Use 1 or 2 cooks.';
    const stations = seconds[0].length;
    if (stations > 3 || seconds.some((row) => row.length !== stations || row.some((v) => !Number.isInteger(v) || v < 1 || v > 20))) return 'Each cook needs one time from 1 to 20 per station, at most 3 stations.';
    return dishes.flat().every((s) => Number.isInteger(s) && s >= 0 && s < stations) ? null : 'A step names a station that does not exist.';
  },
  frames: ({ dishes, seconds }) => {
    const frames: Frame[] = [];
    const chefs = seconds.length;
    const stations = seconds[0].length;
    const fastest = Array.from({ length: stations }, (_, s) => Math.min(...seconds.map((row) => row[s])));
    const next = dishes.map(() => 0);
    const ready = dishes.map(() => 0);
    const chefFree = new Array(chefs).fill(0);
    const stationFree = new Array(stations).fill(0);
    const plan: Booking[] = [];
    let best = Infinity;
    let bestPlan: Booking[] = [];
    let pruned = 0;
    const axis = Math.max(1, dishes.flat().reduce((sum, s) => sum + Math.max(...seconds.map((row) => row[s])), 0) / chefs + 4);

    const show = (title: string, note: string, code: Frame['code'], bookings: Booking[], tone: Tone, done = false) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'intervals',
            label: 'Schedule (one row per cook)',
            min: 0,
            max: Math.ceil(Math.max(axis, ...bookings.map((b) => b.end))),
            items: bookings.map((b, i) => ({
              id: `${b.dish}-${b.station}-${i}`,
              start: b.start,
              end: b.end,
              row: b.chef,
              label: `${DISHES[b.dish]} ${STATIONS[b.station]}`,
              tone: !done && i === bookings.length - 1 && tone === 'active' ? 'active' : tone === 'active' ? 'idle' : tone,
            })),
          },
        ],
        vars: { best: best === Infinity ? '-' : best, 'branches cut': pruned },
        ...(done ? { result: best } : {}),
      });
    };

    const bound = (now: number) => {
      const load = [...stationFree];
      let low = now;
      dishes.forEach((steps, d) => {
        let t = ready[d];
        for (const s of steps.slice(next[d])) {
          t += fastest[s];
          load[s] += fastest[s];
        }
        low = Math.max(low, t);
      });
      return Math.max(low, ...load);
    };

    const search = (now: number) => {
      if (dishes.every((steps, d) => next[d] === steps.length)) {
        if (now < best) {
          best = now;
          bestPlan = [...plan];
          show(`Complete schedule: ${now} minutes`, 'A full schedule that beats everything so far. From here on, only shorter ones are worth finishing.', { ts: 'best = Math.min(best, now);', py: 'best = min(best, now)' }, plan, 'done');
        }
        return;
      }
      const low = bound(now);
      if (low >= best) {
        pruned++;
        if (pruned <= 3) show(`Cut: this cannot finish before ${low}`, `Even with the fastest cook on every remaining step, it would not beat ${best}.`, { ts: 'if (lowerBound(dishes, next, ready, stationFree, fastest, now) >= best) return;', py: 'if lower_bound(dishes, nxt, ready, station_free, fastest, now) >= best:' }, plan, 'bad');
        return;
      }
      const moves: number[][] = [];
      dishes.forEach((steps, d) => {
        if (next[d] === steps.length) return;
        const s = steps[next[d]];
        for (let c = 0; c < chefs; c++) moves.push([Math.max(ready[d], chefFree[c], stationFree[s]) + seconds[c][s], d, c, s]);
      });
      moves.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
      for (const [end, d, c, s] of moves) {
        const saved = [ready[d], chefFree[c], stationFree[s]];
        next[d]++;
        ready[d] = chefFree[c] = stationFree[s] = end;
        plan.push({ dish: d, chef: c, station: s, start: end - seconds[c][s], end });
        if (best === Infinity) show(`Book ${DISHES[d]} ${STATIONS[s]} with cook ${c + 1}`, `Of all ready steps this ends first, at ${end}. It starts when the dish, the cook and the station are all free.`, { ts: 'search(Math.max(now, end));', py: 'search(max(now, end))' }, plan, 'active');
        search(Math.max(now, end));
        plan.pop();
        next[d]--;
        [ready[d], chefFree[c], stationFree[s]] = saved;
      }
    };

    search(0);
    show(`Shortest possible: ${best} minutes`, 'Every order of booking was finished or cut by the bound, so nothing shorter exists.', { ts: 'return best;', py: 'return best' }, bestPlan, 'done', true);
    return frames;
  },
};

const kitchenPy = `def lower_bound(dishes, nxt, ready, station_free, fastest, now) -> int:
    """No schedule that extends this one can finish earlier than this."""
    load = list(station_free)
    low = now
    for d, steps in enumerate(dishes):
        end = ready[d]
        for s in steps[nxt[d]:]:
            end += fastest[s]
            load[s] += fastest[s]
        low = max(low, end)
    return max(low, *load)
`;

const kitchenTs = `/** No schedule that extends this one can finish earlier than this. */
export function lowerBound(
  dishes: number[][],
  next: number[],
  ready: number[],
  stationFree: number[],
  fastest: number[],
  now: number
): number {
  const load = [...stationFree];
  let low = now;
  dishes.forEach((steps, d) => {
    let end = ready[d];
    for (const s of steps.slice(next[d])) {
      end += fastest[s];
      load[s] += fastest[s];
    }
    low = Math.max(low, end);
  });
  return Math.max(low, ...load);
}
`;

const t = (id: string, name: string, dishes: number[][], seconds: number[][], expected: number) => ({
  id,
  name,
  inputDisplay: `dishes ${JSON.stringify(dishes)}, times ${JSON.stringify(seconds)}`,
  args: [dishes, seconds],
  expected,
});

const spec: CodingSpec = {
  id: 'ai-coding/problem-breakdowns/kitchen-orders',
  title: 'Shortest kitchen schedule',
  entryFnName: 'minMakespan',
  defaultLang: 'python',
  starterFiles: {
    python: [
      { path: 'kitchen.py', content: kitchenPy },
      {
        path: 'solution.py',
        content: `from kitchen import lower_bound

def min_makespan(dishes: list, seconds: list) -> int:
    """dishes[d] lists station numbers in recipe order; seconds[c][s] is cook c's time."""
    chefs, stations = len(seconds), len(seconds[0])
    fastest = [min(row[s] for row in seconds) for s in range(stations)]
    nxt = [0] * len(dishes)
    ready = [0] * len(dishes)
    chef_free = [0] * chefs
    station_free = [0] * stations
    best = math.inf

    def search(now: int) -> None:
        nonlocal best
        if all(nxt[d] == len(steps) for d, steps in enumerate(dishes)):
            best = min(best, now)
            return
        if lower_bound(dishes, nxt, ready, station_free, fastest, now) >= best:
            return

        moves = []
        for d, steps in enumerate(dishes):
            if nxt[d] == len(steps):
                continue
            s = steps[nxt[d]]
            for c in range(chefs):
                end = max(ready[d], chef_free[c], station_free[s]) + seconds[c][s]
                moves.append((end, d, c, s))

        for end, d, c, s in sorted(moves):
            saved = ready[d], chef_free[c], station_free[s]
            nxt[d] += 1
            ready[d] = chef_free[c] = station_free[s] = end
            search(max(now, end))
            nxt[d] -= 1
            ready[d], chef_free[c], station_free[s] = saved

    search(0)
    return best
`,
      },
    ],
    typescript: [
      { path: 'kitchen.ts', content: kitchenTs },
      {
        path: 'solution.ts',
        content: `import { lowerBound } from './kitchen';

export function minMakespan(dishes: number[][], seconds: number[][]): number {
  const chefs = seconds.length;
  const stations = seconds[0].length;
  const fastest = seconds[0].map((_, s) => Math.min(...seconds.map((row) => row[s])));
  const next: number[] = dishes.map(() => 0);
  const ready: number[] = dishes.map(() => 0);
  const chefFree: number[] = new Array(chefs).fill(0);
  const stationFree: number[] = new Array(stations).fill(0);
  let best = Infinity;

  const search = (now: number): void => {
    if (dishes.every((steps, d) => next[d] === steps.length)) {
      best = Math.min(best, now);
      return;
    }
    if (lowerBound(dishes, next, ready, stationFree, fastest, now) >= best) return;

    const moves: number[][] = [];
    dishes.forEach((steps, d) => {
      if (next[d] === steps.length) return;
      const s = steps[next[d]];
      for (let c = 0; c < chefs; c++) {
        const end = Math.max(ready[d], chefFree[c], stationFree[s]) + seconds[c][s];
        moves.push([end, d, c, s]);
      }
    });
    moves.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);

    for (const [end, d, c, s] of moves) {
      const saved = [ready[d], chefFree[c], stationFree[s]];
      next[d]++;
      ready[d] = chefFree[c] = stationFree[s] = end;
      search(Math.max(now, end));
      next[d]--;
      [ready[d], chefFree[c], stationFree[s]] = saved;
    }
  };

  search(0);
  return best;
}
`,
      },
    ],
  },
  testCases: [
    t('supper', 'Three dishes, two cooks', SUPPER, COOKS, 10),
    t('single', 'One step, pick the faster cook', [[0]], [[7], [3]], 3),
    t('one-cook', 'One cook does everything', [[0, 1], [1]], [[2, 3, 1]], 8),
    t('station', 'One station is the bottleneck', [[0], [0], [0]], [[3], [5]], 9),
    t('chain', 'Recipe order cannot overlap', [[0, 1, 2]], [[4, 2, 3], [1, 5, 9]], 6),
    t('parallel', 'Two cooks, two stations', [[0], [1]], [[4, 4], [4, 4]], 4),
  ],
  complexity: { bruteForce: 'Exponential: every booking order and cook choice', optimal: 'Exponential worst case; the bound cuts most branches on small orders' },
  trace,
};

export default spec;
