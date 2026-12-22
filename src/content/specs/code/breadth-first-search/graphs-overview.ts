import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  n: number;
  edges: [number, number][];
  start: number;
  target: number;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Two ways round', input: { n: 7, edges: [[0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 5], [5, 6], [2, 3]], start: 0, target: 5 } },
    { label: 'Target unreachable', input: { n: 5, edges: [[0, 1], [1, 2], [3, 4]], start: 0, target: 4 } },
    { label: 'Already there', input: { n: 3, edges: [[0, 1], [1, 2]], start: 1, target: 1 } },
  ],
  validate: ({ n, edges, start, target }) => {
    const node = (v: number) => Number.isInteger(v) && v >= 0 && v < n;
    if (!Number.isInteger(n) || n < 1 || n > 10) return 'Use 1 to 10 nodes.';
    if (!Array.isArray(edges) || edges.length > 16) return 'Use at most 16 edges.';
    if (!edges.every((e) => Array.isArray(e) && node(e[0]) && node(e[1]))) return 'Each edge is a pair of node numbers below n.';
    return node(start) && node(target) ? null : 'Start and target must be node numbers below n.';
  },
  frames: ({ n, edges, start, target }) => {
    const frames: Frame[] = [];
    const graph: number[][] = Array.from({ length: n }, () => []);
    for (const [a, b] of edges) {
      graph[a].push(b);
      graph[b].push(a);
    }
    const queue = [start];
    const dist = new Map([[start, 0]]);
    const done = new Set<number>();
    let steps = 0;
    let left = 1;
    let current: number | null = null;

    const show = (title: string, note: string, code: Frame['code'], extra: Partial<Frame> = {}) => {
      const tone = (v: number): Tone => {
        if (v === current) return 'active';
        const at = queue.indexOf(v);
        if (at >= 0) return at < left ? 'alt' : 'compare';
        return done.has(v) ? 'done' : 'idle';
      };
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'graph',
            label: `Graph (badge = distance, looking for ${target})`,
            nodes: Array.from({ length: n }, (_, v) => ({ id: String(v), tone: tone(v), badge: dist.has(v) ? String(dist.get(v)) : undefined })),
            edges: edges.map(([a, b]) => ({ from: String(a), to: String(b) })),
          },
          {
            kind: 'queue',
            label: `Queue · level ${steps}: ${left} left, ${queue.length - left} for level ${steps + 1}`,
            items: queue.map((v, i) => ({ id: String(v), value: v, tone: i < left ? ('alt' as const) : ('compare' as const) })),
          },
          { kind: 'text', label: 'Seen', value: `{ ${[...dist.keys()].join(', ')} }` },
        ],
        vars: { level: steps },
        ...extra,
      });
    };

    show(`Start at node ${start}`, 'It is 0 edges from itself. Mark it seen as it enters the queue.', { ts: 'const seen = new Set<number>([start]);', py: 'seen = {start}' });

    while (queue.length > 0) {
      const size = queue.length;
      left = size;
      current = null;
      show(`Level ${steps}: ${size} node${size > 1 ? 's' : ''} at distance ${steps}`, 'Pop exactly this many. Anything added meanwhile is one edge further.', {
        ts: 'for (let i = queue.size; i > 0; i--) {',
        py: 'for _ in range(len(queue)):',
      });
      for (let i = 0; i < size; i++) {
        const node = queue.shift()!;
        left--;
        current = node;
        if (node === target) {
          show(`Popped ${node}: that is the target`, steps ? `Every node closer than ${steps} was popped before it, so no shorter route exists.` : 'It is the start itself, so no edge is needed.', { ts: 'if (node === target) return steps;', py: 'return steps' }, { result: steps });
          return frames;
        }
        const added: number[] = [];
        const skipped: number[] = [];
        for (const next of graph[node]) {
          if (dist.has(next)) {
            skipped.push(next);
            continue;
          }
          dist.set(next, steps + 1);
          queue.push(next);
          added.push(next);
        }
        show(
          `Expand ${node}: ${added.length ? `add ${added.join(', ')}` : 'nothing new'}`,
          `${skipped.length ? `Skip ${skipped.join(', ')}: already seen at an equal or shorter distance. ` : ''}${added.length ? `${added.join(', ')} get distance ${steps + 1}.` : ''}` || 'This node has no neighbours.',
          added.length ? { ts: 'queue.pushBack(next);', py: 'queue.append(nxt)' } : { ts: 'if (!seen.has(next)) {', py: 'if nxt not in seen:' }
        );
        done.add(node);
      }
      steps++;
    }
    current = null;
    left = 0;
    show('The queue ran dry', `Every node reachable from ${start} was visited and ${target} was not among them.`, { ts: 'return -1;', py: 'return -1' }, { result: -1 });
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/breadth-first-search/graphs-overview',
  title: 'Shortest Path in an Unweighted Graph',
  entryFnName: 'shortestPath',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def shortest_path(n: int, edges: list[list[int]], start: int, target: int) -> int:
    """Fewest edges from start to target in an undirected graph, or -1."""
    graph = [[] for _ in range(n)]
    for a, b in edges:
        graph[a].append(b)
        graph[b].append(a)

    queue = deque([start])
    seen = {start}
    steps = 0

    while queue:
        for _ in range(len(queue)):
            node = queue.popleft()
            if node == target:
                return steps
            for nxt in graph[node]:
                if nxt not in seen:
                    seen.add(nxt)
                    queue.append(nxt)
        steps += 1

    return -1
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function shortestPath(n: number, edges: number[][], start: number, target: number): number {
  const graph: number[][] = Array.from({ length: n }, () => []);
  for (const [a, b] of edges) {
    graph[a].push(b);
    graph[b].push(a);
  }

  const queue = new Deque<number>([start]);
  const seen = new Set<number>([start]);
  let steps = 0;

  while (queue.size > 0) {
    for (let i = queue.size; i > 0; i--) {
      const node = queue.popFront()!;
      if (node === target) return steps;
      for (const next of graph[node]) {
        if (!seen.has(next)) {
          seen.add(next);
          queue.pushBack(next);
        }
      }
    }
    steps++;
  }

  return -1;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'two-ways', name: 'Two ways round', inputDisplay: 'n=7, 0 → 5', args: [7, [[0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 5], [5, 6], [2, 3]], 0, 5], expected: 3 },
    { id: 'split', name: 'Unreachable', inputDisplay: 'n=5, 0 → 4', args: [5, [[0, 1], [1, 2], [3, 4]], 0, 4], expected: -1 },
    { id: 'same', name: 'Start is target', inputDisplay: 'n=1, 0 → 0', args: [1, [], 0, 0], expected: 0 },
    { id: 'cycle', name: 'Cycle', inputDisplay: 'n=5 ring, 0 → 3', args: [5, [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]], 0, 3], expected: 2 },
    { id: 'dupes', name: 'Repeated edges and a self loop', inputDisplay: 'n=3, 0 → 2', args: [3, [[0, 1], [0, 1], [1, 1], [1, 2]], 0, 2], expected: 2 },
  ],
  complexity: { bruteForce: 'Exponential time: try every path with DFS', optimal: 'O(V + E) time, O(V + E) space' },
  trace,
};

export default spec;
