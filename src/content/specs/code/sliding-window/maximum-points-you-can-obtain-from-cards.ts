import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  points: number[];
  k: number;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Best is mixed', input: { points: [8, 6, 1, 1, 2, 3, 9], k: 3 } },
    { label: 'Big card buried', input: { points: [1, 1, 50, 1, 1], k: 2 } },
    { label: 'Take them all', input: { points: [4, 2, 5], k: 3 } },
  ],
  validate: ({ points, k }) =>
    !Array.isArray(points) || points.length < 1 || points.length > 14
      ? 'Use 1 to 14 cards.'
      : points.some((x) => !Number.isInteger(x) || x < 0 || x > 99)
        ? 'Card values must be whole numbers from 0 to 99.'
        : !Number.isInteger(k) || k < 1 || k > points.length
          ? 'k must be a whole number from 1 to the number of cards.'
          : null,
  frames: ({ points, k }) => {
    const frames: Frame[] = [];
    const n = points.length;
    let score = points.slice(0, k).reduce((a, b) => a + b, 0);
    let best = score;
    let bestBack = 0;
    /** `back` cards are taken from the end, k - back from the front. */
    const show = (title: string, note: string, code: Frame['code'], back: number, extra: Record<string, 'bad' | 'active'> = {}, done = false) => {
      const front = k - back;
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            label: 'Row of cards',
            values: points,
            tones: { ...toneMap(range(0, n - 1), 'mute', range(0, front - 1), 'done', range(n - back, n - 1), 'done'), ...extra },
          },
          { kind: 'text', label: 'Hand', value: `${front} from the front + ${back} from the back = ${done ? best : score}`, tone: done ? 'done' : 'active' },
        ],
        vars: { score, best },
        ...(done ? { result: best } : {}),
      });
    };

    show('Take all k from the front', 'This is one of the k + 1 possible hands. Every other hand swaps some front cards for back cards.', { ts: 'let best = score;', py: 'best = score' }, 0);
    for (let i = 1; i <= k; i++) {
      const taken = points[n - i];
      const given = points[k - i];
      score += taken - given;
      show(
        `Swap: give back ${given}, take ${taken}`,
        'Return the innermost front card and pick up one more from the far end. The hand still has k cards.',
        { ts: 'score += points[n - i] - points[k - i];', py: 'score += points[-i] - points[k - i]' },
        i,
        { [k - i]: 'bad', [n - i]: 'active' }
      );
      const record = score > best;
      if (record) {
        best = score;
        bestBack = i;
      }
      show(
        record ? `New best: ${best}` : `${score} does not beat ${best}`,
        record ? `${i} from the back is the best split so far.` : 'Keep going. A later swap can still win, because the big card may be deeper in.',
        { ts: 'best = Math.max(best, score);', py: 'best = max(best, score)' },
        i
      );
    }
    show('All splits tried', `From 0 to ${k} cards off the back have been scored. The best hand is worth ${best}.`, { ts: 'return best;', py: 'return best' }, bestBack, {}, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/sliding-window/maximum-points-you-can-obtain-from-cards',
  title: 'Maximum Points You Can Obtain From Cards',
  entryFnName: 'maxScore',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def max_score(points: list[int], k: int) -> int:
    """Best total from exactly k cards taken off the two ends."""
    n = len(points)
    score = sum(points[:k])
    best = score

    for i in range(1, k + 1):
        score += points[-i] - points[k - i]
        best = max(best, score)

    return best
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function maxScore(points: number[], k: number): number {
  const n = points.length;
  let score = 0;
  for (let i = 0; i < k; i++) {
    score += points[i];
  }
  let best = score;

  for (let i = 1; i <= k; i++) {
    score += points[n - i] - points[k - i];
    best = Math.max(best, score);
  }

  return best;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'mixed', name: 'Best hand uses both ends', inputDisplay: '[8,6,1,1,2,3,9], 3', args: [[8, 6, 1, 1, 2, 3, 9], 3], expected: 23 },
    { id: 'one', name: 'One card', inputDisplay: '[7], 1', args: [[7], 1], expected: 7 },
    { id: 'all', name: 'Take them all', inputDisplay: '[4,2,5], 3', args: [[4, 2, 5], 3], expected: 11 },
    { id: 'buried', name: 'Big card out of reach', inputDisplay: '[1,1,50,1,1], 2', args: [[1, 1, 50, 1, 1], 2], expected: 2 },
    { id: 'back', name: 'All from the back', inputDisplay: '[1,1,1,5,6,7], 3', args: [[1, 1, 1, 5, 6, 7], 3], expected: 18 },
    { id: 'greedy', name: 'Greedy picks wrong', inputDisplay: '[5,1,1,4,100], 2', args: [[5, 1, 1, 4, 100], 2], expected: 105 },
    { id: 'trap', name: 'Smaller end card hides a big one', inputDisplay: '[3,90,1,4], 2', args: [[3, 90, 1, 4], 2], expected: 93 },
  ],
  complexity: { bruteForce: 'O(2^k) time, O(k) space', optimal: 'O(k) time, O(1) space' },
  trace,
};

export default spec;
