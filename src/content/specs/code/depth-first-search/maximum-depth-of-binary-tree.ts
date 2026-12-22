import type { CodingSpec } from '@/content/specs/types';
import { treeFromLevels, treePanel } from '@/visuals/algo/build';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  root: (number | null)[];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Deeper on the right', input: { root: [12, 7, 3, null, null, 8, 5, null, 6] } },
    { label: 'A chain', input: { root: [1, 2, null, 3, null, 4] } },
    { label: 'Root alone', input: { root: [9] } },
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
          treePanel(tree, { label: 'Badge = returned depth', tones: { ...tones }, badges: { ...badges } }),
          {
            kind: 'stack',
            label: 'Call stack',
            items: stack.map((id, i) => ({ id, value: `depth(${byId.get(id)!.value})`, tone: i === stack.length - 1 ? 'active' : 'idle' })),
          },
        ],
        vars: { framesOnStack: stack.length },
        ...(result === undefined ? {} : { result }),
      });
    };

    show('Ask the root for its depth', 'It will ask its children first.', { ts: 'if (root === null) return 0;', py: 'if root is None:' });

    const depth = (id: string | null): number => {
      if (id === null) return 0;
      const node = byId.get(id)!;
      stack.push(id);
      tones[id] = 'active';
      show(`Enter ${node.value}`, 'No number for this node yet: it depends on what is below.', { ts: 'const left = maxDepth(root.left);', py: 'left = max_depth(root.left)' });
      tones[id] = 'compare';
      const left = depth(node.left);
      const right = depth(node.right);
      const d = 1 + Math.max(left, right);
      badges[id] = String(d);
      tones[id] = 'done';
      stack.pop();
      show(
        `${node.value} returns 1 + max(${left}, ${right}) = ${d}`,
        node.left || node.right ? 'Keep the deeper side and add one for this node. The shallower side cannot matter.' : 'Both children are missing and report 0, so a leaf is depth 1.',
        { ts: 'return 1 + Math.max(left, right);', py: 'return 1 + max(left, right)' }
      );
      return d;
    };
    const answer = depth(tree.root);
    show(`Maximum depth is ${answer}`, 'The root return value is the answer.', { ts: 'return 1 + Math.max(left, right);', py: 'return 1 + max(left, right)' }, answer);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/depth-first-search/maximum-depth-of-binary-tree',
  title: 'Maximum Depth of Binary Tree',
  entryFnName: 'maxDepth',
  defaultLang: 'python',
  io: { args: ['tree'] },
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def max_depth(root):
    """Nodes on the longest path from the root down to a leaf."""
    if root is None:
        return 0

    left = max_depth(root.left)
    right = max_depth(root.right)
    return 1 + max(left, right)
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function maxDepth(root: TreeNode | null): number {
  if (root === null) return 0;

  const left = maxDepth(root.left);
  const right = maxDepth(root.right);
  return 1 + Math.max(left, right);
}
`,
      },
    ],
  },
  testCases: [
    { id: 'right', name: 'Deeper on the right', inputDisplay: '[12,7,3,null,null,8,5,null,6]', args: [[12, 7, 3, null, null, 8, 5, null, 6]], expected: 4 },
    { id: 'empty', name: 'Empty tree', inputDisplay: '[]', args: [[]], expected: 0 },
    { id: 'one', name: 'Single node', inputDisplay: '[9]', args: [[9]], expected: 1 },
    { id: 'chain', name: 'Chain of four', inputDisplay: '[1,2,null,3,null,4]', args: [[1, 2, null, 3, null, 4]], expected: 4 },
    { id: 'full', name: 'Perfect tree', inputDisplay: '[1,2,3,4,5,6,7]', args: [[1, 2, 3, 4, 5, 6, 7]], expected: 3 },
    { id: 'lopsided', name: 'One child only', inputDisplay: '[1,null,2]', args: [[1, null, 2]], expected: 2 },
  ],
  complexity: { bruteForce: 'O(n) time, O(n) space', optimal: 'O(n) time, O(h) space' },
  trace,
};

export default spec;
