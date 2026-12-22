import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone, TreePanel } from '@/visuals/algo/types';

interface Input {
  nums: number[];
}

/** The decision tree as far as the search has explored it. */
function makeTree(rootLabel: string) {
  const nodes: Array<{ id: string; value: string; edge?: string; badge?: string; tone: Tone; children: string[] }> = [
    { id: 'n0', value: rootLabel, tone: 'active', children: [] },
  ];
  const at = (id: string) => nodes[Number(id.slice(1))];
  return {
    at,
    add(parent: string, value: string, edge: string, tone: Tone = 'active') {
      const id = `n${nodes.length}`;
      nodes.push({ id, value, edge, tone, children: [] });
      at(parent).children.push(id);
      return id;
    },
    panel: (label: string): TreePanel => ({
      kind: 'tree',
      label,
      root: 'n0',
      nodes: nodes.map((n) => ({ ...n, children: [...n.children] })),
    }),
  };
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Three items', input: { nums: [2, 5, 8] } },
    { label: 'One item', input: { nums: [7] } },
    { label: 'Empty list', input: { nums: [] } },
  ],
  validate: ({ nums }) =>
    !Array.isArray(nums) || nums.length > 4 || nums.some((x) => !Number.isInteger(x) || x < -99 || x > 99) || new Set(nums).size !== nums.length
      ? 'Use up to 4 different whole numbers from -99 to 99.'
      : null,
  frames: ({ nums }) => {
    const frames: Frame[] = [];
    const tree = makeTree('{}');
    const chosen: number[] = [];
    const results: number[][] = [];
    const set = () => `{${chosen.join(',')}}`;

    const show = (title: string, note: string, i: number | null, code?: Frame['code'], result?: unknown) =>
      frames.push({
        title,
        note,
        code,
        panels: [
          { kind: 'array', label: 'nums (pointer = item being decided)', values: [...nums], pointers: i === null || i >= nums.length ? [] : [{ name: 'i', index: i }] },
          tree.panel('Left = take, right = skip'),
          { kind: 'queue', label: 'Subsets saved', items: results.map((r) => ({ value: `{${r.join(',')}}`, tone: 'done' as const })) },
        ],
        vars: { chosen: set(), saved: results.length },
        ...(result === undefined ? {} : { result }),
      });

    show('Start with nothing chosen', 'Each item gets one yes or no question, in order.', 0, { ts: 'backtrack(0);', py: 'backtrack(0)' });
    const walk = (node: string, i: number): void => {
      if (i === nums.length) {
        results.push([...chosen]);
        tree.at(node).tone = 'done';
        show(`Save ${set()}`, 'All items are decided, so this leaf is one subset. Store a copy, because `chosen` will change.', i, { ts: 'result.push([...chosen]);', py: 'result.append(chosen[:])' });
        return;
      }
      chosen.push(nums[i]);
      const yes = tree.add(node, set(), `+${nums[i]}`);
      show(`Take ${nums[i]}`, 'First branch: the item goes in, then decide the next one.', i, { ts: 'chosen.push(nums[i]);', py: 'chosen.append(nums[i])' });
      walk(yes, i + 1);
      if (tree.at(yes).tone !== 'done') tree.at(yes).tone = 'mute';
      chosen.pop();
      const no = tree.add(node, set(), `skip ${nums[i]}`);
      show(`Undo ${nums[i]}, now skip it`, 'Remove the item first. The second branch must start from the same set the first one did.', i, { ts: 'chosen.pop();', py: 'chosen.pop()' });
      walk(no, i + 1);
      if (tree.at(no).tone !== 'done') tree.at(no).tone = 'mute';
    };
    walk('n0', 0);
    if (nums.length) tree.at('n0').tone = 'mute';
    show(`${results.length} subsets`, `Each of the ${nums.length} item(s) doubled the number of leaves: 2 to the power ${nums.length}.`, null, { ts: 'return result;', py: 'return result' }, results);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/backtracking/subsets',
  title: 'Subsets',
  entryFnName: 'subsets',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def subsets(nums: list[int]) -> list[list[int]]:
    """All subsets of a list of distinct numbers."""
    result: list[list[int]] = []
    chosen: list[int] = []

    def backtrack(i: int) -> None:
        if i == len(nums):
            result.append(chosen[:])
            return
        chosen.append(nums[i])
        backtrack(i + 1)
        chosen.pop()
        backtrack(i + 1)

    backtrack(0)
    return result
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function subsets(nums: number[]): number[][] {
  const result: number[][] = [];
  const chosen: number[] = [];

  const backtrack = (i: number): void => {
    if (i === nums.length) {
      result.push([...chosen]);
      return;
    }
    chosen.push(nums[i]);
    backtrack(i + 1);
    chosen.pop();
    backtrack(i + 1);
  };

  backtrack(0);
  return result;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'three', name: 'Three items', inputDisplay: 'nums=[2,5,8]', args: [[2,5,8]], expected: [[2,5,8],[2,5],[2,8],[2],[5,8],[5],[8],[]], unorderedArray: true },
    { id: 'one', name: 'One item', inputDisplay: 'nums=[7]', args: [[7]], expected: [[7],[]], unorderedArray: true },
    { id: 'empty', name: 'Empty list', inputDisplay: 'nums=[]', args: [[]], expected: [[]], unorderedArray: true },
    { id: 'neg', name: 'Negative and zero', inputDisplay: 'nums=[-1,0]', args: [[-1,0]], expected: [[],[-1],[0],[-1,0]], unorderedArray: true },
    { id: 'unsorted', name: 'Unsorted input', inputDisplay: 'nums=[9,1,4]', args: [[9,1,4]], expected: [[],[9],[1],[4],[9,1],[9,4],[1,4],[9,1,4]], unorderedArray: true },
  ],
  complexity: { bruteForce: 'O(n · 2^n) time: one pass over n items per bitmask', optimal: 'O(n · 2^n) time, O(n) stack besides the output' },
  trace,
};

export default spec;
