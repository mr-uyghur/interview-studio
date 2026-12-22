import type { CodingSpec } from '@/content/specs/types';
import { treeFromLevels, treePanel } from '@/visuals/algo/build';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  root: (number | null)[];
  targetSum: number;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Two paths', input: { root: [3, 4, 1, 2, 3, null, 6], targetSum: 10 } },
    { label: 'Three paths', input: { root: [1, 2, 2, 3, 3, 3], targetSum: 6 } },
    { label: 'No path', input: { root: [3, 4, 1], targetSum: 50 } },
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
    const tones: Record<string, Tone> = {};
    const badges: Record<string, string> = {};
    const path: number[] = [];
    const paths: number[][] = [];

    const show = (title: string, note: string, code: Frame['code'], done = false) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          treePanel(tree, { label: 'Badge = still needed below', tones: { ...tones }, badges: { ...badges } }),
          { kind: 'stack', label: 'path (one shared list)', items: path.map((v, i) => ({ id: `${i}`, value: v, tone: i === path.length - 1 ? 'active' : 'idle' })) },
          { kind: 'map', label: 'paths found', entries: paths.map((p, i) => ({ key: `#${i + 1}`, value: p.join(' → '), tone: 'done' })) },
        ],
        ...(done ? { result: paths.map((p) => [...p]) } : {}),
      });
    };

    show(`Collect every path adding to ${targetSum}`, 'One list follows the walk. It grows on the way down and shrinks on the way back.', { ts: 'visit(root, targetSum);', py: 'visit(root, target_sum)' });

    const visit = (id: string | null, need: number) => {
      if (id === null) return;
      const node = byId.get(id)!;
      const value = Number(node.value);
      const remaining = need - value;
      path.push(value);
      tones[id] = 'active';
      badges[id] = `${remaining}`;
      show(`Down to ${value}: append it, ${remaining} left`, 'The list now spells the route from the root to this node.', { ts: 'path.push(node.val);', py: 'path.append(node.val)' });
      const leaf = node.left === null && node.right === null;
      if (leaf && remaining === 0) {
        paths.push([...path]);
        tones[id] = 'done';
        show('A leaf with nothing left: save a copy', 'Copy the list. Saving the list itself would let later pops empty it.', { ts: 'paths.push([...path]);', py: 'paths.append(list(path))' });
      }
      tones[id] = 'compare';
      visit(node.left, remaining);
      visit(node.right, remaining);
      tones[id] = 'mute';
      path.pop();
      show(`Back up from ${value}: pop it`, 'Undo the append, so the next branch starts from a clean path.', { ts: 'path.pop();', py: 'path.pop()' });
    };
    visit(tree.root, targetSum);
    show(`${paths.length} path${paths.length === 1 ? '' : 's'} found`, 'The list is empty again: every append was matched by a pop.', { ts: 'return paths;', py: 'return paths' }, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/depth-first-search/path-sum-2',
  title: 'Path Sum II',
  entryFnName: 'pathSum',
  defaultLang: 'python',
  io: { args: ['tree', 'json'] },
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def path_sum(root, target_sum: int) -> list[list[int]]:
    """Every root-to-leaf path that adds up to target_sum, left to right."""
    paths = []
    path = []

    def visit(node, remaining):
        if node is None:
            return
        path.append(node.val)
        remaining -= node.val
        if node.left is None and node.right is None and remaining == 0:
            paths.append(list(path))
        visit(node.left, remaining)
        visit(node.right, remaining)
        path.pop()

    visit(root, target_sum)
    return paths
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function pathSum(root: TreeNode | null, targetSum: number): number[][] {
  const paths: number[][] = [];
  const path: number[] = [];

  function visit(node: TreeNode | null, remaining: number): void {
    if (node === null) return;
    path.push(node.val);
    remaining -= node.val;
    if (node.left === null && node.right === null && remaining === 0) {
      paths.push([...path]);
    }
    visit(node.left, remaining);
    visit(node.right, remaining);
    path.pop();
  }

  visit(root, targetSum);
  return paths;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'two', name: 'Two paths', inputDisplay: 'root=[3,4,1,2,3,null,6], target=10', args: [[3, 4, 1, 2, 3, null, 6], 10], expected: [[3, 4, 3], [3, 1, 6]] },
    { id: 'three', name: 'Repeated paths are all kept', inputDisplay: 'root=[1,2,2,3,3,3], target=6', args: [[1, 2, 2, 3, 3, 3], 6], expected: [[1, 2, 3], [1, 2, 3], [1, 2, 3]] },
    { id: 'empty', name: 'Empty tree', inputDisplay: 'root=[], target=0', args: [[], 0], expected: [] },
    { id: 'one', name: 'Single node', inputDisplay: 'root=[7], target=7', args: [[7], 7], expected: [[7]] },
    { id: 'inner', name: 'Sum ends at an inner node', inputDisplay: 'root=[1,2], target=1', args: [[1, 2], 1], expected: [] },
    { id: 'negative', name: 'Negative values', inputDisplay: 'root=[-2,null,-3], target=-5', args: [[-2, null, -3], -5], expected: [[-2, -3]] },
  ],
  complexity: { bruteForce: 'O(n · h) time, O(h²) space besides the output (new list at every call)', optimal: 'O(n + matches × h) time, O(n²) worst; O(h) space besides the output' },
  trace,
};

export default spec;
