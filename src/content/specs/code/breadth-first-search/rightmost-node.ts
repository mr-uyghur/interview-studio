import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace } from '@/visuals/algo/types';
import { childText, levelFrames, validateTree, type TreeInput } from './fundamentals';

const trace: AlgoTrace<TreeInput> = {
  presets: [
    { label: 'Deepest node is on the left', input: { tree: [2, 7, 4, 9, null, null, 5, 1] } },
    { label: 'Full tree', input: { tree: [1, 2, 3, 4, 5, 6, 7] } },
    { label: 'Only left children', input: { tree: [8, 6, null, 3] } },
  ],
  validate: validateTree,
  frames: ({ tree }) => {
    const view: number[] = [];
    return levelFrames(tree, {
      visit: ({ node, value, i, size }) => {
        const last = i === size - 1;
        if (last) view.push(value);
        return {
          title: last ? `${value} is pop ${i + 1} of ${size}: keep it` : `${value} is pop ${i + 1} of ${size}: skip it`,
          note: `${last ? 'Children join left to right, so the last one out is the furthest right.' : 'Something further right is still waiting in this level.'} ${childText(node, tree)}`,
          code: last
            ? { ts: 'if (i === size - 1) view.push(node.val);', py: 'view.append(node.val)' }
            : { ts: 'if (i === size - 1) view.push(node.val);', py: 'if i == size - 1:' },
        };
      },
      endLevel: (level) => ({
        title: `Level ${level} is finished`,
        note: 'Exactly one value was taken from it, even if it came from deep in a left subtree.',
        code: { ts: 'for (let i = 0; i < size; i++) {', py: 'for i in range(size):' },
      }),
      output: () => `view = [${view.join(', ')}]`,
      finish: () => ({
        title: 'One value per level',
        note: 'This is what you would see looking at the tree from the right.',
        code: { ts: 'return view;', py: 'return view@@2' },
        result: view,
      }),
    });
  },
};

const spec: CodingSpec = {
  id: 'code/breadth-first-search/rightmost-node',
  title: 'Rightmost Node of Each Level',
  entryFnName: 'rightmostNode',
  defaultLang: 'python',
  io: { args: ['tree'] },
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def rightmost_node(root: TreeNode | None) -> list[int]:
    """The last value of every level, top to bottom."""
    view = []
    if not root:
        return view
    queue = deque([root])

    while queue:
        size = len(queue)
        for i in range(size):
            node = queue.popleft()
            if i == size - 1:
                view.append(node.val)
            if node.left:
                queue.append(node.left)
            if node.right:
                queue.append(node.right)

    return view
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function rightmostNode(root: TreeNode | null): number[] {
  const view: number[] = [];
  if (!root) return view;
  const queue = new Deque<TreeNode>([root]);

  while (queue.size > 0) {
    const size = queue.size;
    for (let i = 0; i < size; i++) {
      const node = queue.popFront()!;
      if (i === size - 1) view.push(node.val);
      if (node.left) queue.pushBack(node.left);
      if (node.right) queue.pushBack(node.right);
    }
  }

  return view;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'deep-left', name: 'Deepest node on the left', inputDisplay: '[2,7,4,9,null,null,5,1]', args: [[2, 7, 4, 9, null, null, 5, 1]], expected: [2, 4, 5, 1] },
    { id: 'empty', name: 'Empty tree', inputDisplay: '[]', args: [[]], expected: [] },
    { id: 'one', name: 'One node', inputDisplay: '[5]', args: [[5]], expected: [5] },
    { id: 'left', name: 'Only left children', inputDisplay: '[8,6,null,3]', args: [[8, 6, null, 3]], expected: [8, 6, 3] },
    { id: 'full', name: 'Full tree', inputDisplay: '[1,2,3,4,5,6,7]', args: [[1, 2, 3, 4, 5, 6, 7]], expected: [1, 3, 7] },
  ],
  complexity: { bruteForce: 'O(n·h) time: one walk per level', optimal: 'O(n) time, O(n) space' },
  trace,
};

export default spec;
