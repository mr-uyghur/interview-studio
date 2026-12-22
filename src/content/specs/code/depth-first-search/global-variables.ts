import type { CodingSpec } from '@/content/specs/types';
import { treeFromLevels, treePanel } from '@/visuals/algo/build';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  root: (number | null)[];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Six nodes', input: { root: [10, 6, 14, 2, 8, null, 19] } },
    { label: 'Gap that is not parent to child', input: { root: [5, 9, null, 7, null, 1] } },
    { label: 'All equal', input: { root: [4, 4, 4] } },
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
    const stack: { id: string; low: number; high: number }[] = [];
    const tones: Record<string, Tone> = {};
    const badges: Record<string, string> = {};
    let best = 0;

    const show = (title: string, note: string, code: Frame['code'], done = false) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          treePanel(tree, { label: 'Badge = low..high on the path to here', tones: { ...tones }, badges: { ...badges } }),
          {
            kind: 'stack',
            label: 'Call stack with its arguments',
            items: stack.map((f, i) => ({ id: f.id, value: `visit(${byId.get(f.id)!.value}, ${f.low}, ${f.high})`, tone: i === stack.length - 1 ? 'active' : 'idle' })),
          },
        ],
        vars: { best },
        ...(done ? { result: best } : {}),
      });
    };

    show('best starts at 0', 'It lives outside the recursive function, so every call reads and writes the same one.', { ts: 'let best = 0;', py: 'best = 0' });

    const visit = (id: string, parentLow: number, parentHigh: number) => {
      const node = byId.get(id)!;
      const value = Number(node.value);
      const low = Math.min(parentLow, value);
      const high = Math.max(parentHigh, value);
      const record = high - low > best;
      best = Math.max(best, high - low);
      stack.push({ id, low, high });
      tones[id] = 'active';
      badges[id] = `${low}..${high}`;
      show(
        record ? `At ${value}: ${high} − ${low} = ${high - low} is a new best` : `At ${value}: ${high - low} does not beat ${best}`,
        'The parent passed down the smallest and largest value above. This node folds itself in.',
        { ts: 'best = Math.max(best, high - low);', py: 'best = max(best, high - low)' }
      );
      tones[id] = 'compare';
      if (node.left) visit(node.left, low, high);
      if (node.right) visit(node.right, low, high);
      tones[id] = 'done';
      stack.pop();
      if (node.left || node.right) {
        show(`Done under ${value}`, 'Popping the frame discards its low and high, so a sibling never sees them. best stays.', { ts: 'visit(node.right, low, high);', py: 'visit(node.right, low, high)' });
      }
    };
    if (tree.root) {
      const start = Number(byId.get(tree.root)!.value);
      visit(tree.root, start, start);
    }
    show(`Largest gap: ${best}`, 'The recursive calls returned nothing. The answer was collected on the side.', { ts: 'return best;', py: 'return best' }, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/depth-first-search/global-variables',
  title: 'Largest Gap Between Ancestor and Descendant',
  entryFnName: 'maxAncestorDiff',
  defaultLang: 'python',
  io: { args: ['tree'] },
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def max_ancestor_diff(root):
    """Largest |a - b| where a is an ancestor of b."""
    best = 0

    def visit(node, low, high):
        nonlocal best
        if node is None:
            return
        low = min(low, node.val)
        high = max(high, node.val)
        best = max(best, high - low)
        visit(node.left, low, high)
        visit(node.right, low, high)

    if root is not None:
        visit(root, root.val, root.val)
    return best
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function maxAncestorDiff(root: TreeNode | null): number {
  let best = 0;

  function visit(node: TreeNode | null, low: number, high: number): void {
    if (node === null) return;
    low = Math.min(low, node.val);
    high = Math.max(high, node.val);
    best = Math.max(best, high - low);
    visit(node.left, low, high);
    visit(node.right, low, high);
  }

  if (root !== null) visit(root, root.val, root.val);
  return best;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'six', name: 'Six nodes', inputDisplay: '[10,6,14,2,8,null,19]', args: [[10, 6, 14, 2, 8, null, 19]], expected: 9 },
    { id: 'deep', name: 'Grandparent gap', inputDisplay: '[5,9,null,7,null,1]', args: [[5, 9, null, 7, null, 1]], expected: 8 },
    { id: 'empty', name: 'Empty tree', inputDisplay: '[]', args: [[]], expected: 0 },
    { id: 'one', name: 'Single node', inputDisplay: '[3]', args: [[3]], expected: 0 },
    { id: 'equal', name: 'All equal', inputDisplay: '[4,4,4]', args: [[4, 4, 4]], expected: 0 },
    { id: 'siblings', name: 'Siblings do not count', inputDisplay: '[5,1,9]', args: [[5, 1, 9]], expected: 4 },
    { id: 'negative', name: 'Negative values', inputDisplay: '[-3,-10,4]', args: [[-3, -10, 4]], expected: 7 },
  ],
  complexity: { bruteForce: 'O(n²) time, O(h) space', optimal: 'O(n) time, O(h) space' },
  trace,
};

export default spec;
