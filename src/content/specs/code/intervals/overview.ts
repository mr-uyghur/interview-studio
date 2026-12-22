import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  intervals: number[][];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Mixed bag', input: { intervals: [[9, 13], [2, 7], [16, 19], [4, 10], [5, 6]] } },
    { label: 'Far apart', input: { intervals: [[8, 10], [1, 3]] } },
    { label: 'All the same', input: { intervals: [[2, 9], [2, 9]] } },
  ],
  validate: ({ intervals }) =>
    !Array.isArray(intervals) || intervals.length < 1 || intervals.length > 8
      ? 'Use 1 to 8 intervals.'
      : intervals.some((m) => !Array.isArray(m) || m.length !== 2 || !m.every(Number.isInteger) || m[0] > m[1] || m[0] < 0 || m[1] > 40)
        ? 'Each interval is [start, end] with 0 ≤ start ≤ end ≤ 40.'
        : null,
  frames: ({ intervals }) => {
    const frames: Frame[] = [];
    const min = Math.min(...intervals.map((m) => m[0]));
    const max = Math.max(min + 1, ...intervals.map((m) => m[1]));
    const items = intervals.map(([start, end], k) => ({ start, end, id: `i${k}` }));
    let order = [...items];
    const tones: Record<string, Tone> = {};
    let total = 0;
    let reach = -Infinity;

    const show = (title: string, note: string, code: Frame['code'], done = false) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'intervals',
            label: 'Intervals',
            min,
            max,
            items: items.map((m) => ({ ...m, row: order.indexOf(m), tone: tones[m.id] })),
            cursors: done || reach === -Infinity ? [] : [{ at: reach, label: `reach ${reach}` }],
          },
        ],
        vars: { total },
        ...(done ? { result: total } : {}),
      });
    };

    show('How much of the line is covered?', 'Adding up lengths counts shared stretches twice.', { ts: 'let total = 0;', py: 'total = 0' });
    order = [...items].sort((a, b) => a.start - b.start);
    show('Sort by start', 'Everything covered so far now ends at one point, the reach.', { ts: 'const sorted = [...intervals].sort((a, b) => a[0] - b[0]);', py: 'for start, end in sorted(intervals):' });
    for (const m of order) {
      tones[m.id] = 'active';
      if (m.end > reach) {
        const from = Math.max(m.start, reach);
        const overlapped = m.start < reach;
        total += m.end - from;
        reach = m.end;
        show(
          `Add ${m.end - from}: from ${from} to ${m.end}`,
          overlapped ? `[${m.start}, ${m.end}] overlaps what we have, so only the part past the old reach counts.` : `[${m.start}, ${m.end}] is all new ground.`,
          { ts: 'total += end - Math.max(start, reach);', py: 'total += end - max(start, reach)' }
        );
      } else {
        show(`[${m.start}, ${m.end}] adds nothing`, `It ends by ${reach}, so it is already covered.`, { ts: 'if (end > reach) {', py: 'if end > reach:' });
      }
      tones[m.id] = 'done';
    }
    show(`${total} units covered`, 'One sort, one pass, two variables.', { ts: 'return total;', py: 'return total' }, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/intervals/overview',
  title: 'Covered Length',
  entryFnName: 'coveredLength',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def covered_length(intervals: list[list[int]]) -> int:
    """Total length covered by at least one interval."""
    total = 0
    reach = float("-inf")

    for start, end in sorted(intervals):
        if end > reach:
            total += end - max(start, reach)
            reach = end

    return total
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function coveredLength(intervals: number[][]): number {
  const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
  let total = 0;
  let reach = -Infinity;

  for (const [start, end] of sorted) {
    if (end > reach) {
      total += end - Math.max(start, reach);
      reach = end;
    }
  }

  return total;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'mixed', name: 'Mixed bag', inputDisplay: '[[9,13],[2,7],[16,19],[4,10],[5,6]]', args: [[[9, 13], [2, 7], [16, 19], [4, 10], [5, 6]]], expected: 14 },
    { id: 'empty', name: 'Nothing', inputDisplay: '[]', args: [[]], expected: 0 },
    { id: 'same', name: 'Identical', inputDisplay: '[[2,9],[2,9]]', args: [[[2, 9], [2, 9]]], expected: 7 },
    { id: 'touch', name: 'Touching', inputDisplay: '[[1,3],[3,5]]', args: [[[1, 3], [3, 5]]], expected: 4 },
    { id: 'apart', name: 'Far apart', inputDisplay: '[[8,10],[1,3]]', args: [[[8, 10], [1, 3]]], expected: 4 },
    { id: 'neg', name: 'Negative starts', inputDisplay: '[[-5,-2],[-3,1]]', args: [[[-5, -2], [-3, 1]]], expected: 6 },
  ],
  complexity: { bruteForce: 'O(n · range) time, O(range) space', optimal: 'O(n log n) time, O(n) space' },
  trace,
};

export default spec;
