import type { CodingSpec } from '@/content/specs/types';
import { treeFromLevels, treePanel } from '@/visuals/algo/build';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  root: (number | null)[];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Six nodes', input: { root: [5, 8, 2, 1, 4, null, 7] } },
    { label: 'Negative values', input: { root: [1, -6, 6] } },
    { label: 'A chain', input: { root: [1, 2, null, 3] } },
  ],
  validate: ({ root }) =>
    !Array.isArray(root) || root.filter((v) => v !== null).length > 15 || root.length > 31
      ? 'Use a level-order array with at most 15 nodes.'
      : root.some((v) => v !== null && (!Number.isInteger(v) || Math.abs(v) > 999))
        ? 'Values must be whole numbers from -999 to 999, or null.'
        : null,
  frames: ({ root }) => {
    const frames: Frame[] = [];
    const tree = treeFromLevels(root);
    const byId = new Map(tree.nodes.map((n) => [n.id, n]));
    const stack: string[] = [];
    const tones: Record<string, Tone> = {};
    const badges: Record<string, string> = {};
    let total = 0;

    const show = (title: string, note: string, code: Frame['code'], done = false) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          treePanel(tree, { label: 'Badge = sum returned upward, and this tilt', tones: { ...tones }, badges: { ...badges } }),
          {
            kind: 'stack',
            label: 'Call stack',
            items: stack.map((id, i) => ({ id, value: `subtreeSum(${byId.get(id)!.value})`, tone: i === stack.length - 1 ? 'active' : 'idle' })),
          },
        ],
        vars: { total },
        ...(done ? { result: total } : {}),
      });
    };

    show('Two numbers to keep apart', 'Each call returns a subtree sum. The tilts pile up in total.', { ts: 'let total = 0;', py: 'total = 0' });

    const sum = (id: string | null): number => {
      if (id === null) return 0;
      const node = byId.get(id)!;
      const value = Number(node.value);
      stack.push(id);
      tones[id] = 'active';
      if (node.left || node.right) {
        show(`Go below ${value} first`, 'Its tilt needs both child sums, so it waits.', { ts: 'const left = subtreeSum(node.left);', py: 'left = subtree_sum(node.left)' });
      }
      tones[id] = 'compare';
      const left = sum(node.left);
      const right = sum(node.right);
      const tilt = Math.abs(left - right);
      total += tilt;
      const whole = left + right + value;
      tones[id] = 'active';
      badges[id] = `Σ${whole} tilt ${tilt}`;
      show(`At ${value}: tilt = |${left} − ${right}| = ${tilt}`, 'The tilt is added to total and goes no further.', { ts: 'total += Math.abs(left - right);', py: 'total += abs(left - right)' });
      tones[id] = 'done';
      stack.pop();
      if (stack.length) {
        show(`Return the sum ${whole}`, `${left} + ${right} + ${value}. The parent needs the sum, not the tilt.`, { ts: 'return left + right + node.val;', py: 'return left + right + node.val' });
      }
      return whole;
    };
    sum(tree.root);
    show(`Total tilt is ${total}`, 'The root sum is ignored. The answer is the side total.', { ts: 'return total;', py: 'return total' }, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/depth-first-search/calculate-tilt',
  title: 'Binary Tree Tilt',
  entryFnName: 'findTilt',
  defaultLang: 'python',
  io: { args: ['tree'] },
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def find_tilt(root) -> int:
    """Sum over all nodes of |left subtree sum - right subtree sum|."""
    total = 0

    def subtree_sum(node):
        nonlocal total
        if node is None:
            return 0
        left = subtree_sum(node.left)
        right = subtree_sum(node.right)
        total += abs(left - right)
        return left + right + node.val

    subtree_sum(root)
    return total
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function findTilt(root: TreeNode | null): number {
  let total = 0;

  function subtreeSum(node: TreeNode | null): number {
    if (node === null) return 0;
    const left = subtreeSum(node.left);
    const right = subtreeSum(node.right);
    total += Math.abs(left - right);
    return left + right + node.val;
  }

  subtreeSum(root);
  return total;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'six', name: 'Six nodes', inputDisplay: '[5,8,2,1,4,null,7]', args: [[5, 8, 2, 1, 4, null, 7]], expected: 14 },
    { id: 'empty', name: 'Empty tree', inputDisplay: '[]', args: [[]], expected: 0 },
    { id: 'one', name: 'Single node', inputDisplay: '[9]', args: [[9]], expected: 0 },
    { id: 'neg', name: 'Negative values', inputDisplay: '[1,-6,6]', args: [[1, -6, 6]], expected: 12 },
    { id: 'chain', name: 'Chain', inputDisplay: '[1,2,null,3]', args: [[1, 2, null, 3]], expected: 8 },
    { id: 'balanced', name: 'Both sides equal', inputDisplay: '[4,2,2]', args: [[4, 2, 2]], expected: 0 },
  ],
  complexity: { bruteForce: 'O(n²) time, O(h) space', optimal: 'O(n) time, O(h) space' },
  trace,
};

export default spec;
