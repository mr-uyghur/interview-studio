import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

type Edge = [string, string, number, string, boolean];

interface Input {
  edges: Edge[];
  start: string;
  end: string;
}

const POS: Record<string, [number, number]> = { Depot: [0, 0.5], Museum: [0.35, 0.5], Quay: [0.5, 0.05], Zoo: [1, 0.5], Fort: [0.7, 0.95] };

const CITY: Edge[] = [
  ['Depot', 'Museum', 4, 'Red', false],
  ['Depot', 'Museum', 6, 'Blue', false],
  ['Museum', 'Zoo', 5, 'Blue', false],
  ['Depot', 'Quay', 2, 'Red', false],
  ['Quay', 'Zoo', 9, 'Green', false],
];

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'The slower arrival wins', input: { edges: CITY, start: 'Depot', end: 'Zoo' } },
    { label: 'Against a one-way track', input: { edges: [['Depot', 'Museum', 4, 'Red', true], ['Museum', 'Zoo', 3, 'Red', true]], start: 'Zoo', end: 'Depot' } },
  ],
  validate: ({ edges, start, end }) =>
    !Array.isArray(edges) || edges.length < 1 || edges.length > 10 || edges.some((e) => !Array.isArray(e) || e.length !== 5 || typeof e[2] !== 'number' || e[2] < 0)
      ? 'Use 1 to 10 edges of [from, to, minutes, line, oneWay] with minutes of 0 or more.'
      : typeof start !== 'string' || typeof end !== 'string'
        ? 'Start and end must be station names.'
        : null,
  args: ({ edges, start, end }) => [['RoutePlanner', 'fastest'], [[edges, 5], [start, end]]],
  frames: ({ edges, start, end }) => {
    const frames: Frame[] = [];
    const names = [...new Set([start, end, ...edges.flatMap((e) => [e[0], e[1]])])];
    const graph: Record<string, [string, number, string][]> = {};
    for (const [a, b, m, line, oneWay] of edges) {
      (graph[a] ??= []).push([b, m, line]);
      if (!oneWay) (graph[b] ??= []).push([a, m, line]);
    }
    interface Item { minutes: number; transfers: number; path: string[]; line: string }
    const heap: Item[] = [{ minutes: 0, transfers: 0, path: [start], line: '' }];
    const seen = new Map<string, number>();
    const tag = (i: Item) => `${i.minutes}m ${i.path[i.path.length - 1]}${i.line ? ` on ${i.line}` : ''}`;
    const sort = () => heap.sort((a, b) => a.minutes - b.minutes || a.transfers - b.transfers || (a.path.join('|') < b.path.join('|') ? -1 : 1));

    const show = (title: string, note: string, code: Frame['code'], path: string[] = [], tone: Tone = 'active', extra: Partial<Frame> = {}) => {
      const settled = new Set([...seen.keys()].map((k) => k.split('|')[0]));
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'graph',
            label: 'Network',
            nodes: names.map((id) => ({ id, label: id, x: POS[id]?.[0], y: POS[id]?.[1], tone: path.includes(id) ? tone : settled.has(id) ? 'alt' : 'idle' })),
            edges: edges.map(([from, to, m, line, directed]) => ({ from, to, label: `${line} ${m}`, directed, tone: path.some((s, i) => (s === from && path[i + 1] === to) || (!directed && s === to && path[i + 1] === from)) ? tone : 'idle' })),
          },
          { kind: 'queue', label: 'Heap (cheapest first)', items: heap.map((i) => ({ value: tag(i), id: `${i.path.join('>')}-${i.line}-${i.minutes}` })) },
          { kind: 'map', label: 'Settled (station, line)', entries: [...seen].map(([k, v]) => ({ key: k.replace('|', ' · ') || k, value: v })) },
        ],
        ...extra,
      });
    };

    show('Start with no line', 'Boarding the first train is free, so the start has no line yet.', { ts: "const heap = new MinHeap<Item>(byCost);", py: 'heap = [(0, 0, [start], "")]' }, [start]);
    while (heap.length) {
      const item = heap.shift()!;
      const station = item.path[item.path.length - 1];
      if (station === end) {
        show(`${end} is the cheapest item: ${item.minutes} minutes`, 'Nothing left in the heap can be cheaper, because costs only grow.', { ts: 'return [item.minutes, item.path];', py: 'return [minutes, path]' }, item.path, 'done', { result: [null, [item.minutes, item.path]] });
        return frames;
      }
      const state = `${station}|${item.line || 'start'}`;
      if (seen.has(state)) {
        show(`Skip ${tag(item)}`, 'This exact station and line was already expanded at a lower cost.', { ts: 'if (seen.has(state)) continue;', py: 'if state in seen:' }, item.path, 'mute');
        continue;
      }
      seen.set(state, item.minutes);
      const added: string[] = [];
      for (const [next, cost, line] of graph[station] ?? []) {
        const changes = item.line && line !== item.line ? 1 : 0;
        const made: Item = { minutes: item.minutes + cost + changes * 5, transfers: item.transfers + changes, path: [...item.path, next], line };
        heap.push(made);
        added.push(`${tag(made)}${changes ? ' (+5 change)' : ''}`);
      }
      sort();
      show(`Expand ${tag(item)}`, added.length ? `Pushes ${added.join(', ')}.` : 'No track leaves this station.', added.length ? { ts: 'heap.push({ minutes, transfers, path: [...item.path, next], line });', py: 'heapq.heappush(heap, (total, used, path + [nxt], new_line))' } : { ts: 'seen.add(state);', py: 'seen.add(state)' }, item.path);
    }
    show('The heap is empty', 'Every reachable state was expanded. There is no route.', { ts: 'return null;', py: 'return None' }, [], 'bad', { result: [null, null] });
    return frames;
  },
};

const NET = JSON.stringify(CITY);

const spec: CodingSpec = {
  id: 'ai-coding/problem-breakdowns/route-planner',
  title: 'Route Planner',
  entryFnName: 'RoutePlanner',
  defaultLang: 'python',
  io: { className: 'RoutePlanner' },
  starterFiles: {
    python: [
      {
        path: 'network.py',
        content: `def build_graph(edges):
    """edges: [from, to, minutes, line, one_way]. Returns station -> [(next, minutes, line)]."""
    graph = {}
    for a, b, minutes, line, one_way in edges:
        graph.setdefault(a, []).append((b, minutes, line))
        if not one_way:
            graph.setdefault(b, []).append((a, minutes, line))
    return graph
`,
      },
      {
        path: 'solution.py',
        content: `import heapq
from network import build_graph


class RoutePlanner:
    """Fastest routes where changing line costs extra minutes."""

    def __init__(self, edges, penalty=5):
        self.graph = build_graph(edges)
        self.penalty = penalty

    def fastest(self, start, end):
        """[minutes, stations] or None."""
        return self._search(start, end, None)

    def fastest_within(self, start, end, max_transfers):
        """Same, using at most max_transfers line changes."""
        return self._search(start, end, max_transfers)

    def _search(self, start, end, cap):
        heap = [(0, 0, [start], "")]
        seen = set()
        while heap:
            minutes, transfers, path, line = heapq.heappop(heap)
            station = path[-1]
            if station == end:
                return [minutes, path]
            state = (station, line) if cap is None else (station, line, transfers)
            if state in seen:
                continue
            seen.add(state)
            for nxt, cost, new_line in self.graph.get(station, []):
                changes = 1 if line and new_line != line else 0
                used = transfers + changes
                if cap is not None and used > cap:
                    continue
                total = minutes + cost + changes * self.penalty
                heapq.heappush(heap, (total, used, path + [nxt], new_line))
        return None
`,
      },
    ],
    typescript: [
      {
        path: 'network.ts',
        content: `export type Edge = [string, string, number, string, boolean]; // from, to, minutes, line, oneWay
export type Hop = [string, number, string]; // next station, minutes, line

export function buildGraph(edges: Edge[]): Map<string, Hop[]> {
  const graph = new Map<string, Hop[]>();
  const add = (from: string, hop: Hop) => {
    if (!graph.has(from)) graph.set(from, []);
    graph.get(from)!.push(hop);
  };
  for (const [a, b, minutes, line, oneWay] of edges) {
    add(a, [b, minutes, line]);
    if (!oneWay) add(b, [a, minutes, line]);
  }
  return graph;
}
`,
      },
      {
        path: 'solution.ts',
        content: `import { buildGraph, type Edge, type Hop } from './network';

type Item = { minutes: number; transfers: number; path: string[]; line: string };
type Route = [number, string[]] | null;

const byCost = (a: Item, b: Item) =>
  a.minutes - b.minutes || a.transfers - b.transfers || (a.path.join('|') < b.path.join('|') ? -1 : 1);

export class RoutePlanner {
  private graph: Map<string, Hop[]>;
  private penalty: number;

  constructor(edges: Edge[], penalty = 5) {
    this.graph = buildGraph(edges);
    this.penalty = penalty;
  }

  fastest(start: string, end: string): Route {
    return this.search(start, end, Infinity);
  }

  fastestWithin(start: string, end: string, maxTransfers: number): Route {
    return this.search(start, end, maxTransfers);
  }

  private search(start: string, end: string, cap: number): Route {
    const heap = new MinHeap<Item>(byCost);
    heap.push({ minutes: 0, transfers: 0, path: [start], line: '' });
    const seen = new Set<string>();
    while (heap.size > 0) {
      const item = heap.pop()!;
      const station = item.path[item.path.length - 1];
      if (station === end) {
        return [item.minutes, item.path];
      }
      const state = JSON.stringify([station, item.line, cap === Infinity ? 0 : item.transfers]);
      if (seen.has(state)) continue;
      seen.add(state);
      for (const [next, cost, line] of this.graph.get(station) ?? []) {
        const changes = item.line && line !== item.line ? 1 : 0;
        const transfers = item.transfers + changes;
        if (transfers > cap) continue;
        const minutes = item.minutes + cost + changes * this.penalty;
        heap.push({ minutes, transfers, path: [...item.path, next], line });
      }
    }
    return null;
  }
}
`,
      },
    ],
  },
  testCases: [
    { id: 'line', name: 'Slower first leg wins', inputDisplay: `RoutePlanner(${NET}).fastest("Depot","Zoo")`, args: [['RoutePlanner', 'fastest'], [[CITY], ['Depot', 'Zoo']]], expected: [null, [11, ['Depot', 'Museum', 'Zoo']]] },
    { id: 'free', name: 'No penalty changes the answer', inputDisplay: 'same network, penalty 0', args: [['RoutePlanner', 'fastest'], [[CITY, 0], ['Depot', 'Zoo']]], expected: [null, [9, ['Depot', 'Museum', 'Zoo']]] },
    { id: 'cap', name: 'Cap on changes', inputDisplay: 'A-B-C on two lines, or a slow direct train', args: [['RoutePlanner', 'fastest', 'fastestWithin'], [[[['A', 'B', 2, 'Red', false], ['B', 'C', 2, 'Blue', false], ['A', 'C', 20, 'Green', false]]], ['A', 'C'], ['A', 'C', 0]]], expected: [null, [9, ['A', 'B', 'C']], [20, ['A', 'C']]] },
    { id: 'oneway', name: 'One-way track', inputDisplay: 'A→B one-way, ask B to A', args: [['RoutePlanner', 'fastest', 'fastest'], [[[['A', 'B', 3, 'Red', true]]], ['A', 'B'], ['B', 'A']]], expected: [null, [3, ['A', 'B']], null] },
    { id: 'same', name: 'Already there', inputDisplay: 'fastest("A","A")', args: [['RoutePlanner', 'fastest'], [[[['A', 'B', 3, 'Red', false]]], ['A', 'A']]], expected: [null, [0, ['A']]] },
    { id: 'unknown', name: 'Unknown station', inputDisplay: 'fastest("A","Q")', args: [['RoutePlanner', 'fastest'], [[[['A', 'B', 3, 'Red', false]]], ['A', 'Q']]], expected: [null, null] },
  ],
  complexity: { bruteForce: 'Exponential: every simple path', optimal: 'O(S log S) over S (station, line) states and their tracks' },
  trace,
};

export default spec;
