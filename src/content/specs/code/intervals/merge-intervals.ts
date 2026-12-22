import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  intervals: number[][];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Shuffled bookings', input: { intervals: [[12, 16], [2, 9], [22, 24], [4, 6], [16, 19], [8, 11]] } },
    { label: 'One covers all', input: { intervals: [[5, 7], [1, 20], [9, 12]] } },
    { label: 'Already apart', input: { intervals: [[8, 9], [1, 3], [5, 6]] } },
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
    const merged: number[][] = [];
    const tones: Record<string, Tone> = {};

    const show = (title: string, note: string, code: Frame['code'], done = false) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'intervals',
            label: 'Input',
            min,
            max,
            items: items.map((m) => ({ ...m, row: order.indexOf(m), tone: tones[m.id] })),
          },
          {
            kind: 'intervals',
            label: 'Merged blocks',
            min,
            max,
            items: merged.map(([s, e], k) => ({ start: s, end: e, row: 0, id: `b${k}`, tone: (!done && k === merged.length - 1 ? 'active' : 'done') as Tone })),
            cursors: done || !merged.length ? [] : [{ at: merged[merged.length - 1][1], label: `block ends ${merged[merged.length - 1][1]}` }],
          },
        ],
        ...(done ? { result: merged.map((m) => [...m]) } : {}),
      });
    };

    show('Overlaps are scattered', 'Any interval could join any other, and a merge can create new overlaps.', undefined);
    order = [...items].sort((a, b) => a.start - b.start);
    show('Sort by start', 'Now each interval can only join the block being built. Older blocks are closed for good.', { ts: 'const sorted = [...intervals].sort((a, b) => a[0] - b[0]);', py: 'for start, end in sorted(intervals):' });
    for (const m of order) {
      const last = merged[merged.length - 1];
      tones[m.id] = 'active';
      if (last && m.start <= last[1]) {
        const before = last[1];
        last[1] = Math.max(last[1], m.end);
        show(
          last[1] > before ? `${m.start} ≤ ${before}: stretch the block to ${last[1]}` : `${m.start} ≤ ${before}: already covered`,
          last[1] > before ? 'It overlaps or touches the open block and ends later.' : 'It sits inside the block. Taking the max keeps the block from shrinking.',
          { ts: 'last[1] = Math.max(last[1], end);', py: 'merged[-1][1] = max(merged[-1][1], end)' }
        );
      } else {
        merged.push([m.start, m.end]);
        show(
          last ? `${m.start} > ${last[1]}: gap, open a new block` : `Open the first block at ${m.start}`,
          last ? 'Later starts are even further right, so the previous block can never grow again.' : 'There is nothing to join yet.',
          { ts: 'merged.push([start, end]);', py: 'merged.append([start, end])' }
        );
      }
      tones[m.id] = 'mute';
    }
    show(`${merged.length} block${merged.length === 1 ? '' : 's'} left`, 'Every input interval is inside exactly one block, and blocks do not touch.', { ts: 'return merged;', py: 'return merged' }, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/intervals/merge-intervals',
  title: 'Merge Intervals',
  entryFnName: 'mergeIntervals',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def merge_intervals(intervals: list[list[int]]) -> list[list[int]]:
    """Merge every group of overlapping or touching intervals."""
    merged = []

    for start, end in sorted(intervals):
        if merged and start <= merged[-1][1]:
            merged[-1][1] = max(merged[-1][1], end)
        else:
            merged.append([start, end])

    return merged
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function mergeIntervals(intervals: number[][]): number[][] {
  const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
  const merged: number[][] = [];

  for (const [start, end] of sorted) {
    const last = merged[merged.length - 1];
    if (last && start <= last[1]) {
      last[1] = Math.max(last[1], end);
    } else {
      merged.push([start, end]);
    }
  }

  return merged;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'shuffled', name: 'Shuffled bookings', inputDisplay: '[[12,16],[2,9],[22,24],[4,6],[16,19],[8,11]]', args: [[[12, 16], [2, 9], [22, 24], [4, 6], [16, 19], [8, 11]]], expected: [[2, 11], [12, 19], [22, 24]] },
    { id: 'empty', name: 'Empty list', inputDisplay: '[]', args: [[]], expected: [] },
    { id: 'one', name: 'Single interval', inputDisplay: '[[3,7]]', args: [[[3, 7]]], expected: [[3, 7]] },
    { id: 'nested', name: 'One covers all', inputDisplay: '[[5,7],[1,20],[9,12]]', args: [[[5, 7], [1, 20], [9, 12]]], expected: [[1, 20]] },
    { id: 'touch', name: 'Touching ends', inputDisplay: '[[4,6],[1,4]]', args: [[[4, 6], [1, 4]]], expected: [[1, 6]] },
    { id: 'dupes', name: 'Duplicates', inputDisplay: '[[2,3],[2,3],[2,3]]', args: [[[2, 3], [2, 3], [2, 3]]], expected: [[2, 3]] },
    { id: 'apart', name: 'Already apart', inputDisplay: '[[8,9],[1,3],[5,6]]', args: [[[8, 9], [1, 3], [5, 6]]], expected: [[1, 3], [5, 6], [8, 9]] },
  ],
  complexity: { bruteForce: 'O(n²) time, O(n) space', optimal: 'O(n log n) time, O(n) space' },
  trace,
};

export default spec;
