import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone, TreePanel } from '@/visuals/algo/types';

interface Input {
  courses: number[][];
  budget: number;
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
    { label: 'Two or three per course', input: { courses: [[4, 9], [8, 12, 15], [3, 6]], budget: 20 } },
    { label: 'Too poor', input: { courses: [[9, 11], [8]], budget: 10 } },
    { label: 'Money to spare', input: { courses: [[1, 2], [3, 4]], budget: 50 } },
  ],
  validate: ({ courses, budget }) =>
    !Array.isArray(courses) || courses.length < 1 || courses.length > 3 || courses.some((c) => !Array.isArray(c) || c.length < 1 || c.length > 3 || c.some((p) => !Number.isInteger(p) || p < 0 || p > 99))
      ? 'Use 1 to 3 courses with 1 to 3 whole prices each (0 to 99).'
      : !Number.isInteger(budget) || budget < 0 || budget > 300
        ? 'Budget must be a whole number from 0 to 300.'
        : null,
  frames: ({ courses, budget }) => {
    const frames: Frame[] = [];
    const tree = makeTree(`${budget}`);
    const meal: number[] = [];
    const results: number[][] = [];

    const show = (title: string, note: string, code?: Frame['code'], result?: unknown) =>
      frames.push({
        title,
        note,
        code,
        panels: [
          tree.panel('Node = money left, edge = price'),
          { kind: 'stack', label: 'Current meal', items: meal.map((value) => ({ value, tone: 'active' as const })) },
          { kind: 'queue', label: 'Meals found', items: results.map((m) => ({ value: m.join('+'), tone: 'done' as const })) },
        ],
        vars: { course: meal.length, found: results.length },
        ...(result === undefined ? {} : { result }),
      });

    show('Root: nothing ordered', `One level per course, one branch per dish. We start with ${budget}.`, { ts: 'backtrack(0, budget);', py: 'backtrack(0, budget)' });
    const walk = (node: string, course: number, left: number): void => {
      if (course === courses.length) {
        results.push([...meal]);
        tree.at(node).tone = 'done';
        show(`Leaf reached: ${meal.join(' + ')}`, 'Every course has a dish, and we never overspent, so this leaf is an answer.', { ts: 'result.push([...meal]);', py: 'result.append(meal[:])' });
        return;
      }
      for (const price of courses[course]) {
        if (price > left) {
          const cut = tree.add(node, '✗', `${price}`, 'bad');
          show(`Prune: ${price} is more than the ${left} left`, 'Later courses can only cost more money, never give it back. Nothing under this branch can work.', { ts: 'if (price > left) continue;', py: 'if price > left:' });
          tree.at(cut).badge = 'over';
          continue;
        }
        const child = tree.add(node, `${left - price}`, `${price}`);
        meal.push(price);
        show(`Course ${course + 1}: take the ${price}`, `${left - price} left for the remaining ${courses.length - course - 1} course(s).`, { ts: 'meal.push(price);', py: 'meal.append(price)' });
        walk(child, course + 1, left - price);
        meal.pop();
        if (tree.at(child).tone !== 'done') tree.at(child).tone = 'mute';
      }
    };
    walk('n0', 0, budget);
    tree.at('n0').tone = 'mute';
    show(`${results.length} meals fit`, 'Every green leaf is one answer. Red stubs are branches that were never grown.', { ts: 'return result;', py: 'return result' }, results);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/backtracking/solution-space-trees',
  title: 'Meals Within Budget',
  entryFnName: 'affordableMeals',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def affordable_meals(courses: list[list[int]], budget: int) -> list[list[int]]:
    """One price per course, total no more than the budget."""
    result: list[list[int]] = []
    meal: list[int] = []

    def backtrack(course: int, left: int) -> None:
        if course == len(courses):
            result.append(meal[:])
            return
        for price in courses[course]:
            if price > left:
                continue
            meal.append(price)
            backtrack(course + 1, left - price)
            meal.pop()

    backtrack(0, budget)
    return result
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function affordableMeals(courses: number[][], budget: number): number[][] {
  const result: number[][] = [];
  const meal: number[] = [];

  const backtrack = (course: number, left: number): void => {
    if (course === courses.length) {
      result.push([...meal]);
      return;
    }
    for (const price of courses[course]) {
      if (price > left) continue;
      meal.push(price);
      backtrack(course + 1, left - price);
      meal.pop();
    }
  };

  backtrack(0, budget);
  return result;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'normal', name: 'Three courses', inputDisplay: 'courses=[[4,9],[8,12,15],[3,6]], budget=20', args: [[[4,9],[8,12,15],[3,6]], 20], expected: [[4,8,3],[4,8,6],[4,12,3],[9,8,3]], unorderedArray: 'outer' },
    { id: 'poor', name: 'Nothing fits', inputDisplay: 'courses=[[9,11],[8]], budget=10', args: [[[9,11],[8]], 10], expected: [], unorderedArray: 'outer' },
    { id: 'exact', name: 'Exactly on budget', inputDisplay: 'courses=[[5],[5]], budget=10', args: [[[5],[5]], 10], expected: [[5,5]], unorderedArray: 'outer' },
    { id: 'same', name: 'Two dishes, same price', inputDisplay: 'courses=[[2,2]], budget=2', args: [[[2,2]], 2], expected: [[2],[2]], unorderedArray: 'outer' },
    { id: 'empty', name: 'No courses', inputDisplay: 'courses=[], budget=5', args: [[], 5], expected: [[]], unorderedArray: 'outer' },
    { id: 'free', name: 'Free dish, zero budget', inputDisplay: 'courses=[[0,1]], budget=0', args: [[[0,1]], 0], expected: [[0]], unorderedArray: 'outer' },
  ],
  complexity: { bruteForce: 'O(c · k^c): build all k^c meals, then filter', optimal: 'O(c · k^c) worst case, less with pruning; O(c) stack' },
  trace,
};

export default spec;
