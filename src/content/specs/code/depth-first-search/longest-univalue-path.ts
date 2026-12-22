import type { CodingSpec } from '@/content/specs/types';
import { treeFromLevels, treePanel } from '@/visuals/algo/build';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  root: (number | null)[];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Path bends below the root', input: { root: [2, 7, 2, 7, 7] } },
    { label: 'Equal values that do not touch', input: { root: [3, 1, 3, 3, 3] } },
    { label: 'All equal', input: { root: [5, 5, 5, 5] } },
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
          treePanel(tree, { label: 'Badge = same-value chain offered upward', tones: { ...tones }, badges: { ...badges } }),
          {
            kind: 'stack',
            label: 'Call stack',
            items: stack.map((id, i) => ({ id, value: `arm(${byId.get(id)!.value})`, tone: i === stack.length - 1 ? 'active' : 'idle' })),
          },
        ],
        vars: { best },
        ...(done ? { result: best } : {}),
      });
    };

    show('An arm is a straight drop', 'It starts at a node and follows children with the same value. Its length is counted in edges.', { ts: 'let best = 0;', py: 'best = 0' });

    const arm = (id: string | null): number => {
      if (id === null) return 0;
      const node = byId.get(id)!;
      const value = node.value;
      stack.push(id);
      tones[id] = 'active';
      if (node.left || node.right) {
        show(`Go below ${value}`, 'Recurse into both children, even ones with a different value: a longer path may hide there.', { ts: 'let left = arm(node.left);', py: 'left = arm(node.left)' });
      }
      tones[id] = 'compare';
      const rawLeft = arm(node.left);
      const rawRight = arm(node.right);
      const sameL = node.left !== null && byId.get(node.left)!.value === value;
      const sameR = node.right !== null && byId.get(node.right)!.value === value;
      const left = sameL ? rawLeft + 1 : 0;
      const right = sameR ? rawRight + 1 : 0;
      const through = left + right;
      const record = through > best;
      best = Math.max(best, through);
      tones[id] = 'active';
      const cut = (node.left !== null && !sameL) || (node.right !== null && !sameR);
      show(
        record ? `At ${value}: ${left} + ${right} = ${through}, new best` : `At ${value}: ${left} + ${right} = ${through}, best stays ${best}`,
        cut ? 'A child with a different value breaks the chain, so that side counts 0 whatever it reported.' : node.left || node.right ? 'Each matching child adds one edge on top of its own arm.' : 'A leaf has no edges below it.',
        { ts: 'best = Math.max(best, left + right);', py: 'best = max(best, left + right)' }
      );
      const up = Math.max(left, right);
      badges[id] = String(up);
      tones[id] = 'done';
      stack.pop();
      if (stack.length && (node.left || node.right)) {
        show(`${value} offers ${up} upward`, 'Only one side can continue to the parent.', { ts: 'return Math.max(left, right);', py: 'return max(left, right)' });
      }
      return up;
    };
    arm(tree.root);
    show(`Longest same-value path: ${best} edge${best === 1 ? '' : 's'}`, 'Every node had its turn as the bend.', { ts: 'return best;', py: 'return best' }, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/depth-first-search/longest-univalue-path',
  title: 'Longest Univalue Path',
  entryFnName: 'longestUnivaluePath',
  defaultLang: 'python',
  io: { args: ['tree'] },
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def longest_univalue_path(root) -> int:
    """Edges on the longest path whose nodes all hold the same value."""
    best = 0

    def arm(node):
        nonlocal best
        if node is None:
            return 0
        left = arm(node.left)
        right = arm(node.right)
        left = left + 1 if node.left and node.left.val == node.val else 0
        right = right + 1 if node.right and node.right.val == node.val else 0
        best = max(best, left + right)
        return max(left, right)

    arm(root)
    return best
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function longestUnivaluePath(root: TreeNode | null): number {
  let best = 0;

  function arm(node: TreeNode | null): number {
    if (node === null) return 0;
    let left = arm(node.left);
    let right = arm(node.right);
    left = node.left !== null && node.left.val === node.val ? left + 1 : 0;
    right = node.right !== null && node.right.val === node.val ? right + 1 : 0;
    best = Math.max(best, left + right);
    return Math.max(left, right);
  }

  arm(root);
  return best;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'bend', name: 'Bends below the root', inputDisplay: '[2,7,2,7,7]', args: [[2, 7, 2, 7, 7]], expected: 2 },
    { id: 'apart', name: 'Equal values apart', inputDisplay: '[3,1,3,3,3]', args: [[3, 1, 3, 3, 3]], expected: 1 },
    { id: 'empty', name: 'Empty tree', inputDisplay: '[]', args: [[]], expected: 0 },
    { id: 'one', name: 'Single node', inputDisplay: '[1]', args: [[1]], expected: 0 },
    { id: 'all', name: 'All equal', inputDisplay: '[5,5,5,5]', args: [[5, 5, 5, 5]], expected: 3 },
    { id: 'distinct', name: 'All different', inputDisplay: '[1,2,3]', args: [[1, 2, 3]], expected: 0 },
    { id: 'zero', name: 'Zeros and a missing child', inputDisplay: '[0,0,null,0]', args: [[0, 0, null, 0]], expected: 2 },
  ],
  complexity: { bruteForce: 'O(n²) time, O(h) space', optimal: 'O(n) time, O(h) space' },
  trace,
};

export default spec;
