import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  /** Each job is [start, end, pay]. */
  jobs: number[][];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Five gigs', input: { jobs: [[1, 3, 50], [2, 5, 60], [4, 6, 40], [3, 8, 110], [6, 9, 30]] } },
    { label: 'One big job loses', input: { jobs: [[1, 10, 100], [1, 4, 60], [4, 10, 60]] } },
    { label: 'All overlap', input: { jobs: [[1, 5, 20], [2, 6, 70], [3, 7, 30]] } },
  ],
  validate: ({ jobs }) =>
    !Array.isArray(jobs) || jobs.length < 1 || jobs.length > 6
      ? 'Use 1 to 6 jobs, each as [start, end, pay].'
      : jobs.some((j) => !Array.isArray(j) || j.length !== 3 || j.some((v) => !Number.isInteger(v)) || j[0] < 0 || j[1] <= j[0] || j[1] > 20 || j[2] < 1 || j[2] > 999)
        ? 'Need whole numbers: 0 ≤ start < end ≤ 20 and pay from 1 to 999.'
        : null,
  args: ({ jobs }) => [jobs.map((j) => j[0]), jobs.map((j) => j[1]), jobs.map((j) => j[2])],
  frames: ({ jobs }) => {
    const frames: Frame[] = [];
    const sorted = [...jobs].sort((a, b) => a[1] - b[1] || a[0] - b[0] || a[2] - b[2]);
    const names = sorted.map((_, i) => String.fromCharCode(65 + i));
    const n = sorted.length;
    const table: (number | null)[][] = range(0, n).map((i) => [i === 0 ? 0 : null, null, null]);
    const taken: number[] = [];

    const push = (title: string, note: string, code: Frame['code'], i: number | null, fits: number | null, stage: 'search' | 'decide' | 'none', chosen: number[] = []) => {
      const current = i === null ? null : sorted[i - 1];
      const tones: Record<string, 'done' | 'active' | 'compare' | 'alt'> = {};
      const arrows: { from: [number, number]; to: [number, number]; tone: 'compare' | 'alt' }[] = [];
      if (i !== null && fits !== null) {
        tones[`${fits},0`] = 'alt';
        if (stage === 'decide') {
          tones[`${i - 1},0`] = 'compare';
          tones[`${i},0`] = 'active';
          arrows.push({ from: [i - 1, 0], to: [i, 1], tone: 'compare' });
          arrows.push({ from: [fits, 0], to: [i, 2], tone: 'alt' });
        }
      }
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'intervals',
            label: 'Jobs sorted by end time',
            min: 0,
            max: Math.max(...sorted.map((j) => j[1])),
            items: sorted.map((j, k) => ({
              id: names[k],
              start: j[0],
              end: j[1],
              row: k,
              label: `${names[k]} $${j[2]}`,
              tone: chosen.length
                ? chosen.includes(k) ? ('done' as const) : ('mute' as const)
                : i === k + 1 ? ('active' as const) : fits !== null && k < fits ? ('alt' as const) : ('idle' as const),
            })),
            cursors: current ? [{ at: current[0], label: 'start' }] : [],
          },
          {
            kind: 'grid',
            label: 'Best pay using the first jobs in this order',
            colLabels: ['best', 'skip', 'take'],
            rowLabels: ['none', ...names.map((x) => `up to ${x}`)],
            cells: table.map((line) => [...line]),
            tones,
            arrows,
          },
        ],
      });
    };

    push('Sort by finishing time', 'Now the jobs that fit before any given job sit together at the front of the list.', { ts: 'jobs.sort((a, b) => a.end - b.end);', py: 'jobs = sorted(zip(end_time, start_time, profit))' }, null, null, 'none');
    for (let i = 1; i <= n; i++) {
      const [start, end, pay] = sorted[i - 1];
      const fits = sorted.filter((j) => j[1] <= start).length;
      push(
        `${names[i - 1]} starts at ${start}: ${fits === 0 ? 'nothing ends by then' : `${fits} job${fits > 1 ? 's end' : ' ends'} by then`}`,
        `Binary search the end times for ${start}. A job ending exactly at ${start} is allowed.`,
        { ts: 'const mid = (low + high) >> 1;', py: 'fits = bisect.bisect_right(ends, start)' },
        i,
        fits,
        'search'
      );
      const skip = table[i - 1][0]!;
      const take = table[fits][0]! + pay;
      table[i] = [Math.max(skip, take), skip, take];
      if (take > skip) taken.push(i);
      push(
        `${names[i - 1]} (${start} to ${end}): skip ${skip} or take ${table[fits][0]} + ${pay} = ${take}`,
        take > skip ? `Taking it wins, so the best becomes ${take}.` : `Skipping is at least as good, so the best stays ${skip}.`,
        { ts: 'best[i] = Math.max(best[i - 1], best[low] + pay);', py: 'best[i] = max(best[i - 1], best[fits] + gain)' },
        i,
        fits,
        'decide'
      );
    }
    const chosen: number[] = [];
    for (let i = n; i > 0; ) {
      if (taken.includes(i)) {
        chosen.push(i - 1);
        const start = sorted[i - 1][0];
        i = sorted.filter((j) => j[1] <= start).length;
      } else i--;
    }
    const answer = table[n][0]!;
    push(`Best pay: ${answer}`, `Walking back through the takes gives ${chosen.map((k) => names[k]).reverse().join(' then ')}.`, { ts: 'return best[jobs.length];', py: 'return best[-1]' }, null, null, 'none', chosen);
    frames[frames.length - 1].result = answer;
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/dynamic-programming/maximum-profit-in-job-scheduling',
  title: 'Maximum Profit in Job Scheduling',
  entryFnName: 'jobScheduling',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def job_scheduling(start_time: list[int], end_time: list[int], profit: list[int]) -> int:
    """Most pay from jobs that do not overlap."""
    jobs = sorted(zip(end_time, start_time, profit))
    ends = [end for end, _, _ in jobs]
    best = [0] * (len(jobs) + 1)

    for i, (_, start, gain) in enumerate(jobs, 1):
        fits = bisect.bisect_right(ends, start)
        best[i] = max(best[i - 1], best[fits] + gain)

    return best[-1]
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function jobScheduling(startTime: number[], endTime: number[], profit: number[]): number {
  const jobs = startTime.map((start, i) => ({ start, end: endTime[i], pay: profit[i] }));
  jobs.sort((a, b) => a.end - b.end);
  const best = new Array<number>(jobs.length + 1).fill(0);

  for (let i = 1; i <= jobs.length; i++) {
    const { start, pay } = jobs[i - 1];
    let low = 0;
    let high = i - 1;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (jobs[mid].end <= start) low = mid + 1;
      else high = mid;
    }
    best[i] = Math.max(best[i - 1], best[low] + pay);
  }

  return best[jobs.length];
}
`,
      },
    ],
  },
  testCases: [
    { id: 'normal', name: 'Five gigs', inputDisplay: '5 jobs', args: [[1, 2, 4, 3, 6], [3, 5, 6, 8, 9], [50, 60, 40, 110, 30]], expected: 160 },
    { id: 'one', name: 'One job', inputDisplay: '1 job', args: [[2], [3], [9]], expected: 9 },
    { id: 'overlap', name: 'All overlap', inputDisplay: '3 jobs', args: [[1, 2, 3], [5, 6, 7], [20, 70, 30]], expected: 70 },
    { id: 'chain', name: 'Back to back', inputDisplay: '3 jobs', args: [[1, 2, 3], [2, 3, 4], [5, 5, 5]], expected: 15 },
    { id: 'split', name: 'Two beat one', inputDisplay: '3 jobs', args: [[1, 1, 4], [10, 4, 10], [100, 60, 60]], expected: 120 },
    { id: 'same-end', name: 'Same end time', inputDisplay: '3 jobs', args: [[1, 3, 5], [5, 5, 7], [40, 30, 20]], expected: 60 },
    { id: 'unsorted', name: 'Out of order', inputDisplay: '3 jobs', args: [[6, 1, 3], [8, 3, 6], [5, 5, 5]], expected: 15 },
  ],
  complexity: { bruteForce: 'O(2ⁿ × n) time, O(n) space', optimal: 'O(n log n) time, O(n) space' },
  trace,
};

export default spec;
