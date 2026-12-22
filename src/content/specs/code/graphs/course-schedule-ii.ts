import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  numCourses: number;
  prerequisites: [number, number][];
}

const PRESETS: { label: string; input: Input; at: [number, number][] }[] = [
  {
    label: 'Six course plan',
    input: { numCourses: 6, prerequisites: [[2, 0], [2, 1], [3, 2], [4, 2], [5, 3], [5, 4]] },
    at: [[0, 0], [0, 1], [0.33, 0.5], [0.67, 0], [0.67, 1], [1, 0.5]],
  },
  {
    label: 'Loop after the first course',
    input: { numCourses: 4, prerequisites: [[1, 0], [2, 1], [3, 2], [1, 3]] },
    at: [[0, 0.5], [0.34, 0.5], [0.9, 0], [0.9, 1]],
  },
  { label: 'No rules', input: { numCourses: 3, prerequisites: [] }, at: [[0.1, 0.5], [0.5, 0.5], [0.9, 0.5]] },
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
    const missing = Array<number>(n).fill(0);
    for (const [course, before] of prerequisites) {
      unlocks[before].push(course);
      missing[course]++;
    }
    const queue = missing.map((_, c) => c).filter((c) => missing[c] === 0);
    const order: number[] = [];
    let current: number | null = null;

    const show = (title: string, note: string, code: Frame['code'], extra: Partial<Frame> = {}) => {
      const tone = (c: number): Tone => (c === current ? 'active' : queue.includes(c) ? 'compare' : order.includes(c) ? 'done' : 'idle');
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'graph',
            label: 'Badge = prerequisites not yet taken',
            nodes: Array.from({ length: n }, (_, c) => ({
              id: String(c),
              tone: tone(c),
              badge: String(missing[c]),
              ...(layout ? { x: layout[c][0], y: layout[c][1] } : {}),
            })),
            edges: prerequisites.map(([course, before]) => ({ from: String(before), to: String(course), directed: true, tone: before === current ? ('active' as const) : undefined })),
          },
          { kind: 'queue', label: 'Ready to take', items: queue.map((c) => ({ id: String(c), value: c, tone: 'compare' as const })) },
          { kind: 'array', label: 'order', values: [...order], hideIndex: true },
        ],
        vars: { taken: order.length, total: n },
        ...extra,
      });
    };

    show(
      queue.length ? `Ready from the start: ${queue.join(', ')}` : 'No course is free to start',
      'A course with nothing missing goes into the queue.',
      { ts: 'const queue = new Deque<number>();', py: 'queue = deque(c for c in range(num_courses) if missing[c] == 0)' }
    );

    while (queue.length > 0) {
      current = queue.shift()!;
      order.push(current);
      show(`Take course ${current}`, 'All its prerequisites are already in the order, so appending it is safe.', { ts: 'order.push(course);', py: 'order.append(course)' });
      for (const next of unlocks[current]) {
        missing[next]--;
        if (missing[next] === 0) {
          queue.push(next);
          show(`Course ${next} is now unlocked`, `Course ${current} was its last missing prerequisite.`, { ts: 'if (missing[next] === 0) queue.pushBack(next);', py: 'queue.append(nxt)' });
        } else {
          show(`Course ${next} still needs ${missing[next]} more`, 'One prerequisite is crossed off. It has to wait.', { ts: 'missing[next]--;', py: 'missing[nxt] -= 1' });
        }
      }
      current = null;
    }

    const ok = order.length === n;
    show(
      ok ? 'Every course is in the order' : `Only ${order.length} of ${n} courses could be taken`,
      ok ? 'Each one was appended after everything it needs.' : 'The rest wait on a loop. A partial order is not an answer, so return an empty array.',
      { ts: 'return order.length === numCourses ? order : [];', py: 'return order if len(order) == num_courses else []' },
      { result: ok ? [...order] : [] }
    );
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/graphs/course-schedule-ii',
  title: 'Course Schedule II',
  entryFnName: 'findOrder',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def find_order(num_courses: int, prerequisites: list[list[int]]) -> list[int]:
    """An order that respects every prerequisite, or [] if none exists."""
    unlocks = [[] for _ in range(num_courses)]
    missing = [0] * num_courses
    for course, before in prerequisites:
        unlocks[before].append(course)
        missing[course] += 1

    queue = deque(c for c in range(num_courses) if missing[c] == 0)
    order = []

    while queue:
        course = queue.popleft()
        order.append(course)
        for nxt in unlocks[course]:
            missing[nxt] -= 1
            if missing[nxt] == 0:
                queue.append(nxt)

    return order if len(order) == num_courses else []
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function findOrder(numCourses: number, prerequisites: number[][]): number[] {
  const unlocks: number[][] = Array.from({ length: numCourses }, () => []);
  const missing = new Array<number>(numCourses).fill(0);
  for (const [course, before] of prerequisites) {
    unlocks[before].push(course);
    missing[course]++;
  }

  const queue = new Deque<number>();
  for (let c = 0; c < numCourses; c++) {
    if (missing[c] === 0) queue.pushBack(c);
  }
  const order: number[] = [];

  while (queue.size > 0) {
    const course = queue.popFront()!;
    order.push(course);
    for (const next of unlocks[course]) {
      missing[next]--;
      if (missing[next] === 0) queue.pushBack(next);
    }
  }

  return order.length === numCourses ? order : [];
}
`,
      },
    ],
  },
  testCases: [
    { id: 'chain', name: 'Straight chain', inputDisplay: '4 courses', args: [4, [[1, 0], [2, 1], [3, 2]]], expected: [0, 1, 2, 3] },
    { id: 'reverse', name: 'Highest label first', inputDisplay: '4 courses', args: [4, [[0, 1], [1, 2], [2, 3]]], expected: [3, 2, 1, 0] },
    { id: 'extra', name: 'Extra shortcuts', inputDisplay: '4 courses', args: [4, [[1, 0], [2, 0], [2, 1], [3, 2], [3, 0]]], expected: [0, 1, 2, 3] },
    { id: 'loop', name: 'Three-course loop', inputDisplay: '3 courses', args: [3, [[1, 0], [2, 1], [0, 2]]], expected: [] },
    { id: 'partial', name: 'Loop beside a valid pair', inputDisplay: '4 courses', args: [4, [[1, 0], [2, 3], [3, 2]]], expected: [] },
    { id: 'one', name: 'One course', inputDisplay: '1, []', args: [1, []], expected: [0] },
    { id: 'self', name: 'Needs itself', inputDisplay: '1, [[0,0]]', args: [1, [[0, 0]]], expected: [] },
  ],
  complexity: { bruteForce: 'O(V × E) time: rescan the rules to find each next course', optimal: 'O(V + E) time, O(V + E) space' },
  trace,
};

export default spec;
