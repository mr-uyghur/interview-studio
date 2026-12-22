import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace } from '@/visuals/algo/types';
import { levelFrames, validateTree, type TreeInput } from './fundamentals';

const trace: AlgoTrace<TreeInput> = {
  presets: [
    { label: 'A hole in the middle', input: { tree: [1, 2, 3, 4, null, null, 5, 6, null, null, 7] } },
    { label: 'Only right children', input: { tree: [1, null, 2, null, 3] } },
    { label: 'Widest in the middle', input: { tree: [1, 2, 3, 4, 5, null, 6, 7] } },
  ],
  validate: validateTree,
  frames: ({ tree }) => {
    // Position of every node, renumbered so each level's leftmost node is 0.
    const pos: Record<string, number> = { n0: 0 };
    const shown: Record<string, string> = { n0: '0' };
    let first = 0;
    let width = 0;
    let best = 0;
    let open = true;
    return levelFrames(tree, {
      itemText: (node) => `${node.value} @${pos[node.id]}`,
      badges: () => shown,
      visit: ({ node, i }) => {
        if (i === 0) {
          first = pos[node.id];
          open = true;
        }
        const p = pos[node.id] - first;
        width = p + 1;
        shown[node.id] = String(p);
        const kids: string[] = [];
        for (const [child, q] of [[node.left, 2 * p], [node.right, 2 * p + 1]] as const) {
          if (!child) continue;
          pos[child] = q;
          shown[child] = String(q);
          kids.push(`${tree[Number(child.slice(1))]} at ${q}`);
        }
        return {
          title: i === 0 ? `Leftmost ${node.value} becomes position 0` : `${node.value} sits at position ${p}`,
          note: `${i === 0 ? `Subtract ${first} from every position on this level.` : `Span so far: ${width} slots, holes included.`} ${kids.length ? `Queued: ${kids.join(', ')}.` : 'No children.'}`,
          code: { ts: 'const pos = p - first;', py: 'pos = p - first' },
        };
      },
      endLevel: (level) => {
        const record = width > best;
        best = Math.max(best, width);
        open = false;
        return {
          title: record ? `Level ${level}: width ${width}, new widest` : `Level ${level}: width ${width}, best stays ${best}`,
          note: 'The last node popped is the rightmost, so its position plus 1 is the width.',
          code: { ts: 'best = Math.max(best, width);', py: 'best = max(best, width)' },
        };
      },
      vars: () => (open ? { width, best } : { best }),
      output: () => `best = ${best}`,
      finish: () => ({
        title: `The widest level spans ${best}`,
        note: 'Missing nodes between the two ends were counted through the positions, without ever being queued.',
        code: { ts: 'return best;', py: 'return best' },
        result: best,
      }),
    }).map((f, i) =>
      // The root enters the queue together with its position.
      i === 0 ? { ...f, code: { ts: 'const queue = new Deque<[TreeNode, number]>([[root, 0]]);', py: 'queue = deque([(root, 0)])' } } : f
    );
  },
};

const spec: CodingSpec = {
  id: 'code/breadth-first-search/maximum-width-of-binary-tree',
  title: 'Maximum Width of Binary Tree',
  entryFnName: 'maxWidth',
  defaultLang: 'python',
  io: { args: ['tree'] },
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def max_width(root: TreeNode | None) -> int:
    """Widest span of any level, counting the holes between its ends."""
    if not root:
        return 0
    queue = deque([(root, 0)])
    best = 0

    while queue:
        size = len(queue)
        first = queue[0][1]
        width = 0
        for _ in range(size):
            node, p = queue.popleft()
            pos = p - first
            width = pos + 1
            if node.left:
                queue.append((node.left, 2 * pos))
            if node.right:
                queue.append((node.right, 2 * pos + 1))
        best = max(best, width)

    return best
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function maxWidth(root: TreeNode | null): number {
  if (!root) return 0;
  const queue = new Deque<[TreeNode, number]>([[root, 0]]);
  let best = 0;

  while (queue.size > 0) {
    const size = queue.size;
    const first = queue.peekFront()![1];
    let width = 0;
    for (let i = 0; i < size; i++) {
      const [node, p] = queue.popFront()!;
      const pos = p - first;
      width = pos + 1;
      if (node.left) queue.pushBack([node.left, 2 * pos]);
      if (node.right) queue.pushBack([node.right, 2 * pos + 1]);
    }
    best = Math.max(best, width);
  }

  return best;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'hole', name: 'A hole in the middle', inputDisplay: '[1,2,3,4,null,null,5,6,null,null,7]', args: [[1, 2, 3, 4, null, null, 5, 6, null, null, 7]], expected: 8 },
    { id: 'empty', name: 'Empty tree', inputDisplay: '[]', args: [[]], expected: 0 },
    { id: 'one', name: 'One node', inputDisplay: '[1]', args: [[1]], expected: 1 },
    { id: 'right', name: 'Only right children', inputDisplay: '[1,null,2,null,3]', args: [[1, null, 2, null, 3]], expected: 1 },
    { id: 'middle', name: 'Widest in the middle', inputDisplay: '[1,2,3,4,5,null,6,7]', args: [[1, 2, 3, 4, 5, null, 6, 7]], expected: 4 },
    { id: 'ends', name: 'Two far ends only', inputDisplay: '[1,2,3,4,null,null,5]', args: [[1, 2, 3, 4, null, null, 5]], expected: 4 },
  ],
  complexity: { bruteForce: 'O(2^h) time if every hole is queued as a placeholder', optimal: 'O(n) time, O(n) space' },
  trace,
};

export default spec;
