import type { CodingSpec } from '@/content/specs/types';
import { treeFromLevels, treePanel } from '@/visuals/algo/build';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  root: (number | null)[];
  targetSum: number;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Found on the second branch', input: { root: [6, 3, 8, 5, 1, null, 2], targetSum: 10 } },
    { label: 'Sum stops at an inner node', input: { root: [6, 3, 8, 5, 1, null, 2], targetSum: 9 } },
    { label: 'Negative values', input: { root: [2, 9, -4, null, null, 7, 1], targetSum: 5 } },
  ],
  validate: ({ root, targetSum }) =>
    !Array.isArray(root) || root.filter((v) => v !== null).length > 15 || root.length > 31
      ? 'Use a level-order array with at most 15 nodes.'
      : root.some((v) => v !== null && !Number.isInteger(v)) || !Number.isInteger(targetSum)
        ? 'Values and target must be whole numbers.'
        : null,
  frames: ({ root, targetSum }) => {
    const frames: Frame[] = [];
    const tree = treeFromLevels(root);
    const byId = new Map(tree.nodes.map((n) => [n.id, n]));
    const stack: { id: string; need: number }[] = [];
    const tones: Record<string, Tone> = {};
    const badges: Record<string, string> = {};

    const show = (title: string, note: string, code: Frame['code'], result?: boolean) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          treePanel(tree, { label: 'Badge = still needed below, or the answer', tones: { ...tones }, badges: { ...badges } }),
          {
            kind: 'stack',
            label: 'Call stack (value, amount asked for)',
            items: stack.map((f, i) => ({ id: f.id, value: `has(${byId.get(f.id)!.value}, ${f.need})`, tone: i === stack.length - 1 ? 'active' : 'idle' })),
          },
        ],
        vars: { targetSum },
        ...(result === undefined ? {} : { result }),
      });
    };

    show(`Is there a root-to-leaf path adding to ${targetSum}?`, 'Each node subtracts itself and asks its children for the rest.', { ts: 'if (root === null) return false;', py: 'if root is None:' });

    const has = (id: string | null, need: number): boolean => {
      if (id === null) return false;
      const node = byId.get(id)!;
      const remaining = need - Number(node.value);
      stack.push({ id, need });
      tones[id] = 'active';
      badges[id] = `left ${remaining}`;
      show(`${need} − ${node.value} leaves ${remaining}`, 'This is what the rest of the path below must add up to.', { ts: 'const remaining = targetSum - root.val;', py: 'remaining = target_sum - root.val' });
      let found: boolean;
      if (node.left === null && node.right === null) {
        found = remaining === 0;
        tones[id] = found ? 'done' : 'bad';
        badges[id] = found ? 'true' : 'false';
        stack.pop();
        show(
          found ? `Leaf ${node.value} hits zero: true` : `Leaf ${node.value} is left with ${remaining}: false`,
          found ? 'A whole path adds up. The answer now travels up.' : 'The path ends here and the sum is wrong. Back up and try elsewhere.',
          { ts: 'if (root.left === null && root.right === null) return remaining === 0;', py: 'return remaining == 0' }
        );
        return found;
      }
      tones[id] = 'compare';
      found = has(node.left, remaining) || has(node.right, remaining);
      tones[id] = found ? 'done' : 'bad';
      badges[id] = found ? 'true' : 'false';
      stack.pop();
      show(
        `${node.value} returns ${found}`,
        found ? 'One child said yes, so this node says yes. The other side is not needed.' : remaining === 0 ? 'The sum reached zero here, but this node is not a leaf, so it does not count.' : 'Neither side found a path.',
        { ts: 'return hasPathSum(root.left, remaining) || hasPathSum(root.right, remaining);', py: 'return has_path_sum(root.left, remaining) or has_path_sum(root.right, remaining)' }
      );
      return found;
    };
    const answer = has(tree.root, targetSum);
    show(
      answer ? 'Yes, such a path exists' : 'No path works',
      answer ? 'The search stops at the first true, so any uncoloured node was never visited.' : 'Every leaf was checked and none landed on zero.',
      { ts: 'return hasPathSum(root.left, remaining) || hasPathSum(root.right, remaining);', py: 'return has_path_sum(root.left, remaining) or has_path_sum(root.right, remaining)' },
      answer
    );
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/depth-first-search/path-sum',
  title: 'Path Sum',
  entryFnName: 'hasPathSum',
  defaultLang: 'python',
  io: { args: ['tree', 'json'] },
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def has_path_sum(root, target_sum: int) -> bool:
    """Does any root-to-leaf path add up to target_sum?"""
    if root is None:
        return False

    remaining = target_sum - root.val
    if root.left is None and root.right is None:
        return remaining == 0

    return has_path_sum(root.left, remaining) or has_path_sum(root.right, remaining)
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function hasPathSum(root: TreeNode | null, targetSum: number): boolean {
  if (root === null) return false;

  const remaining = targetSum - root.val;
  if (root.left === null && root.right === null) return remaining === 0;

  return hasPathSum(root.left, remaining) || hasPathSum(root.right, remaining);
}
`,
      },
    ],
  },
  testCases: [
    { id: 'found', name: 'Path exists', inputDisplay: 'root=[6,3,8,5,1,null,2], target=10', args: [[6, 3, 8, 5, 1, null, 2], 10], expected: true },
    { id: 'inner', name: 'Sum ends at an inner node', inputDisplay: 'root=[6,3,8,5,1,null,2], target=9', args: [[6, 3, 8, 5, 1, null, 2], 9], expected: false },
    { id: 'empty', name: 'Empty tree, target 0', inputDisplay: 'root=[], target=0', args: [[], 0], expected: false },
    { id: 'one', name: 'Single node', inputDisplay: 'root=[4], target=4', args: [[4], 4], expected: true },
    { id: 'one-child', name: 'Missing child is not a leaf', inputDisplay: 'root=[1,2], target=1', args: [[1, 2], 1], expected: false },
    { id: 'negative', name: 'Negative values', inputDisplay: 'root=[2,9,-4,null,null,7,1], target=5', args: [[2, 9, -4, null, null, 7, 1], 5], expected: true },
  ],
  complexity: { bruteForce: 'O(n · h) time, O(n · h) space', optimal: 'O(n) time, O(h) space' },
  trace,
};

export default spec;
