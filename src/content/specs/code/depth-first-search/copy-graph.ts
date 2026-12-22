import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  adj: number[][];
}

/** Nodes on a circle, so originals and copies sit in the same shape. */
const at = (i: number, n: number) => ({
  x: 0.5 + 0.42 * Math.cos((2 * Math.PI * i) / n - (3 * Math.PI) / 4),
  y: 0.5 + 0.42 * Math.sin((2 * Math.PI * i) / n - (3 * Math.PI) / 4),
});

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Square', input: { adj: [[2, 4], [1, 3], [2, 4], [1, 3]] } },
    { label: 'Triangle with a tail', input: { adj: [[2, 3], [1, 3], [1, 2, 4], [3]] } },
    { label: 'One lonely node', input: { adj: [[]] } },
  ],
  validate: ({ adj }) => {
    if (!Array.isArray(adj) || adj.length < 1 || adj.length > 7) return 'Use 1 to 7 nodes.';
    const ok = adj.every((ns, i) => Array.isArray(ns) && new Set(ns).size === ns.length && ns.every((v) => Number.isInteger(v) && v >= 1 && v <= adj.length && v !== i + 1 && Array.isArray(adj[v - 1]) && adj[v - 1].includes(i + 1)));
    if (!ok) return 'Node i+1 lists its neighbours at position i, and every link must appear on both sides.';
    const seen = new Set([1]);
    for (const v of seen) for (const w of adj[v - 1]) seen.add(w);
    return seen.size === adj.length ? null : 'The graph must be connected.';
  },
  frames: ({ adj }) => {
    const frames: Frame[] = [];
    const n = adj.length;
    const copies = new Map<number, number[]>();
    const stack: number[] = [];

    const show = (title: string, note: string, code: Frame['code'], hot: [number, number] | null = null, extra: Partial<Frame> = {}) => {
      const top = stack[stack.length - 1];
      const tone = (v: number): Tone => (v === top ? 'active' : stack.includes(v) ? 'compare' : copies.has(v) ? 'done' : 'idle');
      const originalEdges = adj.flatMap((ns, i) => ns.filter((v) => v > i + 1).map((v) => ({ from: String(i + 1), to: String(v) })));
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'graph',
            label: 'Original',
            nodes: adj.map((_, i) => ({ id: String(i + 1), tone: tone(i + 1), ...at(i, n) })),
            edges: originalEdges,
          },
          {
            kind: 'graph',
            label: 'Copy (arrow = an entry in a neighbour list)',
            nodes: [...copies.keys()].map((v) => ({ id: String(v), label: `${v}′`, tone: hot && hot[0] === v ? ('active' as const) : ('alt' as const), ...at(v - 1, n) })),
            edges: [...copies].flatMap(([v, ns]) => ns.map((w) => ({ from: String(v), to: String(w), directed: true, tone: hot && hot[0] === v && hot[1] === w ? ('active' as const) : ('idle' as const) }))),
          },
          { kind: 'map', label: 'original → copy', entries: [...copies.keys()].map((v) => ({ key: v, value: `${v}′` })) },
          { kind: 'stack', label: 'Call stack', items: stack.map((v) => ({ id: String(v), value: `clone(${v})` })) },
        ],
        ...extra,
      });
    };

    show('Nothing copied yet', 'We are handed node 1 and can reach every other node by following neighbours.', { ts: 'const copies = new Map<GraphNode, GraphNode>();', py: 'copies = {}' });

    const clone = (v: number) => {
      stack.push(v);
      copies.set(v, []);
      show(`Make ${v}′ and record it at once`, `It has no neighbours yet. It goes in the map before we look further, so anyone who leads back to ${v} gets this same object.`, { ts: 'copies.set(original, twin);', py: 'copies[original] = twin' });
      for (const w of adj[v - 1]) {
        const known = copies.has(w);
        if (!known) clone(w);
        copies.get(v)!.push(w);
        show(
          known ? `${v}′ links to the existing ${w}′` : `Back in ${v}: link ${v}′ to ${w}′`,
          known ? `${w} is already in the map, so clone(${w}) returns ${w}′ at once. No second copy and no loop.` : `clone(${w}) handed back ${w}′. Append it to the neighbour list of ${v}′.`,
          { ts: 'twin.neighbors.push(clone(neighbor));', py: 'twin.neighbors.append(clone(neighbor))' },
          [v, w]
        );
      }
      stack.pop();
    };

    clone(1);
    const result = adj.map((_, i) => [...copies.get(i + 1)!]);
    show('Return the copy of node 1', `${n} new node${n > 1 ? 's' : ''}, every link rebuilt, and nothing points back into the original.`, { ts: 'return node ? clone(node) : null;', py: 'return clone(node) if node else None' }, null, { result });
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/depth-first-search/copy-graph',
  title: 'Deep Copy a Graph',
  entryFnName: 'cloneGraph',
  defaultLang: 'python',
  io: { args: ['graph'], returns: 'graph' },
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def clone_graph(node):
    """Return a deep copy of the connected graph that contains node."""
    copies = {}

    def clone(original):
        if original in copies:
            return copies[original]

        twin = GraphNode(original.val)
        copies[original] = twin
        for neighbor in original.neighbors:
            twin.neighbors.append(clone(neighbor))
        return twin

    return clone(node) if node else None
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function cloneGraph(node: GraphNode | null): GraphNode | null {
  const copies = new Map<GraphNode, GraphNode>();

  function clone(original: GraphNode): GraphNode {
    const existing = copies.get(original);
    if (existing) return existing;

    const twin = new GraphNode(original.val);
    copies.set(original, twin);
    for (const neighbor of original.neighbors) {
      twin.neighbors.push(clone(neighbor));
    }
    return twin;
  }

  return node ? clone(node) : null;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'square', name: 'Square', inputDisplay: '[[2,4],[1,3],[2,4],[1,3]]', args: [[[2, 4], [1, 3], [2, 4], [1, 3]]], expected: [[2, 4], [1, 3], [2, 4], [1, 3]] },
    { id: 'empty', name: 'No graph', inputDisplay: '[]', args: [[]], expected: [] },
    { id: 'one', name: 'One node', inputDisplay: '[[]]', args: [[[]]], expected: [[]] },
    { id: 'pair', name: 'Two nodes', inputDisplay: '[[2],[1]]', args: [[[2], [1]]], expected: [[2], [1]] },
    { id: 'tail', name: 'Triangle with a tail', inputDisplay: '[[2,3],[1,3],[1,2,4],[3]]', args: [[[2, 3], [1, 3], [1, 2, 4], [3]]], expected: [[2, 3], [1, 3], [1, 2, 4], [3]] },
    { id: 'full', name: 'Everyone linked', inputDisplay: '[[2,3,4],[1,3,4],[1,2,4],[1,2,3]]', args: [[[2, 3, 4], [1, 3, 4], [1, 2, 4], [1, 2, 3]]], expected: [[2, 3, 4], [1, 3, 4], [1, 2, 4], [1, 2, 3]] },
  ],
  complexity: { bruteForce: 'O(v·e) time (twins found by scanning a list), O(v + e) space', optimal: 'O(v + e) time, O(v) extra space' },
  trace,
};

export default spec;
