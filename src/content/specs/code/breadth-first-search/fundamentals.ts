import type { CodingSpec } from '@/content/specs/types';
import { treeFromLevels, treePanel, type TreeShape } from '@/visuals/algo/build';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

export interface TreeInput {
  tree: (number | null)[];
}

export const validateTree = ({ tree }: TreeInput): string | null =>
  !Array.isArray(tree) || tree.length < 1 || tree.length > 31
    ? 'Use 1 to 31 entries, level by level, with null for a missing child.'
    : tree[0] === null
      ? 'The root cannot be null.'
      : tree.some((v) => v !== null && (!Number.isInteger(v) || v < -99 || v > 99))
        ? 'Values must be whole numbers from -99 to 99, or null.'
        : null;

export interface Visit {
  node: TreeShape;
  value: number;
  /** Position inside the level, counting from 0. */
  i: number;
  size: number;
  level: number;
}

type Step = Pick<Frame, 'title' | 'note' | 'code'>;

export interface LevelHooks {
  visit: (v: Visit) => Step;
  endLevel: (level: number) => Step;
  /** One line under the queue: what has been collected so far. */
  output: () => string;
  finish: () => Step & { result: unknown };
  itemText?: (node: TreeShape) => string;
  badges?: () => Record<string, string>;
  vars?: () => Record<string, number | string | undefined>;
}

/** Level-by-level BFS frames: every frame shows the tree, the queue and the current level. */
export function levelFrames(tree: (number | null)[], hooks: LevelHooks): Frame[] {
  const shape = treeFromLevels(tree);
  const byId = new Map(shape.nodes.map((n) => [n.id, n]));
  const queue: TreeShape[] = [byId.get('n0')!];
  const done = new Set<string>();
  const frames: Frame[] = [];
  let level = 0;
  let left = 1;
  let current: string | null = null;

  const show = (step: Step, extra: Partial<Frame> = {}) => {
    const tones: Record<string, Tone> = {};
    done.forEach((id) => (tones[id] = 'done'));
    queue.forEach((n, i) => (tones[n.id] = i < left ? 'alt' : 'compare'));
    if (current) tones[current] = 'active';
    frames.push({
      ...step,
      panels: [
        treePanel(shape, { label: 'Tree', tones, badges: hooks.badges?.() }),
        {
          kind: 'queue',
          label: `Queue (front first) · level ${level}: ${left} left, ${queue.length - left} for level ${level + 1}`,
          items: queue.map((n, i) => ({
            id: n.id,
            value: hooks.itemText ? hooks.itemText(n) : n.value,
            tone: i < left ? ('alt' as const) : ('compare' as const),
          })),
        },
        { kind: 'text', label: 'Collected', value: hooks.output() },
      ],
      vars: Object.fromEntries(Object.entries({ level, ...hooks.vars?.() }).flatMap(([k, v]) => (v === undefined ? [] : [[k, v]]))),
      ...extra,
    });
  };

  show({
    title: 'Put the root in the queue',
    note: 'The queue now holds level 0 and nothing else. That is the fact every later step keeps true.',
    code: { ts: 'const queue = new Deque<TreeNode>([root]);', py: 'queue = deque([root])' },
  });

  while (queue.length > 0) {
    const size = queue.length;
    left = size;
    current = null;
    show({
      title: `Level ${level}: freeze the size at ${size}`,
      note: `Everything in the queue right now is level ${level}. Pop exactly ${size}; children added meanwhile wait behind them.`,
      code: { ts: 'const size = queue.size;', py: 'size = len(queue)' },
    });
    for (let i = 0; i < size; i++) {
      const node = queue.shift()!;
      left--;
      current = node.id;
      for (const child of [node.left, node.right]) if (child) queue.push(byId.get(child)!);
      show(hooks.visit({ node, value: node.value as number, i, size, level }));
      done.add(node.id);
    }
    current = null;
    show(hooks.endLevel(level));
    level++;
  }

  level--;
  const { result, ...step } = hooks.finish();
  show(step, { result });
  return frames;
}

/** "queued 3 and 10" for the children of a node. */
export function childText(node: TreeShape, tree: (number | null)[]): string {
  const kids = [node.left, node.right].filter(Boolean).map((id) => tree[Number(id!.slice(1))]);
  if (kids.length === 0) return 'It has no children.';
  return kids.length === 1 ? `Its child ${kids[0]} joins the back.` : `Its children ${kids.join(' and ')} join the back.`;
}

const trace: AlgoTrace<TreeInput> = {
  presets: [
    { label: 'Six nodes', input: { tree: [8, 3, 10, 1, 6, null, 14] } },
    { label: 'Zig-zag chain', input: { tree: [5, 4, null, null, 7, 2] } },
    { label: 'One node', input: { tree: [42] } },
  ],
  validate: validateTree,
  frames: ({ tree }) => {
    const levels: number[][] = [];
    let row: number[] = [];
    return levelFrames(tree, {
      visit: ({ node, value }) => {
        row.push(value);
        return {
          title: `Pop ${value}, record it`,
          note: `${value} left from the front. ${childText(node, tree)}`,
          code: { ts: 'level.push(node.val);', py: 'level.append(node.val)' },
        };
      },
      endLevel: (level) => {
        levels.push(row);
        const finished = row;
        row = [];
        return {
          title: `Level ${level} is complete: [${finished.join(', ')}]`,
          note: 'The counted pops are used up. Whatever is still queued is the whole next level.',
          code: { ts: 'levels.push(level);', py: 'levels.append(level)' },
        };
      },
      output: () => JSON.stringify(row.length ? [...levels, row] : levels),
      finish: () => ({
        title: 'The queue is empty',
        note: 'No node is waiting, so every level has been listed, top to bottom.',
        code: { ts: 'return levels;', py: 'return levels' },
        result: levels,
      }),
    });
  },
};

const spec: CodingSpec = {
  id: 'code/breadth-first-search/fundamentals',
  title: 'Level Order Traversal',
  entryFnName: 'levelOrder',
  defaultLang: 'python',
  io: { args: ['tree'] },
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def level_order(root: TreeNode | None) -> list[list[int]]:
    """Node values grouped by depth, left to right."""
    levels = []
    if not root:
        return levels
    queue = deque([root])

    while queue:
        size = len(queue)
        level = []
        for _ in range(size):
            node = queue.popleft()
            level.append(node.val)
            if node.left:
                queue.append(node.left)
            if node.right:
                queue.append(node.right)
        levels.append(level)

    return levels
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function levelOrder(root: TreeNode | null): number[][] {
  const levels: number[][] = [];
  if (!root) return levels;
  const queue = new Deque<TreeNode>([root]);

  while (queue.size > 0) {
    const size = queue.size;
    const level: number[] = [];
    for (let i = 0; i < size; i++) {
      const node = queue.popFront()!;
      level.push(node.val);
      if (node.left) queue.pushBack(node.left);
      if (node.right) queue.pushBack(node.right);
    }
    levels.push(level);
  }

  return levels;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'six', name: 'Six nodes', inputDisplay: '[8,3,10,1,6,null,14]', args: [[8, 3, 10, 1, 6, null, 14]], expected: [[8], [3, 10], [1, 6, 14]] },
    { id: 'empty', name: 'Empty tree', inputDisplay: '[]', args: [[]], expected: [] },
    { id: 'one', name: 'One node', inputDisplay: '[42]', args: [[42]], expected: [[42]] },
    { id: 'chain', name: 'Zig-zag chain', inputDisplay: '[5,4,null,null,7,2]', args: [[5, 4, null, null, 7, 2]], expected: [[5], [4], [7], [2]] },
    { id: 'dupes', name: 'Repeated values and zero', inputDisplay: '[0,0,0]', args: [[0, 0, 0]], expected: [[0], [0, 0]] },
  ],
  complexity: { bruteForce: 'O(n·h) time: one walk per level, h levels', optimal: 'O(n) time, O(n) space' },
  trace,
};

export default spec;
