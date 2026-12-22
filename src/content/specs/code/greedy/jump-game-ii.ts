import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  nums: number[];
}

const canFinish = (nums: number[]) => {
  let reach = 0;
  for (let i = 0; i < nums.length && i <= reach; i++) reach = Math.max(reach, i + nums[i]);
  return reach >= nums.length - 1;
};

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Four jumps', input: { nums: [2, 4, 1, 1, 3, 1, 2, 1, 1] } },
    { label: 'One big leap', input: { nums: [5, 1, 1, 1, 1] } },
    { label: 'Forced single steps', input: { nums: [1, 1, 1, 1] } },
  ],
  validate: ({ nums }) =>
    !Array.isArray(nums) || nums.length < 1 || nums.length > 14
      ? 'Use 1 to 14 numbers.'
      : nums.some((n) => !Number.isInteger(n) || n < 0 || n > 20)
        ? 'Jump lengths must be whole numbers from 0 to 20.'
        : !canFinish(nums)
          ? 'The last square must be reachable.'
          : null,
  frames: ({ nums }) => {
    const frames: Frame[] = [];
    const last = nums.length - 1;
    let jumps = 0;
    let end = 0;
    let furthest = 0;
    let start = 0;

    const show = (title: string, note: string, code: Frame['code'], i: number, done = false) => {
      const edge = Math.min(end, last);
      const next = Math.min(furthest, last);
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            label: 'Longest jump from each square',
            values: nums,
            tones: done
              ? toneMap(range(0, last), 'done')
              : toneMap(range(edge + 1, next), 'alt', range(start, edge), 'compare', range(0, start - 1), 'mute', [i], 'active'),
            pointers: done ? [] : [{ name: 'i', index: i }],
            windows: done
              ? []
              : [
                  { from: start, to: edge, label: `after ${jumps} jumps` },
                  ...(next > edge ? [{ from: edge + 1, to: next, label: 'next jump', tone: 'alt' as const }] : []),
                ],
          },
        ],
        vars: { jumps, end, furthest },
        ...(done ? { result: jumps } : {}),
      });
    };

    show('Zero jumps reach only square 0', 'Group the squares by the fewest jumps that reach them. The first group is just the start.', { ts: 'let jumps = 0;', py: 'jumps = 0' }, 0);
    for (let i = 0; i < last; i++) {
      const to = i + nums[i];
      const grew = to > furthest;
      if (grew) furthest = to;
      show(
        grew ? `Square ${i} stretches the next group to ${furthest}` : `Square ${i} adds nothing`,
        `From ${i} one more jump reaches up to ${to}. We only record how far the group as a whole can get.`,
        { ts: 'furthest = Math.max(furthest, i + nums[i]);', py: 'furthest = max(furthest, i + nums[i])' },
        i
      );
      if (i === end) {
        jumps++;
        start = end + 1;
        end = furthest;
        show(
          `Group finished: jump ${jumps}`,
          `Every square of the group was checked, so ${jumps} jump${jumps > 1 ? 's' : ''} can reach up to ${end} and no further.`,
          { ts: 'end = furthest;', py: 'end = furthest' },
          Math.min(start, last)
        );
      }
    }
    show(
      jumps === 0 ? 'No jump needed' : `${jumps} jump${jumps > 1 ? 's' : ''} is the fewest`,
      jumps === 0 ? 'The start is the last square.' : `The last square first appears in group ${jumps}, so fewer jumps cannot reach it.`,
      { ts: 'return jumps;', py: 'return jumps' },
      last,
      true
    );
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/greedy/jump-game-ii',
  title: 'Jump Game II',
  entryFnName: 'jump',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def jump(nums: list[int]) -> int:
    """Fewest jumps from square 0 to the last square (always reachable)."""
    jumps = 0
    end = 0
    furthest = 0

    for i in range(len(nums) - 1):
        furthest = max(furthest, i + nums[i])
        if i == end:
            jumps += 1
            end = furthest

    return jumps
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function jump(nums: number[]): number {
  let jumps = 0;
  let end = 0;
  let furthest = 0;

  for (let i = 0; i < nums.length - 1; i++) {
    furthest = Math.max(furthest, i + nums[i]);
    if (i === end) {
      jumps++;
      end = furthest;
    }
  }

  return jumps;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'three', name: 'Four jumps', inputDisplay: '[2,4,1,1,3,1,2,1,1]', args: [[2, 4, 1, 1, 3, 1, 2, 1, 1]], expected: 4 },
    { id: 'single', name: 'Already there', inputDisplay: '[0]', args: [[0]], expected: 0 },
    { id: 'leap', name: 'One big leap', inputDisplay: '[5,1,1,1,1]', args: [[5, 1, 1, 1, 1]], expected: 1 },
    { id: 'ones', name: 'Forced single steps', inputDisplay: '[1,1,1,1]', args: [[1, 1, 1, 1]], expected: 3 },
    { id: 'not-max', name: 'Longest jump is a trap', inputDisplay: '[3,1,6,1,1,1,1,1,1]', args: [[3, 1, 6, 1, 1, 1, 1, 1, 1]], expected: 2 },
    { id: 'edge', name: 'Group ends on the last square', inputDisplay: '[2,0,1,0]', args: [[2, 0, 1, 0]], expected: 2 },
  ],
  complexity: { bruteForce: 'O(n²) time, O(n) space', optimal: 'O(n) time, O(1) space' },
  trace,
};

export default spec;
