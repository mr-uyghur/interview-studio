import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  intervals: number[][];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'One clash', input: { intervals: [[14, 16], [9, 10], [15, 17], [11, 13]] } },
    { label: 'Back to back', input: { intervals: [[13, 14], [9, 11], [11, 13]] } },
    { label: 'One meeting', input: { intervals: [[10, 12]] } },
  ],
  validate: ({ intervals }) =>
    !Array.isArray(intervals) || intervals.length > 8
      ? 'Use at most 8 meetings.'
      : intervals.some((m) => !Array.isArray(m) || m.length !== 2 || !m.every(Number.isInteger) || m[0] >= m[1] || m[0] < 0 || m[1] > 40)
        ? 'Each meeting is [start, end] with 0 ≤ start < end ≤ 40.'
        : null,
  frames: ({ intervals }) => {
    const frames: Frame[] = [];
    const min = intervals.length ? Math.min(...intervals.map((m) => m[0])) : 0;
    const max = Math.max(min + 1, ...intervals.map((m) => m[1]));
    const items = intervals.map(([start, end], k) => ({ start, end, id: `m${k}` }));
    let order = [...items];

    const show = (title: string, note: string, code: Frame['code'], tones: Record<string, Tone> = {}, reach?: number, result?: boolean) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'intervals',
            label: 'Meetings',
            min,
            max,
            items: items.map((m) => ({ ...m, row: order.indexOf(m), tone: tones[m.id] })),
            cursors: reach === undefined ? [] : [{ at: reach, label: `previous ends ${reach}` }],
          },
        ],
        ...(result === undefined ? {} : { result }),
      });
    };

    show('Meetings arrive in any order', 'A clash can hide between any two rows, so comparing every pair costs O(n²).', undefined);
    order = [...items].sort((a, b) => a.start - b.start);
    show('Sort by start time', 'Now if anything clashes, some meeting clashes with the one right above it.', { ts: 'const meetings = [...intervals].sort((a, b) => a[0] - b[0]);', py: 'meetings = sorted(intervals)' });
    const tones: Record<string, Tone> = {};
    for (let i = 1; i < order.length; i++) {
      const prev = order[i - 1];
      const cur = order[i];
      const clash = cur.start < prev.end;
      tones[prev.id] = clash ? 'bad' : 'done';
      tones[cur.id] = clash ? 'bad' : 'active';
      show(
        clash ? `${cur.start} is before ${prev.end}: clash` : `${cur.start} is not before ${prev.end}: fine`,
        clash ? 'The next meeting starts while the previous one is still running.' : 'The previous meeting is over, and every earlier one ended even sooner.',
        clash ? { ts: 'return false;', py: 'return False' } : { ts: 'if (meetings[i][0] < meetings[i - 1][1]) {', py: 'if meetings[i][0] < meetings[i - 1][1]:' },
        tones,
        prev.end,
        clash ? false : undefined
      );
      if (clash) return frames;
    }
    for (const m of order) tones[m.id] = 'done';
    show('No neighbours clash', 'Every meeting starts after the one before it has ended, so you can attend all of them.', { ts: 'return true;', py: 'return True' }, tones, undefined, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/intervals/can-attend-meetings',
  title: 'Can Attend Meetings',
  entryFnName: 'canAttendMeetings',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def can_attend_meetings(intervals: list[list[int]]) -> bool:
    """True when no two meetings overlap. Touching is fine."""
    meetings = sorted(intervals)

    for i in range(1, len(meetings)):
        if meetings[i][0] < meetings[i - 1][1]:
            return False

    return True
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function canAttendMeetings(intervals: number[][]): boolean {
  const meetings = [...intervals].sort((a, b) => a[0] - b[0]);

  for (let i = 1; i < meetings.length; i++) {
    if (meetings[i][0] < meetings[i - 1][1]) {
      return false;
    }
  }

  return true;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'clash', name: 'One clash', inputDisplay: '[[14,16],[9,10],[15,17],[11,13]]', args: [[[14, 16], [9, 10], [15, 17], [11, 13]]], expected: false },
    { id: 'touch', name: 'Back to back', inputDisplay: '[[13,14],[9,11],[11,13]]', args: [[[13, 14], [9, 11], [11, 13]]], expected: true },
    { id: 'empty', name: 'No meetings', inputDisplay: '[]', args: [[]], expected: true },
    { id: 'one', name: 'One meeting', inputDisplay: '[[10,12]]', args: [[[10, 12]]], expected: true },
    { id: 'same', name: 'Same slot twice', inputDisplay: '[[2,4],[2,4]]', args: [[[2, 4], [2, 4]]], expected: false },
    { id: 'nested', name: 'One inside a long one', inputDisplay: '[[1,20],[25,30],[5,6]]', args: [[[1, 20], [25, 30], [5, 6]]], expected: false },
  ],
  complexity: { bruteForce: 'O(n²) time, O(1) space', optimal: 'O(n log n) time, O(n) space' },
  trace,
};

export default spec;
