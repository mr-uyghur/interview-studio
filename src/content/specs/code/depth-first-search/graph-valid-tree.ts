import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  n: number;
  edges: [number, number][];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'A real tree', input: { n: 6, edges: [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5]] } },
    { label: 'Right count, still wrong', input: { n: 5, edges: [[0, 1], [1, 2], [2, 0], [3, 4]] } },
    { label: 'Too many edges', input: { n: 4, edges: [[0, 1], [1, 2], [2, 3], [3, 0]] } },
  ],
  validate: ({ n, edges }) => {
    const node = (v: number) => Number.isInteger(v) && v >= 0 && v < n;
    if (!Number.isInteger(n) || n < 1 || n > 9) return 'Use 1 to 9 nodes.';
    if (!Array.isArray(edges) || edges.length > 14) return 'Use at most 14 edges.';
    return edges.every((e) => Array.isArray(e) && node(e[0]) && node(e[1])) ? null : 'Each edge is a pair of node numbers below n.';
  },
  frames: ({ n, edges }) => {
    const frames: Frame[] = [];
    const graph: number[][] = Array.from({ length: n }, () => []);
    const stack: number[] = [];
    const seen = new Set<number>();
    let current: number | null = null;

    const show = (title: string, note: string, code: Frame['code'], extra: Partial<Frame> = {}) => {
      const tone = (v: number): Tone => (v === current ? 'active' : stack.includes(v) ? 'compare' : seen.has(v) ? 'done' : 'idle');
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'graph',
            label: 'Graph',
            nodes: Array.from({ length: n }, (_, v) => ({ id: String(v), tone: tone(v) })),
            edges: edges.map(([a, b]) => ({ from: String(a), to: String(b) })),
          },
          { kind: 'stack', label: 'To visit', items: stack.map((v) => ({ id: String(v), value: v })) },
          { kind: 'text', label: 'Seen', value: `{ ${[...seen].join(', ')} }` },
        ],
        vars: { edges: edges.length, 'n - 1': n - 1, seen: seen.size },
        ...extra,
      });
    };

    show('Two questions to answer', `Is it all one piece, and is it free of cycles? The graph has ${n} node${n > 1 ? 's' : ''} and ${edges.length} edge${edges.length === 1 ? '' : 's'}.`, { ts: 'if (edges.length !== n - 1) return false;', py: 'if len(edges) != n - 1:' });
    show(`A tree on ${n} nodes has exactly ${n - 1} edges`, `Here there ${edges.length === 1 ? 'is' : 'are'} ${edges.length}. Check the count before searching anything.`, { ts: 'if (edges.length !== n - 1) return false;', py: 'if len(edges) != n - 1:' });
    if (edges.length !== n - 1) {
      show(
        edges.length > n - 1 ? 'Too many edges: there must be a cycle' : 'Too few edges: it cannot be connected',
        edges.length > n - 1 ? 'After n − 1 edges have joined everything, any extra edge closes a loop.' : 'Each edge joins at most two pieces into one, so n nodes need at least n − 1.',
        { ts: 'if (edges.length !== n - 1) return false;', py: 'return False' },
        { result: false }
      );
      return frames;
    }

    for (const [a, b] of edges) {
      graph[a].push(b);
      graph[b].push(a);
    }
    stack.push(0);
    seen.add(0);
    show('The count fits. Now: is it all one piece?', 'Search from node 0 and see how many nodes it can reach.', { ts: 'const stack = [0];', py: 'stack = [0]' });

    while (stack.length > 0) {
      current = stack.pop()!;
      const added: number[] = [];
      for (const next of graph[current]) {
        if (!seen.has(next)) {
          seen.add(next);
          stack.push(next);
          added.push(next);
        }
      }
      show(
        `Pop ${current}: ${added.length ? `found ${added.join(', ')}` : 'nothing new'}`,
        added.length ? 'Mark them seen as they are pushed, so no node is stacked twice.' : 'Every neighbour is already seen.',
        added.length ? { ts: 'stack.push(next);', py: 'stack.append(nxt)' } : { ts: 'const node = stack.pop()!;', py: 'node = stack.pop()' }
      );
    }
    current = null;
    const ok = seen.size === n;
    show(
      ok ? `All ${n} reached: it is a tree` : `Only ${seen.size} of ${n} reached`,
      ok ? 'Connected with n − 1 edges leaves no edge spare for a cycle.' : 'The missing nodes are cut off. With n − 1 edges, that also means a cycle is hiding somewhere.',
      { ts: 'return seen.size === n;', py: 'return len(seen) == n' },
      { result: ok }
    );
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/depth-first-search/graph-valid-tree',
  title: 'Is This Graph a Tree?',
  entryFnName: 'validTree',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def valid_tree(n: int, edges: list[list[int]]) -> bool:
    """Do these undirected edges make nodes 0..n-1 into one tree?"""
    if len(edges) != n - 1:
        return False

    graph = [[] for _ in range(n)]
    for a, b in edges:
        graph[a].append(b)
        graph[b].append(a)

    stack = [0]
    seen = {0}
    while stack:
        node = stack.pop()
        for nxt in graph[node]:
            if nxt not in seen:
                seen.add(nxt)
                stack.append(nxt)

    return len(seen) == n
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function validTree(n: number, edges: number[][]): boolean {
  if (edges.length !== n - 1) return false;

  const graph: number[][] = Array.from({ length: n }, () => []);
  for (const [a, b] of edges) {
    graph[a].push(b);
    graph[b].push(a);
  }

  const stack = [0];
  const seen = new Set<number>([0]);
  while (stack.length > 0) {
    const node = stack.pop()!;
    for (const next of graph[node]) {
      if (!seen.has(next)) {
        seen.add(next);
        stack.push(next);
      }
    }
  }

  return seen.size === n;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'tree', name: 'A tree', inputDisplay: 'n=6, [[0,1],[0,2],[1,3],[1,4],[2,5]]', args: [6, [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5]]], expected: true },
    { id: 'one', name: 'Single node', inputDisplay: 'n=1, []', args: [1, []], expected: true },
    { id: 'trap', name: 'Right count, cycle and island', inputDisplay: 'n=5, [[0,1],[1,2],[2,0],[3,4]]', args: [5, [[0, 1], [1, 2], [2, 0], [3, 4]]], expected: false },
    { id: 'cycle', name: 'One big loop', inputDisplay: 'n=4, [[0,1],[1,2],[2,3],[3,0]]', args: [4, [[0, 1], [1, 2], [2, 3], [3, 0]]], expected: false },
    { id: 'split', name: 'Two pieces', inputDisplay: 'n=4, [[0,1],[2,3]]', args: [4, [[0, 1], [2, 3]]], expected: false },
    { id: 'lonely', name: 'Two nodes, no edge', inputDisplay: 'n=2, []', args: [2, []], expected: false },
    { id: 'self', name: 'Edge to itself', inputDisplay: 'n=2, [[1,1]]', args: [2, [[1, 1]]], expected: false },
  ],
  complexity: { bruteForce: 'O(n × e) time, O(n) space', optimal: 'O(n) time, O(n) space' },
  trace,
};

export default spec;
