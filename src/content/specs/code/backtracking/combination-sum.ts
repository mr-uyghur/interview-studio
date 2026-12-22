import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone, TreePanel } from '@/visuals/algo/types';

interface Input {
  candidates: number[];
  target: number;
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
    { label: 'Two answers', input: { candidates: [5, 3, 4], target: 10 } },
    { label: 'Nothing fits', input: { candidates: [4, 6], target: 7 } },
    { label: 'One coin, repeated', input: { candidates: [2], target: 8 } },
  ],
  validate: ({ candidates, target }) =>
    !Array.isArray(candidates) || candidates.length < 1 || candidates.length > 4 || candidates.some((x) => !Number.isInteger(x) || x < 2 || x > 20) || new Set(candidates).size !== candidates.length
      ? 'Use 1 to 4 different whole numbers from 2 to 20.'
      : !Number.isInteger(target) || target < 1 || target > 10
        ? 'Target must be a whole number from 1 to 10.'
        : null,
  frames: ({ candidates, target }) => {
    const frames: Frame[] = [];
    const tree = makeTree(`${target}`);
    const nums = [...candidates].sort((a, b) => a - b);
    const combo: number[] = [];
    const results: number[][] = [];

    const show = (title: string, note: string, start: number | null, code?: Frame['code'], result?: unknown) =>
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            label: 'Sorted candidates (faded = no longer allowed)',
            values: [...nums],
            tones: start === null ? {} : Object.fromEntries(nums.map((_, i) => [i, i < start ? 'mute' : 'idle'] as const)),
          },
          tree.panel('Node = amount left'),
          { kind: 'stack', label: 'Current combination', items: combo.map((value) => ({ value, tone: 'active' as const })) },
          { kind: 'queue', label: 'Found', items: results.map((r) => ({ value: r.join('+'), tone: 'done' as const })) },
        ],
        vars: { left: target - combo.reduce((a, b) => a + b, 0), found: results.length },
        ...(result === undefined ? {} : { result }),
      });

    show('Sort, then start at the target', 'Sorting lets one failed candidate end the whole loop.', 0, { ts: 'const nums = [...candidates].sort((a, b) => a - b);', py: 'nums = sorted(candidates)' });
    const walk = (node: string, start: number, remaining: number): void => {
      if (remaining === 0) {
        results.push([...combo]);
        tree.at(node).tone = 'done';
        show(`Hit zero: ${combo.join(' + ')}`, 'The picks add up to the target exactly. Save a copy.', start, { ts: 'result.push([...combo]);', py: 'result.append(combo[:])' });
        return;
      }
      for (let i = start; i < nums.length; i++) {
        if (nums[i] > remaining) {
          const cut = tree.add(node, '✗', `+${nums[i]}`, 'bad');
          tree.at(cut).badge = 'too big';
          show(`${nums[i]} is over the ${remaining} left: stop the loop`, 'Everything after it is even larger, so this one test rules out all of them.', i, { ts: 'if (nums[i] > remaining) break;', py: 'if nums[i] > remaining:' });
          break;
        }
        const child = tree.add(node, `${remaining - nums[i]}`, `+${nums[i]}`);
        combo.push(nums[i]);
        show(`Take ${nums[i]}`, `The next pick may be ${nums[i]} again or anything larger. Smaller ones already had their turn.`, i, { ts: 'combo.push(nums[i]);', py: 'combo.append(nums[i])' });
        walk(child, i, remaining - nums[i]);
        combo.pop();
        if (tree.at(child).tone !== 'done') tree.at(child).tone = 'mute';
      }
    };
    walk('n0', 0, target);
    tree.at('n0').tone = 'mute';
    show(`${results.length} combination(s)`, 'Picks never go down in size, so no combination appears twice in a different order.', null, { ts: 'return result;', py: 'return result' }, results);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/backtracking/combination-sum',
  title: 'Combination Sum',
  entryFnName: 'combinationSum',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def combination_sum(candidates: list[int], target: int) -> list[list[int]]:
    """Every multiset of candidates that adds up to target."""
    nums = sorted(candidates)
    result: list[list[int]] = []
    combo: list[int] = []

    def backtrack(start: int, remaining: int) -> None:
        if remaining == 0:
            result.append(combo[:])
            return
        for i in range(start, len(nums)):
            if nums[i] > remaining:
                break
            combo.append(nums[i])
            backtrack(i, remaining - nums[i])
            combo.pop()

    backtrack(0, target)
    return result
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function combinationSum(candidates: number[], target: number): number[][] {
  const nums = [...candidates].sort((a, b) => a - b);
  const result: number[][] = [];
  const combo: number[] = [];

  const backtrack = (start: number, remaining: number): void => {
    if (remaining === 0) {
      result.push([...combo]);
      return;
    }
    for (let i = start; i < nums.length; i++) {
      if (nums[i] > remaining) break;
      combo.push(nums[i]);
      backtrack(i, remaining - nums[i]);
      combo.pop();
    }
  };

  backtrack(0, target);
  return result;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'two', name: 'Two answers', inputDisplay: 'candidates=[5,3,4], target=10', args: [[5,3,4], 10], expected: [[3,3,4],[5,5]], unorderedArray: true },
    { id: 'none', name: 'Nothing fits', inputDisplay: 'candidates=[4,6], target=7', args: [[4,6], 7], expected: [], unorderedArray: true },
    { id: 'small', name: 'Target below every candidate', inputDisplay: 'candidates=[5], target=3', args: [[5], 3], expected: [], unorderedArray: true },
    { id: 'repeat', name: 'One number, repeated', inputDisplay: 'candidates=[2], target=8', args: [[2], 8], expected: [[2,2,2,2]], unorderedArray: true },
    { id: 'single', name: 'Target is a candidate', inputDisplay: 'candidates=[7,2,3], target=7', args: [[7,2,3], 7], expected: [[2,2,3],[7]], unorderedArray: true },
    { id: 'many', name: 'Several overlaps', inputDisplay: 'candidates=[2,3,5], target=8', args: [[2,3,5], 8], expected: [[2,2,2,2],[2,3,3],[3,5]], unorderedArray: true },
  ],
  complexity: { bruteForce: 'Exponential: try every ordered sequence, then remove duplicates', optimal: 'O(n^(t/m)) upper bound (t target, m smallest), O(t/m) stack' },
  trace,
};

export default spec;
