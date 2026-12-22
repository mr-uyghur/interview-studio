import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  schedule: number[][][];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Three calendars', input: { schedule: [[[1, 4], [10, 12]], [[2, 6], [15, 17]], [[5, 7], [11, 13]]] } },
    { label: 'Never free together', input: { schedule: [[[1, 8]], [[3, 5], [8, 11]]] } },
    { label: 'One person', input: { schedule: [[[2, 3], [6, 8], [9, 10]]] } },
  ],
  validate: ({ schedule }) => {
    if (!Array.isArray(schedule) || schedule.length < 1 || schedule.length > 4 || !schedule.every(Array.isArray)) return 'Use 1 to 4 people.';
    const all = schedule.flat();
    if (all.length < 1 || all.length > 10) return 'Use 1 to 10 meetings in total.';
    if (all.some((m) => !Array.isArray(m) || m.length !== 2 || !m.every(Number.isInteger) || m[0] >= m[1] || m[0] < 0 || m[1] > 40))
      return 'Each meeting is [start, end] with 0 ≤ start < end ≤ 40.';
    return schedule.some((p) => p.some((m, i) => i > 0 && m[0] < p[i - 1][1]))
      ? "Each person's meetings must be sorted and must not overlap."
      : null;
  },
  frames: ({ schedule }) => {
    const frames: Frame[] = [];
    const all = schedule.flat();
    const min = Math.min(...all.map((m) => m[0]));
    const max = Math.max(...all.map((m) => m[1]));
    const tones: Record<string, Tone> = {};
    const free: number[][] = [];
    const heap: number[][] = [];
    schedule.forEach((p, person) => p.length && heap.push([p[0][0], person, 0]));
    const sortHeap = () => heap.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    let reach = -Infinity;

    const show = (title: string, note: string, code: Frame['code'], done = false) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'intervals',
            label: 'Busy per person, then shared free time',
            min,
            max,
            items: [
              ...schedule.flatMap((p, person) =>
                p.map(([start, end], i) => ({ start, end, row: person, id: `${person}-${i}`, label: `P${person + 1} ${start}-${end}`, tone: tones[`${person}-${i}`] }))
              ),
              ...free.map(([start, end], k) => ({ start, end, row: schedule.length, id: `f${k}`, label: `free ${start}-${end}`, tone: 'done' as Tone })),
            ],
            cursors: done || reach === -Infinity ? [] : [{ at: reach, label: `busy until ${reach}` }],
          },
          { kind: 'queue', label: 'Heap: next meeting of each person', items: heap.map(([start, person]) => ({ value: `P${person + 1} at ${start}`, id: `q${person}` })) },
        ],
        ...(done ? { result: free.map((f) => [...f]) } : {}),
      });
    };

    sortHeap();
    show('One entry per person in the heap', 'Each calendar is already sorted, so only its first unread meeting can be the next one overall.', { ts: 'if (person.length) heap.push([person[0][0], p, 0]);', py: 'heap = [(person[0][0], p, 0) for p, person in enumerate(schedule) if person]' });
    while (heap.length) {
      const [start, person, i] = heap.shift()!;
      const end = schedule[person][i][1];
      const gap = reach !== -Infinity && start > reach;
      const before = reach;
      if (gap) free.push([reach, start]);
      reach = Math.max(reach, end);
      tones[`${person}-${i}`] = 'active';
      if (i + 1 < schedule[person].length) heap.push([schedule[person][i + 1][0], person, i + 1]);
      sortHeap();
      show(
        gap ? `Gap ${before} to ${start}: everyone is free` : `Take P${person + 1}'s ${start}-${end}`,
        gap
          ? 'This is the earliest unread start of anyone, and it is past every end seen so far.'
          : end > before ? `No gap before it. Someone is now busy until ${reach}.` : `It ends inside time already covered, so ${reach} stands.`,
        gap ? { ts: 'if (start > reach && reach !== -Infinity) free.push([reach, start]);', py: 'free.append([reach, start])' } : { ts: 'reach = Math.max(reach, end);', py: 'reach = max(reach, end)' }
      );
      tones[`${person}-${i}`] = 'mute';
    }
    show(free.length ? `${free.length} shared gap${free.length === 1 ? '' : 's'}` : 'No shared gap', 'Time before the first meeting and after the last has no end, so it is left out.', { ts: 'return free;', py: 'return free' }, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/intervals/employee-free-time',
  title: 'Employee Free Time',
  entryFnName: 'employeeFreeTime',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def employee_free_time(schedule: list[list[list[int]]]) -> list[list[int]]:
    """Finite gaps when nobody is busy. Each person's meetings are sorted."""
    heap = [(person[0][0], p, 0) for p, person in enumerate(schedule) if person]
    heapq.heapify(heap)
    free = []
    reach = float("-inf")

    while heap:
        start, p, i = heapq.heappop(heap)
        end = schedule[p][i][1]
        if start > reach and reach != float("-inf"):
            free.append([reach, start])
        reach = max(reach, end)
        if i + 1 < len(schedule[p]):
            heapq.heappush(heap, (schedule[p][i + 1][0], p, i + 1))

    return free
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function employeeFreeTime(schedule: number[][][]): number[][] {
  const heap = new MinHeap<number[]>((a, b) => a[0] - b[0]);
  schedule.forEach((person, p) => {
    if (person.length) heap.push([person[0][0], p, 0]);
  });
  const free: number[][] = [];
  let reach = -Infinity;

  while (heap.size > 0) {
    const [start, p, i] = heap.pop()!;
    const end = schedule[p][i][1];
    if (start > reach && reach !== -Infinity) free.push([reach, start]);
    reach = Math.max(reach, end);
    if (i + 1 < schedule[p].length) heap.push([schedule[p][i + 1][0], p, i + 1]);
  }

  return free;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'three', name: 'Three calendars', inputDisplay: '[[[1,4],[10,12]],[[2,6],[15,17]],[[5,7],[11,13]]]', args: [[[[1, 4], [10, 12]], [[2, 6], [15, 17]], [[5, 7], [11, 13]]]], expected: [[7, 10], [13, 15]] },
    { id: 'none', name: 'Never free together', inputDisplay: '[[[1,8]],[[3,5],[8,11]]]', args: [[[[1, 8]], [[3, 5], [8, 11]]]], expected: [] },
    { id: 'one', name: 'One person', inputDisplay: '[[[2,3],[6,8],[9,10]]]', args: [[[[2, 3], [6, 8], [9, 10]]]], expected: [[3, 6], [8, 9]] },
    { id: 'idle', name: 'Someone has no meetings', inputDisplay: '[[],[[1,2],[4,5]]]', args: [[[], [[1, 2], [4, 5]]]], expected: [[2, 4]] },
    { id: 'same', name: 'Identical calendars', inputDisplay: '[[[1,2],[5,6]],[[1,2],[5,6]]]', args: [[[[1, 2], [5, 6]], [[1, 2], [5, 6]]]], expected: [[2, 5]] },
    { id: 'nest', name: 'A long meeting hides gaps', inputDisplay: '[[[1,3],[6,7]],[[2,20]]]', args: [[[[1, 3], [6, 7]], [[2, 20]]]], expected: [] },
  ],
  complexity: { bruteForce: 'O(n log n) time, O(n) space', optimal: 'O(n log k) time, O(k) space plus output' },
  trace,
};

export default spec;
