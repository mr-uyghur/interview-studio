import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  apples: number[];
  h: number;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Four trees, 7 hours', input: { apples: [9, 4, 14, 7], h: 7 } },
    { label: 'One hour per tree', input: { apples: [6, 11, 5], h: 3 } },
    { label: 'Plenty of time', input: { apples: [3, 5], h: 20 } },
  ],
  validate: ({ apples, h }) =>
    !Array.isArray(apples) || apples.length < 1 || apples.length > 6 || apples.some((a) => !Number.isInteger(a) || a < 1 || a > 16)
      ? 'Use 1 to 6 trees with 1 to 16 apples each.'
      : !Number.isInteger(h) || h < apples.length
        ? 'You need at least one hour per tree.'
        : null,
  frames: ({ apples, h }) => {
    const frames: Frame[] = [];
    const max = Math.max(...apples);
    const rates = range(1, max);
    let left = 1;
    let right = max;

    const show = (title: string, note: string, code: Frame['code'], mid: number | null, done = false) => {
      const hours = mid === null ? null : apples.map((a) => Math.ceil(a / mid));
      const total = hours === null ? null : hours.reduce((s, x) => s + x, 0);
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            label: 'Apples per hour',
            values: rates,
            hideIndex: true,
            tones: done
              ? toneMap(range(0, max - 1), 'mute', [left - 1], 'done')
              : toneMap(range(0, left - 2), 'bad', range(right, max - 1), 'mute', [right - 1], 'alt', mid === null ? [] : [mid - 1], 'compare'),
            pointers: done
              ? [{ name: 'answer', index: left - 1 }]
              : [{ name: 'left', index: left - 1 }, { name: 'right', index: right - 1 }],
          },
          { kind: 'array', label: 'Apples on each tree', values: apples, hideIndex: true },
          {
            kind: 'array',
            label: mid === null ? 'Hours per tree' : `Hours per tree at ${mid} an hour`,
            values: hours ?? apples.map(() => '·'),
            hideIndex: true,
          },
        ],
        vars: { left, right, ...(total === null ? {} : { hours: total, limit: h }) },
        ...(done ? { result: left } : {}),
      });
    };

    show(`The answer is between 1 and ${max}`, `At ${max} an hour every tree takes one hour, the fewest possible. Going faster gains nothing.`, { ts: 'let right = Math.max(...apples);', py: 'left, right = 1, max(apples)' }, null);
    while (left < right) {
      const mid = Math.floor((left + right) / 2);
      const total = apples.reduce((s, a) => s + Math.ceil(a / mid), 0);
      show(`Try ${mid} an hour`, 'Round each tree up on its own: a part hour at one tree cannot be spent on the next.', { ts: 'for (const count of apples) hours += Math.ceil(count / mid);', py: 'hours = sum((count + mid - 1) // mid for count in apples)' }, mid);
      if (total > h) {
        left = mid + 1;
        show(`${total} hours is too slow`, `The limit is ${h}. Every rate at or below ${mid} is at least as slow, so drop them all.`, { ts: 'left = mid + 1;', py: 'left = mid + 1' }, mid);
      } else {
        right = mid;
        show(`${total} hours fits`, `${mid} works, so keep it as a candidate. Faster rates also work but are not the slowest.`, { ts: 'right = mid;', py: 'right = mid' }, mid);
      }
    }
    show(`Slowest rate that works: ${left}`, 'The first rate that passes sits right after the last one that fails.', { ts: 'return left;', py: 'return left' }, left, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/binary-search/apple-harvest',
  title: 'Apple Harvest',
  entryFnName: 'minHarvestRate',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def min_harvest_rate(apples: list[int], h: int) -> int:
    """Slowest apples-per-hour rate that clears every tree within h hours."""
    left, right = 1, max(apples)

    while left < right:
        mid = (left + right) // 2
        hours = sum((count + mid - 1) // mid for count in apples)
        if hours > h:
            left = mid + 1
        else:
            right = mid

    return left
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function minHarvestRate(apples: number[], h: number): number {
  let left = 1;
  let right = Math.max(...apples);

  while (left < right) {
    const mid = Math.floor((left + right) / 2);
    let hours = 0;
    for (const count of apples) hours += Math.ceil(count / mid);
    if (hours > h) {
      left = mid + 1;
    } else {
      right = mid;
    }
  }

  return left;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'four', name: 'Four trees', inputDisplay: '[9,4,14,7], 7', args: [[9, 4, 14, 7], 7], expected: 7 },
    { id: 'tight', name: 'One hour per tree', inputDisplay: '[6,11,5], 3', args: [[6, 11, 5], 3], expected: 11 },
    { id: 'loose', name: 'Plenty of time', inputDisplay: '[3,5], 20', args: [[3, 5], 20], expected: 1 },
    { id: 'single', name: 'One tree', inputDisplay: '[10], 4', args: [[10], 4], expected: 3 },
    { id: 'equal', name: 'Equal trees', inputDisplay: '[8,8,8], 6', args: [[8, 8, 8], 6], expected: 4 },
    { id: 'big', name: 'Huge counts', inputDisplay: '[1000000000], 2', args: [[1000000000], 2], expected: 500000000 },
  ],
  complexity: { bruteForce: 'O(n · m) time, O(1) space, m = largest tree', optimal: 'O(n log m) time, O(1) space' },
  trace,
};

export default spec;
