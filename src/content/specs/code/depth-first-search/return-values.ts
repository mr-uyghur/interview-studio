import type { CodingSpec } from '@/content/specs/types';
import { treeFromLevels, treePanel } from '@/visuals/algo/build';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  root: (number | null)[];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Seven nodes', input: { root: [6, 2, 9, 4, null, 7, 1] } },
    { label: 'A chain has one leaf', input: { root: [5, 4, null, 3, null, 2] } },
    { label: 'Root alone', input: { root: [8] } },
  ],
  validate: ({ root }) =>
    !Array.isArray(root) || root.filter((v) => v !== null).length > 15 || root.length > 31
      ? 'Use a level-order array with at most 15 nodes.'
      : root.some((v) => v !== null && !Number.isInteger(v))
        ? 'Values must be whole numbers or null.'
        : null,
  frames: ({ root }) => {
    const frames: Frame[] = [];
    const tree = treeFromLevels(root);
    const byId = new Map(tree.nodes.map((n) => [n.id, n]));
    const stack: string[] = [];
    const tones: Record<string, Tone> = {};
    const badges: Record<string, string> = {};

    const show = (title: string, note: string, code: Frame['code'], result?: number) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          treePanel(tree, { label: 'Badge = what the node returned', tones: { ...tones }, badges: { ...badges } }),
          {
            kind: 'stack',
            label: 'Call stack',
            items: stack.map((id, i) => ({ id, value: `count(${byId.get(id)!.value})`, tone: i === stack.length - 1 ? 'active' : 'idle' })),
          },
        ],
        ...(result === undefined ? {} : { result }),
      });
    };

    show('Ask the root', 'The question is the same at every node: how many leaves are in your subtree?', { ts: 'if (root === null) return 0;', py: 'if root is None:' });

    const count = (id: string | null): number => {
      if (id === null) return 0;
      const node = byId.get(id)!;
      const isLeaf = node.left === null && node.right === null;
      stack.push(id);
      tones[id] = 'active';
      let total = 1;
      if (isLeaf) {
        show(`${node.value} has no children`, 'A leaf can answer without asking anyone.', { ts: 'if (root.left === null && root.right === null) return 1;', py: 'if root.left is None and root.right is None:' });
      } else {
        show(`${node.value} waits for its children`, 'It cannot answer yet. Its frame pauses while the calls below run.', { ts: 'const left = countLeaves(root.left);', py: 'left = count_leaves(root.left)' });
        tones[id] = 'compare';
        const left = count(node.left);
        const right = count(node.right);
        total = left + right;
        tones[id] = 'active';
        badges[id] = String(total);
        show(`${node.value} adds ${left} + ${right}`, 'Both answers have arrived. A missing child answered 0.', { ts: 'return left + right;', py: 'return left + right' });
      }
      badges[id] = String(total);
      tones[id] = 'done';
      stack.pop();
      if (isLeaf) show(`${node.value} returns 1`, 'The number travels up to whoever called.', { ts: 'if (root.left === null && root.right === null) return 1;', py: 'return 1' });
      return total;
    };
    const total = count(tree.root);
    show(`The tree has ${total} ${total === 1 ? 'leaf' : 'leaves'}`, 'The value returned by the root call is the answer.', { ts: 'return left + right;', py: 'return left + right' }, total);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/depth-first-search/return-values',
  title: 'Count the Leaves',
  entryFnName: 'countLeaves',
  defaultLang: 'python',
  io: { args: ['tree'] },
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def count_leaves(root):
    """Number of nodes with no children."""
    if root is None:
        return 0
    if root.left is None and root.right is None:
        return 1

    left = count_leaves(root.left)
    right = count_leaves(root.right)
    return left + right
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function countLeaves(root: TreeNode | null): number {
  if (root === null) return 0;
  if (root.left === null && root.right === null) return 1;

  const left = countLeaves(root.left);
  const right = countLeaves(root.right);
  return left + right;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'seven', name: 'Seven nodes', inputDisplay: '[6,2,9,4,null,7,1]', args: [[6, 2, 9, 4, null, 7, 1]], expected: 3 },
    { id: 'empty', name: 'Empty tree', inputDisplay: '[]', args: [[]], expected: 0 },
    { id: 'one', name: 'Root is a leaf', inputDisplay: '[8]', args: [[8]], expected: 1 },
    { id: 'chain', name: 'Chain', inputDisplay: '[5,4,null,3]', args: [[5, 4, null, 3]], expected: 1 },
    { id: 'full', name: 'Full tree', inputDisplay: '[1,2,3,4,5,6,7]', args: [[1, 2, 3, 4, 5, 6, 7]], expected: 4 },
    { id: 'one-child', name: 'One-child node is not a leaf', inputDisplay: '[1,null,2]', args: [[1, null, 2]], expected: 1 },
  ],
  complexity: { bruteForce: 'O(n) time, O(h) space', optimal: 'O(n) time, O(h) space' },
  trace,
};

export default spec;
