import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  numCourses: number;
  prerequisites: [number, number][];
}

const PRESETS: { label: string; input: Input; at: [number, number][] }[] = [
  {
    label: 'Two routes to one course',
    input: { numCourses: 5, prerequisites: [[1, 0], [2, 0], [3, 1], [3, 2], [4, 3]] },
    at: [[0, 0.5], [0.33, 0], [0.33, 1], [0.67, 0.5], [1, 0.5]],
  },
  {
    label: 'Circular requirement',
    input: { numCourses: 4, prerequisites: [[1, 0], [2, 1], [3, 2], [1, 3]] },
    at: [[0, 0.5], [0.34, 0.5], [0.9, 0], [0.9, 1]],
  },
  {
    label: 'Two separate tracks',
    input: { numCourses: 4, prerequisites: [[1, 0], [3, 2]] },
    at: [[0.15, 0.15], [0.85, 0.15], [0.15, 0.85], [0.85, 0.85]],
  },
];

const trace: AlgoTrace<Input> = {
  presets: PRESETS.map(({ label, input }) => ({ label, input })),
  validate: ({ numCourses: n, prerequisites }) => {
    if (!Number.isInteger(n) || n < 1 || n > 8) return 'Use 1 to 8 courses.';
    const course = (v: number) => Number.isInteger(v) && v >= 0 && v < n;
    if (!Array.isArray(prerequisites) || prerequisites.length > 12) return 'Use at most 12 pairs.';
    return prerequisites.every((p) => Array.isArray(p) && course(p[0]) && course(p[1])) ? null : 'Each pair is [course, needed first] with numbers below numCourses.';
  },
  frames: ({ numCourses: n, prerequisites }) => {
    const frames: Frame[] = [];
    const layout = PRESETS.find((p) => JSON.stringify(p.input) === JSON.stringify({ numCourses: n, prerequisites }))?.at;
    const unlocks: number[][] = Array.from({ length: n }, () => []);
    for (const [course, before] of prerequisites) unlocks[before].push(course);
    const state = Array<number>(n).fill(0);
    const path: number[] = [];
    let closing: [number, number] | null = null;

    const show = (title: string, note: string, code: Frame['code'], extra: Partial<Frame> = {}) => {
      const tone = (c: number): Tone => {
        if (closing && c === closing[1]) return 'bad';
        if (state[c] === 1) return c === path[path.length - 1] ? 'active' : 'compare';
        return state[c] === 2 ? 'done' : 'idle';
      };
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'graph',
            label: 'Arrow: finish this, then that',
            nodes: Array.from({ length: n }, (_, c) => ({
              id: String(c),
              tone: tone(c),
              ...(layout ? { x: layout[c][0], y: layout[c][1] } : {}),
            })),
            edges: prerequisites.map(([course, before]) => ({
              from: String(before),
              to: String(course),
              directed: true,
              tone: closing && closing[0] === before && closing[1] === course ? ('bad' as const) : undefined,
            })),
          },
          { kind: 'stack', label: 'Current path (top is where we are)', items: path.map((c) => ({ value: c, tone: 'compare' as const })) },
          { kind: 'array', label: 'state: 0 new · 1 on path · 2 cleared', values: [...state] },
        ],
        ...extra,
      });
    };

    const visit = (course: number, from: number | null): boolean => {
      if (state[course] === 1) {
        closing = [from!, course];
        show(`Back to ${course}, which is still on the path`, `The path from ${course} leads to ${from} and back to ${course}. That is a cycle.`, { ts: 'if (state[course] === 1) return true;', py: 'if state[course] == 1:' });
        return true;
      }
      if (state[course] === 2) {
        show(`${course} is already cleared`, 'Everything after it was explored and held no cycle. Do not walk it again.', { ts: 'if (state[course] === 2) return false;', py: 'if state[course] == 2:' });
        return false;
      }
      state[course] = 1;
      path.push(course);
      show(`Enter course ${course}`, 'Mark it as on the path, then follow every course it unlocks.', { ts: 'state[course] = 1;', py: 'state[course] = 1' });
      for (const next of unlocks[course]) if (visit(next, course)) return true;
      state[course] = 2;
      path.pop();
      show(`Clear course ${course}`, unlocks[course].length ? 'All paths out of it ended safely.' : 'It unlocks nothing, so no cycle can pass through it.', { ts: 'state[course] = 2;', py: 'state[course] = 2' });
      return false;
    };

    show('Every course starts unvisited', 'Run a depth-first search from each course, skipping ones already cleared.', { ts: 'const state = new Array<number>(numCourses).fill(0); // 0 new, 1 on the path, 2 cleared', py: 'state = [0] * num_courses  # 0 new, 1 on the path, 2 cleared' });
    for (let course = 0; course < n; course++) {
      if (state[course] !== 0) continue;
      if (visit(course, null)) {
        show('The courses cannot all be finished', 'Each course on the loop needs another one on it first.', { ts: 'if (hasCycle(course)) return false;', py: 'return False@@3' }, { result: false });
        return frames;
      }
    }
    show('No search ran into its own path', 'No cycle exists, so every course can be finished.', { ts: 'return true;', py: 'return True@@3' }, { result: true });
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/graphs/course-schedule',
  title: 'Course Schedule',
  entryFnName: 'canFinish',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def can_finish(num_courses: int, prerequisites: list[list[int]]) -> bool:
    """True when every course can be taken after its prerequisites."""
    unlocks = [[] for _ in range(num_courses)]
    for course, before in prerequisites:
        unlocks[before].append(course)

    state = [0] * num_courses  # 0 new, 1 on the path, 2 cleared

    def has_cycle(course):
        if state[course] == 1:
            return True
        if state[course] == 2:
            return False
        state[course] = 1
        for nxt in unlocks[course]:
            if has_cycle(nxt):
                return True
        state[course] = 2
        return False

    for course in range(num_courses):
        if has_cycle(course):
            return False
    return True
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function canFinish(numCourses: number, prerequisites: number[][]): boolean {
  const unlocks: number[][] = Array.from({ length: numCourses }, () => []);
  for (const [course, before] of prerequisites) unlocks[before].push(course);

  const state = new Array<number>(numCourses).fill(0); // 0 new, 1 on the path, 2 cleared

  function hasCycle(course: number): boolean {
    if (state[course] === 1) return true;
    if (state[course] === 2) return false;
    state[course] = 1;
    for (const next of unlocks[course]) {
      if (hasCycle(next)) return true;
    }
    state[course] = 2;
    return false;
  }

  for (let course = 0; course < numCourses; course++) {
    if (hasCycle(course)) return false;
  }
  return true;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'diamond', name: 'Two routes to one course', inputDisplay: '5 courses', args: [5, [[1, 0], [2, 0], [3, 1], [3, 2], [4, 3]]], expected: true },
    { id: 'loop', name: 'Loop after a start', inputDisplay: '4 courses', args: [4, [[1, 0], [2, 1], [3, 2], [1, 3]]], expected: false },
    { id: 'none', name: 'No prerequisites', inputDisplay: '3, []', args: [3, []], expected: true },
    { id: 'self', name: 'Needs itself', inputDisplay: '1, [[0,0]]', args: [1, [[0, 0]]], expected: false },
    { id: 'pair', name: 'Mutual pair in a second piece', inputDisplay: '4 courses', args: [4, [[1, 0], [3, 2], [2, 3]]], expected: false },
    { id: 'back', name: 'High labels come first', inputDisplay: '3 courses', args: [3, [[0, 1], [1, 2]]], expected: true },
    { id: 'dupe', name: 'Repeated pair', inputDisplay: '2, [[1,0],[1,0]]', args: [2, [[1, 0], [1, 0]]], expected: true },
  ],
  complexity: { bruteForce: 'Exponential time: DFS from every course with no memory', optimal: 'O(V + E) time, O(V + E) space' },
  trace,
};

export default spec;
