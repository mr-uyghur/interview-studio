import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  intervals: number[][];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'One long hog', input: { intervals: [[1, 14], [2, 5], [4, 8], [6, 9], [9, 12]] } },
    { label: 'Same slot three times', input: { intervals: [[3, 7], [3, 7], [3, 7]] } },
    { label: 'Only touching', input: { intervals: [[5, 8], [1, 5], [8, 10]] } },
  ],
  validate: ({ intervals }) =>
    !Array.isArray(intervals) || intervals.length < 1 || intervals.length > 8
      ? 'Use 1 to 8 intervals.'
      : intervals.some((m) => !Array.isArray(m) || m.length !== 2 || !m.every(Number.isInteger) || m[0] >= m[1] || m[0] < 0 || m[1] > 40)
        ? 'Each interval is [start, end] with 0 ≤ start < end ≤ 40.'
        : null,
  frames: ({ intervals }) => {
    const frames: Frame[] = [];
    const min = Math.min(...intervals.map((m) => m[0]));
    const max = Math.max(min + 1, ...intervals.map((m) => m[1]));
    const items = intervals.map(([start, end], k) => ({ start, end, id: `i${k}` }));
    let order = [...items];
    const tones: Record<string, Tone> = {};
    let keptEnd: number | null = null;
    let removed = 0;

    const show = (title: string, note: string, code: Frame['code'], done = false) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'intervals',
            label: 'Requests',
            min,
            max,
            items: items.map((m) => ({ ...m, row: order.indexOf(m), tone: tones[m.id] })),
            cursors: done || keptEnd === null ? [] : [{ at: keptEnd, label: `free from ${keptEnd}` }],
          },
        ],
        vars: { removed },
        ...(done ? { result: removed } : {}),
      });
    };

    show('Which requests should go?', 'Removing the fewest is the same as keeping the most that do not overlap.', undefined);
    order = [...items].sort((a, b) => a.end - b.end);
    show('Sort by end time', 'The request that finishes first leaves the most room for everything after it.', { ts: 'const sorted = [...intervals].sort((a, b) => a[1] - b[1]);', py: 'for start, end in sorted(intervals, key=lambda x: x[1]):' });
    for (const m of order) {
      if (keptEnd === null || m.start >= keptEnd) {
        const was: number | null = keptEnd;
        keptEnd = m.end;
        tones[m.id] = 'done';
        show(
          `Keep [${m.start}, ${m.end}]`,
          was === null ? 'Nothing ends earlier than this one.' : `It starts at ${m.start}, after the last kept one ended at ${was}.`,
          { ts: 'keptEnd = end;', py: 'kept_end = end' }
        );
      } else {
        removed++;
        tones[m.id] = 'bad';
        show(
          `Drop [${m.start}, ${m.end}]`,
          `It starts before ${keptEnd} and ends no earlier than the one we kept, so keeping it instead could not help.`,
          { ts: 'removed++;', py: 'removed += 1' }
        );
      }
    }
    show(`Remove ${removed}`, `${order.length - removed} kept out of ${order.length}.`, { ts: 'return removed;', py: 'return removed' }, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/intervals/non-overlapping-intervals',
  title: 'Non-Overlapping Intervals',
  entryFnName: 'minRemovals',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def min_removals(intervals: list[list[int]]) -> int:
    """Fewest intervals to delete so that none overlap. Touching is fine."""
    kept_end = float("-inf")
    removed = 0

    for start, end in sorted(intervals, key=lambda x: x[1]):
        if start >= kept_end:
            kept_end = end
        else:
            removed += 1

    return removed
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function minRemovals(intervals: number[][]): number {
  const sorted = [...intervals].sort((a, b) => a[1] - b[1]);
  let keptEnd = -Infinity;
  let removed = 0;

  for (const [start, end] of sorted) {
    if (start >= keptEnd) {
      keptEnd = end;
    } else {
      removed++;
    }
  }

  return removed;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'hog', name: 'One long hog', inputDisplay: '[[1,14],[2,5],[4,8],[6,9],[9,12]]', args: [[[1, 14], [2, 5], [4, 8], [6, 9], [9, 12]]], expected: 2 },
    { id: 'one', name: 'Single interval', inputDisplay: '[[2,6]]', args: [[[2, 6]]], expected: 0 },
    { id: 'same', name: 'Same slot three times', inputDisplay: '[[3,7],[3,7],[3,7]]', args: [[[3, 7], [3, 7], [3, 7]]], expected: 2 },
    { id: 'touch', name: 'Only touching', inputDisplay: '[[5,8],[1,5],[8,10]]', args: [[[5, 8], [1, 5], [8, 10]]], expected: 0 },
    { id: 'neg', name: 'Negative times', inputDisplay: '[[-9,-2],[-5,0],[-2,3]]', args: [[[-9, -2], [-5, 0], [-2, 3]]], expected: 1 },
    { id: 'empty', name: 'Empty list', inputDisplay: '[]', args: [[]], expected: 0 },
  ],
  complexity: { bruteForce: 'O(2ⁿ · n log n) time, O(n) space', optimal: 'O(n log n) time, O(n) space' },
  trace,
};

export default spec;
