import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace } from '@/visuals/algo/types';
import { childText, levelFrames, validateTree, type TreeInput } from './fundamentals';

const trace: AlgoTrace<TreeInput> = {
  presets: [
    { label: 'Mixed signs', input: { tree: [6, 4, 9, 2, -5, null, 3] } },
    { label: 'A level that sums to zero', input: { tree: [1, -2, 2] } },
    { label: 'Left chain', input: { tree: [7, 5, null, 3] } },
  ],
  validate: validateTree,
  frames: ({ tree }) => {
    const sums: number[] = [];
    let total = 0;
    let open = true;
    return levelFrames(tree, {
      visit: ({ node, value, i }) => {
        if (i === 0) {
          total = 0;
          open = true;
        }
        total += value;
        return {
          title: `Pop ${value}: this level's total is ${total}`,
          note: `The total restarts at every level, so it only ever mixes nodes of one depth. ${childText(node, tree)}`,
          code: { ts: 'total += node.val;', py: 'total += node.val' },
        };
      },
      endLevel: (level) => {
        sums.push(total);
        open = false;
        return {
          title: `Level ${level} sums to ${total}`,
          note: 'All counted pops are done, so no other node at this depth exists. The total is final.',
          code: { ts: 'sums.push(total);', py: 'sums.append(total)' },
        };
      },
      vars: () => (open ? { total } : {}),
      output: () => `sums = [${sums.join(', ')}]`,
      finish: () => ({
        title: 'Every level is summed',
        note: 'The queue is empty, so there is no deeper level.',
        code: { ts: 'return sums;', py: 'return sums@@2' },
        result: sums,
      }),
    });
  },
};

const spec: CodingSpec = {
  id: 'code/breadth-first-search/level-order-sum',
  title: 'Level Order Sum',
  entryFnName: 'levelSum',
  defaultLang: 'python',
  io: { args: ['tree'] },
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def level_sum(root: TreeNode | None) -> list[int]:
    """Total of the node values at each depth."""
    sums = []
    if not root:
        return sums
    queue = deque([root])

    while queue:
        size = len(queue)
        total = 0
        for _ in range(size):
            node = queue.popleft()
            total += node.val
            if node.left:
                queue.append(node.left)
            if node.right:
                queue.append(node.right)
        sums.append(total)

    return sums
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function levelSum(root: TreeNode | null): number[] {
  const sums: number[] = [];
  if (!root) return sums;
  const queue = new Deque<TreeNode>([root]);

  while (queue.size > 0) {
    const size = queue.size;
    let total = 0;
    for (let i = 0; i < size; i++) {
      const node = queue.popFront()!;
      total += node.val;
      if (node.left) queue.pushBack(node.left);
      if (node.right) queue.pushBack(node.right);
    }
    sums.push(total);
  }

  return sums;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'mixed', name: 'Mixed signs', inputDisplay: '[6,4,9,2,-5,null,3]', args: [[6, 4, 9, 2, -5, null, 3]], expected: [6, 13, 0] },
    { id: 'empty', name: 'Empty tree', inputDisplay: '[]', args: [[]], expected: [] },
    { id: 'one', name: 'One node', inputDisplay: '[-3]', args: [[-3]], expected: [-3] },
    { id: 'zero', name: 'A level cancels out', inputDisplay: '[1,-2,2]', args: [[1, -2, 2]], expected: [1, 0] },
    { id: 'chain', name: 'Left chain', inputDisplay: '[7,5,null,3]', args: [[7, 5, null, 3]], expected: [7, 5, 3] },
  ],
  complexity: { bruteForce: 'O(n·h) time: one walk per level', optimal: 'O(n) time, O(n) space' },
  trace,
};

export default spec;
