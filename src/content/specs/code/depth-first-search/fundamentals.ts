import type { CodingSpec } from '@/content/specs/types';
import { toneMap, treeFromLevels, treePanel } from '@/visuals/algo/build';
import type { AlgoTrace, CellValue, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  root: (number | null)[];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Six nodes', input: { root: [8, 3, 5, 9, 1, null, 2] } },
    { label: 'A straight chain', input: { root: [1, 2, null, 3, null, 4] } },
    { label: 'Empty tree', input: { root: [] } },
  ],
  validate: ({ root }) =>
    !Array.isArray(root) || root.filter((v) => v !== null).length > 12 || root.length > 31
      ? 'Use a level-order array with at most 12 nodes.'
      : root.some((v) => v !== null && !Number.isInteger(v))
        ? 'Values must be whole numbers or null.'
        : null,
  frames: ({ root }) => {
    const frames: Frame[] = [];
    const tree = treeFromLevels(root);
    const byId = new Map(tree.nodes.map((n) => [n.id, n]));
    const order: CellValue[] = [];
    const stack: string[] = [];
    const tones: Record<string, Tone> = {};

    const show = (title: string, note: string, code: Frame['code'], done = false) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          treePanel(tree, { label: 'Tree', tones: { ...tones } }),
          {
            kind: 'stack',
            label: 'Call stack (top is running)',
            items: stack.map((id, i) => ({ id, value: `visit(${byId.get(id)!.value})`, tone: i === stack.length - 1 ? 'active' : 'idle' })),
          },
          { kind: 'array', label: 'order', values: [...order], hideIndex: true },
        ],
        vars: { depth: stack.length },
        ...(done ? { result: [...order] } : {}),
      });
    };

    show('Start at the root', tree.root ? 'Call visit on the root. Nothing is on the call stack yet.' : 'The tree is empty, so the first call will hit the base case at once.', { ts: 'visit(root);', py: 'visit(root)' });

    const visit = (id: string | null) => {
      if (id === null) return;
      const node = byId.get(id)!;
      stack.push(id);
      Object.assign(tones, toneMap([id], 'active'));
      order.push(node.value);
      show(`Enter ${node.value}: push a frame and record it`, 'The frame remembers which node it is on and which line it has reached.', { ts: 'order.push(node.val);', py: 'order.append(node.val)' });
      tones[id] = 'compare';
      visit(node.left);
      visit(node.right);
      tones[id] = 'done';
      stack.pop();
      const parent = stack.length ? byId.get(stack[stack.length - 1])!.value : null;
      show(
        `Leave ${node.value}: pop its frame`,
        parent === null ? 'Both sides of the root are finished, so the stack is empty.' : `Everything under ${node.value} is finished. The frame for ${parent} carries on exactly where it paused.`,
        { ts: 'visit(node.right);', py: 'visit(node.right)' }
      );
    };
    visit(tree.root);
    if (tree.root === null) show('The base case fires', 'The node is missing, so the call returns without recording anything.', { ts: 'if (node === null) return;', py: 'if node is None:' });
    show('Return the list', `${order.length} node${order.length === 1 ? '' : 's'} visited, each exactly once.`, { ts: 'return order;', py: 'return order' }, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/depth-first-search/fundamentals',
  title: 'Preorder Walk',
  entryFnName: 'preorderValues',
  defaultLang: 'python',
  io: { args: ['tree'] },
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def preorder_values(root):
    """Values in the order a depth-first walk first reaches them."""
    order = []

    def visit(node):
        if node is None:
            return
        order.append(node.val)
        visit(node.left)
        visit(node.right)

    visit(root)
    return order
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function preorderValues(root: TreeNode | null): number[] {
  const order: number[] = [];

  function visit(node: TreeNode | null): void {
    if (node === null) return;
    order.push(node.val);
    visit(node.left);
    visit(node.right);
  }

  visit(root);
  return order;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'six', name: 'Six nodes', inputDisplay: '[8,3,5,9,1,null,2]', args: [[8, 3, 5, 9, 1, null, 2]], expected: [8, 3, 9, 1, 5, 2] },
    { id: 'empty', name: 'Empty tree', inputDisplay: '[]', args: [[]], expected: [] },
    { id: 'one', name: 'Single node', inputDisplay: '[7]', args: [[7]], expected: [7] },
    { id: 'chain', name: 'Left chain', inputDisplay: '[1,2,null,3]', args: [[1, 2, null, 3]], expected: [1, 2, 3] },
    { id: 'right', name: 'Right child only', inputDisplay: '[1,null,2]', args: [[1, null, 2]], expected: [1, 2] },
    { id: 'dups', name: 'Repeated values', inputDisplay: '[4,4,4]', args: [[4, 4, 4]], expected: [4, 4, 4] },
  ],
  complexity: { bruteForce: 'O(n) time, O(h) space', optimal: 'O(n) time, O(h) space' },
  trace,
};

export default spec;
