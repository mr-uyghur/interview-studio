import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  n: number;
  edges: [number, number][];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Three groups', input: { n: 7, edges: [[0, 1], [1, 2], [2, 0], [3, 4], [1, 5]] } },
    { label: 'One long chain', input: { n: 5, edges: [[3, 4], [0, 1], [2, 3], [1, 2]] } },
    { label: 'No edges at all', input: { n: 3, edges: [] } },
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
    const groupOf = new Map<number, number>();
    const stack: number[] = [];
    let groups = 0;
    let built = 0;

    const show = (title: string, note: string, code: Frame['code'], extra: Partial<Frame> = {}) => {
      const top = stack[stack.length - 1];
      const tone = (v: number): Tone => (v === top ? 'active' : stack.includes(v) ? 'compare' : groupOf.has(v) ? 'done' : 'idle');
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'graph',
            label: 'Graph (badge = group number)',
            nodes: Array.from({ length: n }, (_, v) => ({ id: String(v), tone: tone(v), badge: groupOf.has(v) ? `#${groupOf.get(v)}` : undefined })),
            edges: edges.slice(0, built).map(([a, b]) => ({ from: String(a), to: String(b) })),
          },
          {
            kind: 'map',
            label: 'Adjacency list',
            entries: graph.map((ns, v) => ({ key: v, value: `[${ns.join(', ')}]`, tone: v === top ? ('active' as const) : undefined })),
          },
          { kind: 'stack', label: 'Call stack', items: stack.map((v) => ({ id: String(v), value: `dfs(${v})` })) },
        ],
        vars: { groups },
        ...extra,
      });
    };

    show('Every node gets an empty list', `Start with all ${n} nodes, so a node with no edges still exists.`, { ts: 'const graph: number[][] = Array.from({ length: n }, () => []);', py: 'graph = [[] for _ in range(n)]' });
    for (const [a, b] of edges) {
      graph[a].push(b);
      graph[b].push(a);
      built++;
      show(`Edge ${a} and ${b}: write it twice`, `${b} goes in ${a}'s list and ${a} goes in ${b}'s. The edge can be walked both ways.`, { ts: 'graph[b].push(a);', py: 'graph[b].append(a)' });
    }

    const dfs = (node: number) => {
      stack.push(node);
      groupOf.set(node, groups);
      const fresh = graph[node].filter((v) => !groupOf.has(v));
      show(
        `Enter ${node}, mark it seen`,
        fresh.length ? `It belongs to group ${groups}. Unseen neighbours right now: ${fresh.join(', ')}.` : `It belongs to group ${groups}. No unseen neighbour, so this call returns.`,
        { ts: 'seen.add(node);', py: 'seen.add(node)' }
      );
      for (const next of graph[node]) if (!groupOf.has(next)) dfs(next);
      stack.pop();
    };

    for (let node = 0; node < n; node++) {
      if (groupOf.has(node)) continue;
      groups++;
      show(`${node} is still unseen: group ${groups}`, 'No earlier search reached it, so it cannot belong to an earlier group. Start a new search here.', { ts: 'groups++;', py: 'groups += 1' });
      dfs(node);
    }
    show(`${groups} group${groups > 1 ? 's' : ''}`, 'Every node is seen. Each search we started swallowed exactly one connected group.', { ts: 'return groups;', py: 'return groups' }, { result: groups });
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/depth-first-search/adjacency-list',
  title: 'Count Connected Groups',
  entryFnName: 'countComponents',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def count_components(n: int, edges: list[list[int]]) -> int:
    """How many connected groups nodes 0..n-1 form."""
    graph = [[] for _ in range(n)]
    for a, b in edges:
        graph[a].append(b)
        graph[b].append(a)

    seen = set()

    def dfs(node: int) -> None:
        seen.add(node)
        for nxt in graph[node]:
            if nxt not in seen:
                dfs(nxt)

    groups = 0
    for node in range(n):
        if node not in seen:
            groups += 1
            dfs(node)

    return groups
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function countComponents(n: number, edges: number[][]): number {
  const graph: number[][] = Array.from({ length: n }, () => []);
  for (const [a, b] of edges) {
    graph[a].push(b);
    graph[b].push(a);
  }

  const seen = new Set<number>();

  function dfs(node: number): void {
    seen.add(node);
    for (const next of graph[node]) {
      if (!seen.has(next)) dfs(next);
    }
  }

  let groups = 0;
  for (let node = 0; node < n; node++) {
    if (!seen.has(node)) {
      groups++;
      dfs(node);
    }
  }

  return groups;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'three', name: 'Three groups', inputDisplay: 'n=7, [[0,1],[1,2],[2,0],[3,4],[1,5]]', args: [7, [[0, 1], [1, 2], [2, 0], [3, 4], [1, 5]]], expected: 3 },
    { id: 'one', name: 'One node', inputDisplay: 'n=1, []', args: [1, []], expected: 1 },
    { id: 'none', name: 'No edges', inputDisplay: 'n=3, []', args: [3, []], expected: 3 },
    { id: 'chain', name: 'Chain, edges shuffled', inputDisplay: 'n=5, [[3,4],[0,1],[2,3],[1,2]]', args: [5, [[3, 4], [0, 1], [2, 3], [1, 2]]], expected: 1 },
    { id: 'repeat', name: 'Repeated edge', inputDisplay: 'n=4, [[0,1],[1,0],[2,3]]', args: [4, [[0, 1], [1, 0], [2, 3]]], expected: 2 },
    { id: 'self', name: 'Edge to itself', inputDisplay: 'n=2, [[1,1]]', args: [2, [[1, 1]]], expected: 2 },
  ],
  complexity: { bruteForce: 'O(n × e) time, O(n) space', optimal: 'O(n + e) time, O(n + e) space' },
  trace,
};

export default spec;
