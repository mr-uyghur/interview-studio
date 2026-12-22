import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  routes: number[][];
  source: number;
  target: number;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Three buses', input: { routes: [[3, 8, 12], [12, 15], [8, 20], [15, 27, 31]], source: 3, target: 27 } },
    { label: 'No connection', input: { routes: [[1, 2], [2, 3], [7, 9]], source: 1, target: 9 } },
    { label: 'One direct bus', input: { routes: [[4, 5, 6], [6, 7]], source: 4, target: 6 } },
  ],
  validate: ({ routes, source, target }) =>
    !Array.isArray(routes) || routes.length < 1 || routes.length > 6 || !routes.every((r) => Array.isArray(r) && r.length >= 1 && r.length <= 6 && r.every((s) => Number.isInteger(s) && s >= 0 && s <= 999))
      ? 'Use 1 to 6 routes of 1 to 6 stops each.'
      : Number.isInteger(source) && Number.isInteger(target)
        ? null
        : 'Source and target must be stop numbers.',
  frames: ({ routes, source, target }) => {
    const frames: Frame[] = [];
    const queue = [source];
    const seen = new Set([source]);
    const ridden = new Set<number>();
    let buses = 0;
    let left = 1;
    let current: number | null = null;

    const show = (title: string, note: string, code: Frame['code'], riding: number | null = null, extra: Partial<Frame> = {}) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'map',
            label: `Routes, from stop ${source} to stop ${target}`,
            entries: routes.map((r, i) => ({ key: `bus ${i}`, value: r.join(' · '), tone: i === riding ? ('active' as const) : ridden.has(i) ? ('mute' as const) : ('idle' as const) })),
          },
          {
            kind: 'queue',
            label: `Queue of stops · level ${Math.max(0, buses - 1)}: ${left} left, ${queue.length - left} for level ${Math.max(1, buses)}`,
            items: queue.map((s, i) => ({ id: String(s), value: s, tone: i < left ? ('alt' as const) : ('compare' as const) })),
          },
          { kind: 'text', label: 'Stops reached', value: `{ ${[...seen].join(', ')} }${current === null ? '' : `   at stop ${current}`}` },
        ],
        vars: { level: Math.max(0, buses - 1), 'buses on this hop': buses },
        ...extra,
      });
    };

    if (source === target) {
      show('You are already there', 'No bus is needed. Check this first, or the search would report 1.', { ts: 'if (source === target) return 0;', py: 'return 0' }, null, { result: 0 });
      return frames;
    }
    const busesAt = new Map<number, number[]>();
    routes.forEach((r, bus) => r.forEach((s) => busesAt.set(s, [...(busesAt.get(s) ?? []), bus])));

    show(`Start at stop ${source} with 0 buses`, 'Level 0 is every stop you can stand on without boarding anything.', { ts: 'const queue = new Deque<number>([source]);', py: 'queue = deque([source])' });
    while (queue.length > 0) {
      buses++;
      left = queue.length;
      current = null;
      show(`Boarding bus number ${buses}`, `Expand the ${left} stop${left > 1 ? 's' : ''} of level ${buses - 1}. Anything new they lead to costs ${buses}.`, { ts: 'buses++;', py: 'buses += 1' });
      for (let i = queue.length; i > 0; i--) {
        const stop = queue.shift()!;
        left--;
        current = stop;
        const options = (busesAt.get(stop) ?? []).filter((b) => !ridden.has(b));
        if (!options.length) show(`Stop ${stop}: no unused route`, 'Every route here was already ridden, at this many buses or fewer.', { ts: 'if (ridden.has(bus)) continue;', py: 'if bus in ridden:' });
        for (const bus of busesAt.get(stop) || []) {
          if (ridden.has(bus)) continue;
          ridden.add(bus);
          const added: number[] = [];
          for (const next of routes[bus]) {
            if (next === target) {
              show(`Bus ${bus} passes stop ${target}: ${buses} bus${buses > 1 ? 'es' : ''}`, 'Stops are expanded in order of buses used, so the first sighting of the target is the cheapest.', { ts: 'if (next === target) return buses;', py: 'return buses' }, bus, { result: buses });
              return frames;
            }
            if (!seen.has(next)) {
              seen.add(next);
              queue.push(next);
              added.push(next);
            }
          }
          show(
            `Ride bus ${bus} from stop ${stop}`,
            `${added.length ? `New stops: ${added.join(', ')}.` : 'It reaches nothing new.'} This route is now used up and will not be scanned again.`,
            { ts: 'ridden.add(bus);', py: 'ridden.add(bus)' },
            bus
          );
        }
      }
    }
    current = null;
    left = 0;
    show('No stops left to expand', `Stop ${target} is not connected to stop ${source}.`, { ts: 'return -1;', py: 'return -1' }, null, { result: -1 });
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/breadth-first-search/bus-routes',
  title: 'Bus Routes',
  entryFnName: 'numBusesToDestination',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def num_buses_to_destination(routes: list[list[int]], source: int, target: int) -> int:
    """Fewest buses to ride from the source stop to the target stop, or -1."""
    if source == target:
        return 0

    buses_at = defaultdict(list)
    for bus, route in enumerate(routes):
        for stop in route:
            buses_at[stop].append(bus)

    queue = deque([source])
    seen = {source}
    ridden = set()
    buses = 0

    while queue:
        buses += 1
        for _ in range(len(queue)):
            stop = queue.popleft()
            for bus in buses_at[stop]:
                if bus in ridden:
                    continue
                ridden.add(bus)
                for nxt in routes[bus]:
                    if nxt == target:
                        return buses
                    if nxt not in seen:
                        seen.add(nxt)
                        queue.append(nxt)

    return -1
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function numBusesToDestination(routes: number[][], source: number, target: number): number {
  if (source === target) return 0;

  const busesAt = new Map<number, number[]>();
  routes.forEach((route, bus) => {
    for (const stop of route) {
      if (!busesAt.has(stop)) busesAt.set(stop, []);
      busesAt.get(stop)!.push(bus);
    }
  });

  const queue = new Deque<number>([source]);
  const seen = new Set<number>([source]);
  const ridden = new Set<number>();
  let buses = 0;

  while (queue.size > 0) {
    buses++;
    for (let i = queue.size; i > 0; i--) {
      const stop = queue.popFront()!;
      for (const bus of busesAt.get(stop) || []) {
        if (ridden.has(bus)) continue;
        ridden.add(bus);
        for (const next of routes[bus]) {
          if (next === target) return buses;
          if (!seen.has(next)) {
            seen.add(next);
            queue.pushBack(next);
          }
        }
      }
    }
  }

  return -1;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'three', name: 'Three buses', inputDisplay: '3 → 27', args: [[[3, 8, 12], [12, 15], [8, 20], [15, 27, 31]], 3, 27], expected: 3 },
    { id: 'split', name: 'No connection', inputDisplay: '1 → 9', args: [[[1, 2], [2, 3], [7, 9]], 1, 9], expected: -1 },
    { id: 'same', name: 'Already there', inputDisplay: '4 → 4', args: [[[4, 5]], 4, 4], expected: 0 },
    { id: 'direct', name: 'Same route', inputDisplay: '6 → 2', args: [[[2, 4, 6]], 6, 2], expected: 1 },
    { id: 'unknown', name: 'Source on no route', inputDisplay: '99 → 2', args: [[[2, 4]], 99, 2], expected: -1 },
    { id: 'short', name: 'Shortcut beats the chain', inputDisplay: '1 → 5', args: [[[1, 2], [2, 3], [3, 4], [4, 5], [2, 5]], 1, 5], expected: 2 },
  ],
  complexity: { bruteForce: 'O(R²·L) time to link every pair of R routes of length L', optimal: 'O(total route length) time and space' },
  trace,
};

export default spec;
