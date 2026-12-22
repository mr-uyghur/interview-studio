import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  intervals: number[][];
  newInterval: number[];
}

const valid = (m: number[]) => Array.isArray(m) && m.length === 2 && m.every(Number.isInteger) && m[0] >= 0 && m[0] <= m[1] && m[1] <= 40;

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Swallows two', input: { intervals: [[1, 3], [5, 8], [10, 12], [15, 18], [21, 23]], newInterval: [7, 15] } },
    { label: 'Fits in a gap', input: { intervals: [[2, 4], [12, 15]], newInterval: [7, 9] } },
    { label: 'Empty calendar', input: { intervals: [], newInterval: [5, 9] } },
  ],
  validate: ({ intervals, newInterval }) =>
    !Array.isArray(intervals) || intervals.length > 7
      ? 'Use at most 7 intervals.'
      : !intervals.every(valid) || !valid(newInterval)
        ? 'Each interval is [start, end] with 0 ≤ start ≤ end ≤ 40.'
        : intervals.some((m, i) => i > 0 && m[0] <= intervals[i - 1][1])
          ? 'The existing intervals must be sorted and must not overlap or touch.'
          : null,
  frames: ({ intervals, newInterval }) => {
    const frames: Frame[] = [];
    let [start, end] = newInterval;
    const out: number[][] = [];
    const all = [...intervals, newInterval];
    const min = Math.min(...all.map((m) => m[0]));
    const max = Math.max(min + 1, ...all.map((m) => m[1]));
    const tones: Record<number, Tone> = {};

    const show = (title: string, note: string, code: Frame['code'], done = false) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'intervals',
            label: 'Existing, then the new one',
            min,
            max,
            items: [
              ...intervals.map(([s, e], k) => ({ start: s, end: e, row: 0, id: `e${k}`, tone: tones[k] })),
              { start, end, row: 1, id: 'new', label: `new [${start}, ${end}]`, tone: 'active' as Tone },
            ],
          },
          {
            kind: 'intervals',
            label: 'Result',
            min,
            max,
            items: out.length ? out.map(([s, e], k) => ({ start: s, end: e, row: 0, id: `o${k}`, tone: 'done' as Tone })) : [],
          },
        ],
        ...(done ? { result: out.map((m) => [...m]) } : {}),
      });
    };

    let i = 0;
    show('One sorted list, one newcomer', 'The list splits into three runs: ends before the newcomer, touches it, starts after it.', { ts: 'let [start, end] = newInterval;', py: 'start, end = new_interval' });
    while (i < intervals.length && intervals[i][1] < start) {
      out.push(intervals[i]);
      tones[i] = 'mute';
      show(`[${intervals[i]}] ends before ${start}: copy it`, 'It cannot touch the newcomer, so it goes to the result unchanged.', { ts: 'result.push(intervals[i]);', py: 'result.append(intervals[i])' });
      i++;
    }
    while (i < intervals.length && intervals[i][0] <= end) {
      const [s, e] = intervals[i];
      start = Math.min(start, s);
      end = Math.max(end, e);
      tones[i] = 'mute';
      show(`[${s}, ${e}] touches: absorb it`, `The newcomer grows to [${start}, ${end}]. Check whether the next one starts by that end.`, { ts: 'end = Math.max(end, intervals[i][1]);', py: 'end = max(end, intervals[i][1])' });
      i++;
    }
    out.push([start, end]);
    show(`Nothing else starts by ${end}: place [${start}, ${end}]`, 'The list is sorted, so every later interval starts even further right.', { ts: 'result.push([start, end]);', py: 'result.append([start, end])' });
    for (; i < intervals.length; i++) {
      out.push(intervals[i]);
      tones[i] = 'mute';
    }
    show('Copy the tail', `${out.length} interval${out.length === 1 ? '' : 's'}, sorted and separate. No sorting was needed.`, { ts: 'return result.concat(intervals.slice(i));', py: 'return result + intervals[i:]' }, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/intervals/insert-interval',
  title: 'Insert Interval',
  entryFnName: 'insertInterval',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def insert_interval(intervals: list[list[int]], new_interval: list[int]) -> list[list[int]]:
    """Insert into a sorted, non-overlapping list, merging anything that touches."""
    start, end = new_interval
    result = []
    i = 0

    while i < len(intervals) and intervals[i][1] < start:
        result.append(intervals[i])
        i += 1
    while i < len(intervals) and intervals[i][0] <= end:
        start = min(start, intervals[i][0])
        end = max(end, intervals[i][1])
        i += 1
    result.append([start, end])

    return result + intervals[i:]
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function insertInterval(intervals: number[][], newInterval: number[]): number[][] {
  let [start, end] = newInterval;
  const result: number[][] = [];
  let i = 0;

  while (i < intervals.length && intervals[i][1] < start) {
    result.push(intervals[i]);
    i++;
  }
  while (i < intervals.length && intervals[i][0] <= end) {
    start = Math.min(start, intervals[i][0]);
    end = Math.max(end, intervals[i][1]);
    i++;
  }
  result.push([start, end]);

  return result.concat(intervals.slice(i));
}
`,
      },
    ],
  },
  testCases: [
    { id: 'two', name: 'Swallows two', inputDisplay: '[[1,3],[5,8],[10,12],[15,18],[21,23]], [7,15]', args: [[[1, 3], [5, 8], [10, 12], [15, 18], [21, 23]], [7, 15]], expected: [[1, 3], [5, 18], [21, 23]] },
    { id: 'gap', name: 'Fits in a gap', inputDisplay: '[[2,4],[12,15]], [7,9]', args: [[[2, 4], [12, 15]], [7, 9]], expected: [[2, 4], [7, 9], [12, 15]] },
    { id: 'empty', name: 'Empty list', inputDisplay: '[], [5,9]', args: [[], [5, 9]], expected: [[5, 9]] },
    { id: 'touch', name: 'Touches both sides', inputDisplay: '[[1,4],[9,11]], [4,9]', args: [[[1, 4], [9, 11]], [4, 9]], expected: [[1, 11]] },
    { id: 'front', name: 'Goes first', inputDisplay: '[[8,10]], [1,2]', args: [[[8, 10]], [1, 2]], expected: [[1, 2], [8, 10]] },
    { id: 'inside', name: 'Already covered', inputDisplay: '[[1,20]], [5,6]', args: [[[1, 20]], [5, 6]], expected: [[1, 20]] },
  ],
  complexity: { bruteForce: 'O(n log n) time, O(n) space', optimal: 'O(n) time, O(n) space' },
  trace,
};

export default spec;
