import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  nums: number[];
  k: number;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Six tasks, 3 workers', input: { nums: [5, 2, 9, 4, 6, 3], k: 3 } },
    { label: 'One worker', input: { nums: [4, 1, 7], k: 1 } },
    { label: 'Worker per task', input: { nums: [8, 3, 6], k: 3 } },
  ],
  validate: ({ nums, k }) =>
    !Array.isArray(nums) || nums.length < 1 || nums.length > 10 || nums.some((v) => !Number.isInteger(v) || v < 0 || v > 99)
      ? 'Use 1 to 10 whole numbers from 0 to 99.'
      : !Number.isInteger(k) || k < 1 || k > nums.length
        ? 'Workers must be between 1 and the number of tasks.'
        : null,
  frames: ({ nums, k }) => {
    const frames: Frame[] = [];
    const n = nums.length;
    const largest = Math.max(...nums);
    const sum = nums.reduce((s, x) => s + x, 0);
    let left = largest;
    let right = sum;

    // Greedy split of the first `upTo` items under a cap; returns the block number of each.
    const split = (cap: number, upTo: number) => {
      const owner: number[] = [];
      let blocks = 1;
      let load = 0;
      for (let i = 0; i < upTo; i++) {
        if (load + nums[i] > cap) {
          blocks++;
          load = 0;
        }
        load += nums[i];
        owner.push(blocks);
      }
      return { owner, blocks, load };
    };

    const show = (title: string, note: string, code: Frame['code'], cap: number | null, upTo = 0, result?: number) => {
      const part = cap === null ? null : split(cap, upTo);
      const tones: Record<string, Tone> = {};
      part?.owner.forEach((b, i) => {
        tones[i] = b > k ? 'bad' : b % 2 ? 'active' : 'alt';
      });
      const starts = part ? range(0, upTo - 1).filter((i) => i === 0 || part.owner[i] !== part.owner[i - 1]) : [];
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            label: cap === null ? 'Task weights' : `Task weights, cap ${cap}`,
            values: nums,
            tones,
            windows: starts.map((from, j) => ({
              from,
              to: (starts[j + 1] ?? upTo) - 1,
              label: `${range(from, (starts[j + 1] ?? upTo) - 1).reduce((s, i) => s + nums[i], 0)}`,
            })),
          },
          {
            kind: 'intervals',
            label: 'Caps still possible',
            items: [{ id: 'range', start: left, end: right, label: `${left} to ${right}`, tone: result === undefined ? 'active' : 'done' }],
            cursors: cap === null ? [] : [{ at: cap, label: result === undefined ? 'try' : 'answer' }],
            min: largest,
            max: Math.max(sum, largest + 1),
          },
        ],
        vars: { left, right, ...(part && result === undefined ? { workers: part.blocks, load: part.load } : {}) },
        ...(result !== undefined ? { result } : {}),
      });
    };

    show(`The answer is between ${largest} and ${sum}`, 'No cap can be below the heaviest task. A cap equal to the total lets one worker do everything.', { ts: 'let right = nums.reduce((sum, x) => sum + x, 0);', py: 'left, right = max(nums), sum(nums)' }, null);
    let round = 0;
    while (left < right) {
      const mid = Math.floor((left + right) / 2);
      show(`Try a cap of ${mid}`, 'Fill one worker until the next task would break the cap, then start another.', { ts: 'const mid = Math.floor((left + right) / 2);', py: 'mid = (left + right) // 2' }, mid);
      const full = split(mid, n);
      if (round === 0) {
        for (let i = 0; i < n; i++) {
          const before = split(mid, i).blocks;
          const now = split(mid, i + 1);
          const fresh = now.blocks > before;
          show(
            fresh ? `${nums[i]} does not fit: new worker` : `Add ${nums[i]} to worker ${now.blocks}`,
            fresh ? 'Blocks are contiguous, so the next worker starts exactly here.' : `That worker now carries ${now.load}, within the cap.`,
            fresh ? { ts: 'workers++;', py: 'workers += 1' } : { ts: 'load += x;', py: 'load += x' },
            mid,
            i + 1
          );
        }
      }
      round++;
      if (full.blocks > k) {
        left = mid + 1;
        show(`${full.blocks} workers, but only ${k}`, `The cap ${mid} is too tight, and so is every smaller one.`, { ts: 'left = mid + 1;', py: 'left = mid + 1' }, mid, n);
      } else {
        right = mid;
        show(`${full.blocks} of ${k} workers: it fits`, `A cap of ${mid} works. Look for a smaller one.`, { ts: 'right = mid;', py: 'right = mid' }, mid, n);
      }
    }
    show(`Smallest workable cap: ${left}`, 'This is the lightest possible load for the busiest worker.', { ts: 'return left;', py: 'return left' }, left, n, left);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/binary-search/split-array-largest-sum',
  title: 'Split Array Largest Sum',
  entryFnName: 'splitArray',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def split_array(nums: list[int], k: int) -> int:
    """Smallest possible largest block sum when nums is cut into k blocks."""

    def workers_needed(cap: int) -> int:
        workers, load = 1, 0
        for x in nums:
            if load + x > cap:
                workers += 1
                load = 0
            load += x
        return workers

    left, right = max(nums), sum(nums)
    while left < right:
        mid = (left + right) // 2
        if workers_needed(mid) > k:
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
        content: `export function splitArray(nums: number[], k: number): number {
  const workersNeeded = (cap: number): number => {
    let workers = 1;
    let load = 0;
    for (const x of nums) {
      if (load + x > cap) {
        workers++;
        load = 0;
      }
      load += x;
    }
    return workers;
  };

  let left = Math.max(...nums);
  let right = nums.reduce((sum, x) => sum + x, 0);
  while (left < right) {
    const mid = Math.floor((left + right) / 2);
    if (workersNeeded(mid) > k) {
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
    { id: 'six', name: 'Six tasks', inputDisplay: '[5,2,9,4,6,3], 3', args: [[5, 2, 9, 4, 6, 3], 3], expected: 13 },
    { id: 'one', name: 'One worker', inputDisplay: '[4,1,7], 1', args: [[4, 1, 7], 1], expected: 12 },
    { id: 'each', name: 'Worker per task', inputDisplay: '[8,3,6], 3', args: [[8, 3, 6], 3], expected: 8 },
    { id: 'heavy', name: 'One heavy task', inputDisplay: '[1,1,20,1,1], 3', args: [[1, 1, 20, 1, 1], 3], expected: 20 },
    { id: 'zeros', name: 'Zero weights', inputDisplay: '[0,0,0], 2', args: [[0, 0, 0], 2], expected: 0 },
    { id: 'single', name: 'Single task', inputDisplay: '[9], 1', args: [[9], 1], expected: 9 },
  ],
  complexity: { bruteForce: 'O(k · n²) time, O(n) space with DP', optimal: 'O(n log S) time, O(1) space, S = total weight' },
  trace,
};

export default spec;
