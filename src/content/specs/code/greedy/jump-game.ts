import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  nums: number[];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Gets across', input: { nums: [2, 3, 0, 1, 3, 0, 0, 1] } },
    { label: 'Stuck at a zero', input: { nums: [3, 1, 1, 0, 2, 4] } },
    { label: 'One square', input: { nums: [0] } },
  ],
  validate: ({ nums }) =>
    !Array.isArray(nums) || nums.length < 1 || nums.length > 14
      ? 'Use 1 to 14 numbers.'
      : nums.some((n) => !Number.isInteger(n) || n < 0 || n > 20)
        ? 'Jump lengths must be whole numbers from 0 to 20.'
        : null,
  frames: ({ nums }) => {
    const frames: Frame[] = [];
    const last = nums.length - 1;
    let reach = 0;

    const show = (title: string, note: string, code: Frame['code'], i: number, result?: boolean) => {
      const edge = Math.min(reach, last);
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            label: 'Longest jump from each square',
            values: nums,
            tones: toneMap(
              range(0, edge), 'compare',
              range(0, i - 1), 'done',
              result === false ? range(reach + 1, last) : [], 'bad',
              result === undefined ? [i] : [], 'active'
            ),
            pointers: result === undefined ? [{ name: 'i', index: i }] : [],
            windows: [{ from: 0, to: edge, label: 'reachable' }],
          },
        ],
        vars: { reach },
        ...(result === undefined ? {} : { result }),
      });
    };

    show('Only square 0 is reachable', `We need to reach square ${last}. So far the furthest square we know we can stand on is 0.`, { ts: 'let reach = 0;', py: 'reach = 0' }, 0);
    for (let i = 0; i <= last; i++) {
      if (i > reach) {
        show(`Square ${i} is out of reach`, `Nothing before it jumps past ${reach}, and there is no other way in. The end cannot be reached.`, { ts: 'if (i > reach) return false;', py: 'return False' }, i, false);
        return frames;
      }
      const to = i + nums[i];
      const grew = to > reach;
      if (grew) reach = to;
      show(
        grew ? `From ${i}, reach grows to ${reach}` : `From ${i}, nothing new`,
        grew
          ? `${i} + ${nums[i]} = ${to}. A jump may be shorter than the maximum, so every square up to ${to} is now reachable.`
          : `${i} + ${nums[i]} = ${to} does not pass ${reach}.`,
        { ts: 'reach = Math.max(reach, i + nums[i]);', py: 'reach = max(reach, i + nums[i])' },
        i
      );
    }
    show('The end is reachable', `The scan reached square ${last} without ever stepping outside the reachable stretch.`, { ts: 'return true;', py: 'return True' }, last, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/greedy/jump-game',
  title: 'Jump Game',
  entryFnName: 'canJump',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def can_jump(nums: list[int]) -> bool:
    """Can the last square be reached from square 0?"""
    reach = 0

    for i in range(len(nums)):
        if i > reach:
            return False
        reach = max(reach, i + nums[i])

    return True
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function canJump(nums: number[]): boolean {
  let reach = 0;

  for (let i = 0; i < nums.length; i++) {
    if (i > reach) return false;
    reach = Math.max(reach, i + nums[i]);
  }

  return true;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'across', name: 'Gets across', inputDisplay: '[2,3,0,1,3,0,0,1]', args: [[2, 3, 0, 1, 3, 0, 0, 1]], expected: true },
    { id: 'stuck', name: 'Stuck at a zero', inputDisplay: '[3,1,1,0,2,4]', args: [[3, 1, 1, 0, 2, 4]], expected: false },
    { id: 'single', name: 'Already there', inputDisplay: '[0]', args: [[0]], expected: true },
    { id: 'start-zero', name: 'Cannot leave the start', inputDisplay: '[0,4]', args: [[0, 4]], expected: false },
    { id: 'zero-end', name: 'Zero on the last square', inputDisplay: '[1,1,0]', args: [[1, 1, 0]], expected: true },
    { id: 'hop', name: 'Jumps over zeros', inputDisplay: '[4,0,0,0,0]', args: [[4, 0, 0, 0, 0]], expected: true },
    { id: 'exact', name: 'One short', inputDisplay: '[2,0,0,1]', args: [[2, 0, 0, 1]], expected: false },
  ],
  complexity: { bruteForce: 'exponential: try every jump sequence', optimal: 'O(n) time, O(1) space' },
  trace,
};

export default spec;
