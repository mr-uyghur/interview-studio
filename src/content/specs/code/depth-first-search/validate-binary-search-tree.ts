import type { CodingSpec } from '@/content/specs/types';
import { treeFromLevels, treePanel } from '@/visuals/algo/build';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  root: (number | null)[];
}

const show_ = (n: number) => (n === Infinity ? '∞' : n === -Infinity ? '−∞' : String(n));

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'A grandchild breaks the rule', input: { root: [20, 10, 30, 5, 25, null, 40] } },
    { label: 'Valid tree', input: { root: [20, 10, 30, 5, 15, null, 40] } },
    { label: 'Duplicate value', input: { root: [7, 7, 9] } },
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
    const stack: { id: string; low: number; high: number }[] = [];
    const tones: Record<string, Tone> = {};
    const badges: Record<string, string> = {};

    const show = (title: string, note: string, code: Frame['code'], result?: boolean) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          treePanel(tree, { label: 'Badge = allowed range (ends excluded)', tones: { ...tones }, badges: { ...badges } }),
          {
            kind: 'stack',
            label: 'Call stack with its range',
            items: stack.map((f, i) => ({ id: f.id, value: `check(${byId.get(f.id)!.value}, ${show_(f.low)}, ${show_(f.high)})`, tone: i === stack.length - 1 ? 'active' : 'idle' })),
          },
        ],
        ...(result === undefined ? {} : { result }),
      });
    };

    show('The root may hold anything', 'Its range is open on both sides.', { ts: 'return check(root, -Infinity, Infinity);', py: 'return check(root, -math.inf, math.inf)' });

    const check = (id: string | null, low: number, high: number): boolean => {
      if (id === null) return true;
      const node = byId.get(id)!;
      const value = Number(node.value);
      stack.push({ id, low, high });
      badges[id] = `${show_(low)}..${show_(high)}`;
      if (!(low < value && value < high)) {
        tones[id] = 'bad';
        show(
          `${value} is outside ${show_(low)}..${show_(high)}`,
          value <= low ? `This node is in the right subtree of ${show_(low)}, so it must be larger than ${show_(low)}.` : `This node is in the left subtree of ${show_(high)}, so it must be smaller than ${show_(high)}.`,
          { ts: 'if (node.val <= low || node.val >= high) return false;', py: 'if not (low < node.val < high):' }
        );
        stack.pop();
        return false;
      }
      tones[id] = 'active';
      show(`${value} fits in ${show_(low)}..${show_(high)}`, `Left children now get the ceiling ${value}. Right children get the floor ${value}.`, { ts: 'if (node.val <= low || node.val >= high) return false;', py: 'if not (low < node.val < high):' });
      tones[id] = 'compare';
      const ok = check(node.left, low, value) && check(node.right, value, high);
      stack.pop();
      tones[id] = ok ? 'done' : 'bad';
      show(
        `The subtree at ${value} returns ${ok}`,
        ok ? 'Both sides respected every limit.' : 'One false below is enough, so the and operator skips whatever has not been checked.',
        { ts: 'return check(node.left, low, node.val) && check(node.right, node.val, high);', py: 'return check(node.left, low, node.val) and check(node.right, node.val, high)' }
      );
      return ok;
    };
    const answer = check(tree.root, -Infinity, Infinity);
    show(answer ? 'A valid search tree' : 'Not a search tree', answer ? 'Every node sits inside the range its ancestors left for it.' : 'One node outside its range is enough.', { ts: 'return check(root, -Infinity, Infinity);', py: 'return check(root, -math.inf, math.inf)' }, answer);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/depth-first-search/validate-binary-search-tree',
  title: 'Validate Binary Search Tree',
  entryFnName: 'isValidBST',
  defaultLang: 'python',
  io: { args: ['tree'] },
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def is_valid_bst(root) -> bool:
    """Strictly smaller on the left, strictly larger on the right, at every level."""

    def check(node, low, high):
        if node is None:
            return True
        if not (low < node.val < high):
            return False
        return check(node.left, low, node.val) and check(node.right, node.val, high)

    return check(root, -math.inf, math.inf)
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function isValidBST(root: TreeNode | null): boolean {
  function check(node: TreeNode | null, low: number, high: number): boolean {
    if (node === null) return true;
    if (node.val <= low || node.val >= high) return false;
    return check(node.left, low, node.val) && check(node.right, node.val, high);
  }

  return check(root, -Infinity, Infinity);
}
`,
      },
    ],
  },
  testCases: [
    { id: 'deep', name: 'Grandchild breaks the rule', inputDisplay: '[20,10,30,5,25,null,40]', args: [[20, 10, 30, 5, 25, null, 40]], expected: false },
    { id: 'valid', name: 'Valid tree', inputDisplay: '[20,10,30,5,15,null,40]', args: [[20, 10, 30, 5, 15, null, 40]], expected: true },
    { id: 'empty', name: 'Empty tree', inputDisplay: '[]', args: [[]], expected: true },
    { id: 'one', name: 'Single node', inputDisplay: '[1]', args: [[1]], expected: true },
    { id: 'dup', name: 'Duplicate is invalid', inputDisplay: '[7,7,9]', args: [[7, 7, 9]], expected: false },
    { id: 'int-limits', name: '32-bit extremes', inputDisplay: '[2147483647]', args: [[2147483647]], expected: true },
    { id: 'right-deep', name: 'Too small on the right side', inputDisplay: '[8,4,12,null,null,6,14]', args: [[8, 4, 12, null, null, 6, 14]], expected: false },
  ],
  complexity: { bruteForce: 'O(n²) time, O(h) space', optimal: 'O(n) time, O(h) space' },
  trace,
};

export default spec;
