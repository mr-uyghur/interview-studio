import type { CodingSpec } from '@/content/specs/types';
import { treeFromLevels, treePanel } from '@/visuals/algo/build';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  root: (number | null)[];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Longest path skips the root', input: { root: [1, 2, 3, 4, 5, null, null, 6, null, null, 7, 8, null, null, 9] } },
    { label: 'Path through the root', input: { root: [1, 2, 3, 4, null, null, 5] } },
    { label: 'Two nodes', input: { root: [1, 2] } },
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
    let best = 0;

    const show = (title: string, note: string, code: Frame['code'], done = false) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          treePanel(tree, { label: 'Badge = height returned to the parent', tones: { ...tones }, badges: { ...badges } }),
          {
            kind: 'stack',
            label: 'Call stack',
            items: stack.map((id, i) => ({ id, value: `height(${byId.get(id)!.value})`, tone: i === stack.length - 1 ? 'active' : 'idle' })),
          },
        ],
        vars: { best },
        ...(done ? { result: best } : {}),
      });
    };

    show('best counts edges', 'Every path has one highest node where it turns. Try each node as that turn.', { ts: 'let best = 0;', py: 'best = 0' });

    const height = (id: string | null): number => {
      if (id === null) return 0;
      const node = byId.get(id)!;
      stack.push(id);
      tones[id] = 'active';
      if (node.left || node.right) {
        show(`Go below ${node.value}`, 'Its two heights are not known yet.', { ts: 'const left = height(node.left);', py: 'left = height(node.left)' });
      }
      tones[id] = 'compare';
      const left = height(node.left);
      const right = height(node.right);
      const through = left + right;
      const record = through > best;
      best = Math.max(best, through);
      tones[id] = 'active';
      show(
        record ? `Turn at ${node.value}: ${left} + ${right} = ${through}, new best` : `Turn at ${node.value}: ${left} + ${right} = ${through}, best stays ${best}`,
        'A side of height h gives exactly h edges, counting the edge down to that child.',
        { ts: 'best = Math.max(best, left + right);', py: 'best = max(best, left + right)' }
      );
      const h = 1 + Math.max(left, right);
      badges[id] = String(h);
      tones[id] = 'done';
      stack.pop();
      if (stack.length) {
        show(`${node.value} returns height ${h}`, 'Only the taller side goes up. A parent cannot use a path that already turned.', { ts: 'return 1 + Math.max(left, right);', py: 'return 1 + max(left, right)' });
      }
      return h;
    };
    height(tree.root);
    show(`Diameter: ${best} edges`, 'The root height is thrown away. best holds the answer.', { ts: 'return best;', py: 'return best' }, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/depth-first-search/diameter-of-a-binary-tree',
  title: 'Diameter of a Binary Tree',
  entryFnName: 'diameterOfBinaryTree',
  defaultLang: 'python',
  io: { args: ['tree'] },
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def diameter_of_binary_tree(root) -> int:
    """Edges on the longest path between any two nodes."""
    best = 0

    def height(node):
        nonlocal best
        if node is None:
            return 0
        left = height(node.left)
        right = height(node.right)
        best = max(best, left + right)
        return 1 + max(left, right)

    height(root)
    return best
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function diameterOfBinaryTree(root: TreeNode | null): number {
  let best = 0;

  function height(node: TreeNode | null): number {
    if (node === null) return 0;
    const left = height(node.left);
    const right = height(node.right);
    best = Math.max(best, left + right);
    return 1 + Math.max(left, right);
  }

  height(root);
  return best;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'skip', name: 'Path skips the root', inputDisplay: '[1,2,3,4,5,null,null,6,null,null,7,8,null,null,9]', args: [[1, 2, 3, 4, 5, null, null, 6, null, null, 7, 8, null, null, 9]], expected: 6 },
    { id: 'root', name: 'Path through the root', inputDisplay: '[1,2,3,4,null,null,5]', args: [[1, 2, 3, 4, null, null, 5]], expected: 4 },
    { id: 'empty', name: 'Empty tree', inputDisplay: '[]', args: [[]], expected: 0 },
    { id: 'one', name: 'Single node', inputDisplay: '[1]', args: [[1]], expected: 0 },
    { id: 'two', name: 'Two nodes', inputDisplay: '[1,2]', args: [[1, 2]], expected: 1 },
    { id: 'chain', name: 'Chain of four', inputDisplay: '[1,2,null,3,null,4]', args: [[1, 2, null, 3, null, 4]], expected: 3 },
    { id: 'deep-left', name: 'Both arms below the left child', inputDisplay: '[1,2,null,3,4,5,null,null,6]', args: [[1, 2, null, 3, 4, 5, null, null, 6]], expected: 4 },
  ],
  complexity: { bruteForce: 'O(n²) time, O(h) space', optimal: 'O(n) time, O(h) space' },
  trace,
};

export default spec;
