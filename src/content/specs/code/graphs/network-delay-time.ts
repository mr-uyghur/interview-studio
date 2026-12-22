import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  times: [number, number, number][];
  n: number;
  k: number;
}

const PRESETS: { label: string; input: Input; at: [number, number][] }[] = [
  {
    label: 'Five stations',
    input: { times: [[1, 2, 2], [1, 3, 7], [2, 3, 3], [2, 4, 8], [3, 4, 1], [4, 5, 2]], n: 5, k: 1 },
    at: [[0, 0.5], [0.3, 0], [0.3, 1], [0.66, 0.5], [1, 0.5]],
  },
  {
    label: 'One-way link, station cut off',
    input: { times: [[1, 2, 4], [3, 2, 1]], n: 3, k: 1 },
    at: [[0, 0.5], [0.5, 0.5], [1, 0.5]],
  },
  {
    label: 'Direct link is slower',
    input: { times: [[1, 3, 9], [1, 2, 2], [2, 3, 3]], n: 3, k: 1 },
    at: [[0, 0.8], [0.5, 0.1], [1, 0.8]],
  },
];

const trace: AlgoTrace<Input> = {
  presets: PRESETS.map(({ label, input }) => ({ label, input })),
  validate: ({ times, n, k }) => {
    if (!Number.isInteger(n) || n < 1 || n > 8) return 'Use 1 to 8 stations.';
    const station = (v: number) => Number.isInteger(v) && v >= 1 && v <= n;
    if (!Array.isArray(times) || times.length > 14) return 'Use at most 14 links.';
    if (!times.every((t) => Array.isArray(t) && station(t[0]) && station(t[1]) && Number.isInteger(t[2]) && t[2] >= 0 && t[2] <= 99))
      return 'Each link is [from, to, delay] with stations 1 to n and delays 0 to 99.';
    return station(k) ? null : 'k must be a station from 1 to n.';
  },
  frames: ({ times, n, k }) => {
    const frames: Frame[] = [];
    const layout = PRESETS.find((p) => JSON.stringify(p.input) === JSON.stringify({ times, n, k }))?.at;
    const graph: [number, number][][] = Array.from({ length: n + 1 }, () => []);
    for (const [source, target, delay] of times) graph[source].push([target, delay]);
    const arrival = new Map<number, number>();
    const heap: [number, number][] = [[0, k]];
    let current: number | null = null;

    const show = (title: string, note: string, code: Frame['code'], extra: Partial<Frame> = {}) => {
      const tone = (v: number): Tone => (v === current ? 'active' : arrival.has(v) ? 'done' : heap.some(([, x]) => x === v) ? 'compare' : 'idle');
      const best = (v: number) => (arrival.has(v) ? arrival.get(v)! : Math.min(...heap.filter(([, x]) => x === v).map(([t]) => t)));
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'graph',
            label: 'Badge = best known arrival time (green is final)',
            nodes: Array.from({ length: n }, (_, i) => ({
              id: String(i + 1),
              tone: tone(i + 1),
              badge: Number.isFinite(best(i + 1)) ? String(best(i + 1)) : '∞',
              ...(layout ? { x: layout[i][0], y: layout[i][1] } : {}),
            })),
            edges: times.map(([a, b, d]) => ({ from: String(a), to: String(b), label: String(d), directed: true, tone: a === current ? ('active' as const) : undefined })),
          },
          { kind: 'queue', label: 'Heap, smallest time first (time→station)', items: heap.map(([t, v]) => ({ value: `${t}→${v}`, tone: arrival.has(v) ? ('mute' as const) : ('compare' as const) })) },
        ],
        vars: { settled: arrival.size, stations: n },
        ...extra,
      });
    };

    show(`The alert starts at station ${k}`, 'It reaches the start at time 0. Every other station is still unknown.', { ts: 'heap.push([0, k]);', py: 'heap = [(0, k)]' });

    while (heap.length > 0) {
      const [time, node] = heap.shift()!;
      current = node;
      if (arrival.has(node)) {
        show(`Ignore ${time} for station ${node}`, `It already got the alert at ${arrival.get(node)}. This is an older, slower route left in the heap.`, { ts: 'if (arrival.has(node)) continue;', py: 'if node in arrival:' });
        continue;
      }
      arrival.set(node, time);
      show(`Station ${node} is final at time ${time}`, 'It was the smallest time anywhere in the heap. Any other route must pass through something at least this late.', { ts: 'arrival.set(node, time);', py: 'arrival[node] = time' });
      const sent: string[] = [];
      for (const [next, delay] of graph[node]) {
        if (arrival.has(next)) continue;
        heap.push([time + delay, next]);
        sent.push(`${next} at ${time + delay}`);
      }
      heap.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      if (sent.length) show(`Offer arrivals: ${sent.join(', ')}`, `Add each link delay to ${time}. These are candidates, not yet promises.`, { ts: 'if (!arrival.has(next)) heap.push([time + delay, next]);', py: 'heapq.heappush(heap, (time + delay, nxt))' });
    }

    current = null;
    const all = arrival.size === n;
    const answer = all ? Math.max(...arrival.values()) : -1;
    show(
      all ? `Everyone has it by time ${answer}` : `Only ${arrival.size} of ${n} stations were reached`,
      all ? 'The broadcast finishes when the slowest station hears it: the largest of the final times.' : 'The heap is empty, so no route leads to the others.',
      { ts: 'return arrival.size === n ? Math.max(...arrival.values()) : -1;', py: 'return max(arrival.values()) if len(arrival) == n else -1' },
      { result: answer }
    );
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/graphs/network-delay-time',
  title: 'Network Delay Time',
  entryFnName: 'networkDelayTime',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def network_delay_time(times: list[list[int]], n: int, k: int) -> int:
    """Time until every node 1..n hears a signal sent from k, or -1."""
    graph = [[] for _ in range(n + 1)]
    for source, target, delay in times:
        graph[source].append((target, delay))

    arrival = {}
    heap = [(0, k)]

    while heap:
        time, node = heapq.heappop(heap)
        if node in arrival:
            continue
        arrival[node] = time
        for nxt, delay in graph[node]:
            if nxt not in arrival:
                heapq.heappush(heap, (time + delay, nxt))

    return max(arrival.values()) if len(arrival) == n else -1
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function networkDelayTime(times: number[][], n: number, k: number): number {
  const graph: [number, number][][] = Array.from({ length: n + 1 }, () => []);
  for (const [source, target, delay] of times) graph[source].push([target, delay]);

  const arrival = new Map<number, number>();
  const heap = new MinHeap<[number, number]>((a, b) => a[0] - b[0]);
  heap.push([0, k]);

  while (heap.size > 0) {
    const [time, node] = heap.pop()!;
    if (arrival.has(node)) continue;
    arrival.set(node, time);
    for (const [next, delay] of graph[node]) {
      if (!arrival.has(next)) heap.push([time + delay, next]);
    }
  }

  return arrival.size === n ? Math.max(...arrival.values()) : -1;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'five', name: 'Five stations', inputDisplay: 'n=5, k=1', args: [[[1, 2, 2], [1, 3, 7], [2, 3, 3], [2, 4, 8], [3, 4, 1], [4, 5, 2]], 5, 1], expected: 8 },
    { id: 'cut', name: 'One-way link', inputDisplay: 'n=3, k=1', args: [[[1, 2, 4], [3, 2, 1]], 3, 1], expected: -1 },
    { id: 'slow', name: 'Direct link is slower', inputDisplay: 'n=3, k=1', args: [[[1, 3, 9], [1, 2, 2], [2, 3, 3]], 3, 1], expected: 5 },
    { id: 'one', name: 'Only the source', inputDisplay: 'n=1, k=1', args: [[], 1, 1], expected: 0 },
    { id: 'parallel', name: 'Parallel links', inputDisplay: 'n=2, k=1', args: [[[1, 2, 7], [1, 2, 3]], 2, 1], expected: 3 },
    { id: 'zero', name: 'Zero delays and a loop', inputDisplay: 'n=3, k=2', args: [[[2, 1, 0], [1, 3, 0], [3, 2, 5]], 3, 2], expected: 0 },
  ],
  complexity: { bruteForce: 'Exponential time: try every simple path', optimal: 'O(E log E) time, O(V + E) space' },
  trace,
};

export default spec;
