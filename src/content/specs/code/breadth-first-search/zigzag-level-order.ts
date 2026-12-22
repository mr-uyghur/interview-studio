import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace } from '@/visuals/algo/types';
import { childText, levelFrames, validateTree, type TreeInput } from './fundamentals';

const trace: AlgoTrace<TreeInput> = {
  presets: [
    { label: 'Three levels', input: { tree: [1, 2, 3, 4, 5, 6, 7] } },
    { label: 'Gaps in the tree', input: { tree: [9, 4, 8, null, 3, 6, null, 2] } },
    { label: 'One node', input: { tree: [5] } },
  ],
  validate: validateTree,
  frames: ({ tree }) => {
    const out: number[][] = [];
    let row: (number | null)[] = [];
    let leftToRight = true;
    const text = () => `[${row.map((v) => v ?? '_').join(', ')}]`;
    return levelFrames(tree, {
      visit: ({ node, value, i, size }) => {
        if (i === 0) row = new Array<number | null>(size).fill(null);
        const slot = leftToRight ? i : size - 1 - i;
        row[slot] = value;
        return {
          title: `Pop ${value}, write it into slot ${slot}`,
          note: `This level reads ${leftToRight ? 'left to right' : 'right to left'}. The pop order never changes, only the slot. ${childText(node, tree)}`,
          code: { ts: 'row[leftToRight ? i : size - 1 - i] = node.val;', py: 'row[i if left_to_right else size - 1 - i] = node.val' },
        };
      },
      endLevel: (level) => {
        out.push(row as number[]);
        const finished = text();
        row = [];
        leftToRight = !leftToRight;
        return {
          title: `Level ${level} is ${finished}. Flip the direction`,
          note: `The next level will be written ${leftToRight ? 'left to right' : 'right to left'}.`,
          code: { ts: 'leftToRight = !leftToRight;', py: 'left_to_right = not left_to_right' },
        };
      },
      vars: () => ({ direction: leftToRight ? 'left to right' : 'right to left' }),
      output: () => `${JSON.stringify(out)}${row.length ? `  row ${text()}` : ''}`,
      finish: () => ({
        title: 'All levels written',
        note: 'The traversal was plain BFS throughout. Only the writing position alternated.',
        code: { ts: 'return result;', py: 'return result@@2' },
        result: out,
      }),
    });
  },
};

const spec: CodingSpec = {
  id: 'code/breadth-first-search/zigzag-level-order',
  title: 'Zigzag Level Order',
  entryFnName: 'zigzagLevelOrder',
  defaultLang: 'python',
  io: { args: ['tree'] },
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def zigzag_level_order(root: TreeNode | None) -> list[list[int]]:
    """Levels top to bottom, alternating reading direction."""
    result = []
    if not root:
        return result
    queue = deque([root])
    left_to_right = True

    while queue:
        size = len(queue)
        row = [0] * size
        for i in range(size):
            node = queue.popleft()
            row[i if left_to_right else size - 1 - i] = node.val
            if node.left:
                queue.append(node.left)
            if node.right:
                queue.append(node.right)
        result.append(row)
        left_to_right = not left_to_right

    return result
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function zigzagLevelOrder(root: TreeNode | null): number[][] {
  const result: number[][] = [];
  if (!root) return result;
  const queue = new Deque<TreeNode>([root]);
  let leftToRight = true;

  while (queue.size > 0) {
    const size = queue.size;
    const row = new Array<number>(size);
    for (let i = 0; i < size; i++) {
      const node = queue.popFront()!;
      row[leftToRight ? i : size - 1 - i] = node.val;
      if (node.left) queue.pushBack(node.left);
      if (node.right) queue.pushBack(node.right);
    }
    result.push(row);
    leftToRight = !leftToRight;
  }

  return result;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'full', name: 'Three levels', inputDisplay: '[1,2,3,4,5,6,7]', args: [[1, 2, 3, 4, 5, 6, 7]], expected: [[1], [3, 2], [4, 5, 6, 7]] },
    { id: 'empty', name: 'Empty tree', inputDisplay: '[]', args: [[]], expected: [] },
    { id: 'one', name: 'One node', inputDisplay: '[5]', args: [[5]], expected: [[5]] },
    { id: 'gaps', name: 'Gaps in the tree', inputDisplay: '[9,4,8,null,3,6,null,2]', args: [[9, 4, 8, null, 3, 6, null, 2]], expected: [[9], [8, 4], [3, 6], [2]] },
    { id: 'four', name: 'Fourth level is reversed', inputDisplay: '[1,2,3,4,null,null,5,6,7,8,9]', args: [[1, 2, 3, 4, null, null, 5, 6, 7, 8, 9]], expected: [[1], [3, 2], [4, 5], [9, 8, 7, 6]] },
  ],
  complexity: { bruteForce: 'O(n²) time if each value is inserted at the front of an array', optimal: 'O(n) time, O(n) space' },
  trace,
};

export default spec;
