import type { CodingSpec } from '@/content/specs/types';
import { heapPanel } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  stream: number[];
}

/** Turns a stream into the [ops, argLists] pair the class tests use: add, then ask. */
const calls = (stream: number[]): [string[], number[][]] => [
  ['MedianFinder', ...stream.flatMap(() => ['addNum', 'findMedian'])],
  [[], ...stream.flatMap((n) => [[n], []])],
];

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Mixed arrivals', input: { stream: [8, 3, 11, 5, 9, 1] } },
    { label: 'Ascending', input: { stream: [1, 2, 3, 4, 5] } },
    { label: 'All equal', input: { stream: [4, 4, 4] } },
  ],
  validate: ({ stream }) =>
    !Array.isArray(stream) || stream.length < 1 || stream.length > 9
      ? 'Use 1 to 9 numbers.'
      : stream.some((n) => !Number.isInteger(n) || Math.abs(n) > 99)
        ? 'Use whole numbers from -99 to 99.'
        : null,
  args: ({ stream }) => calls(stream),
  frames: ({ stream }) => {
    const frames: Frame[] = [];
    // Sorted arrays stand in for the heaps: low largest first, high smallest first.
    const low: number[] = [];
    const high: number[] = [];
    const answers: (number | null)[] = [null];

    const show = (title: string, note: string, code: Frame['code'], i: number, done = false) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          { kind: 'array', label: 'Stream', values: stream, tones: { [i]: 'active' } },
          heapPanel([...low], { label: 'low: smaller half, largest on top', tones: low.length ? { 0: 'compare' } : {} }),
          heapPanel([...high], { label: 'high: larger half, smallest on top', tones: high.length ? { 0: 'alt' } : {} }),
        ],
        vars: { 'size low': low.length, 'size high': high.length },
        ...(done ? { result: [...answers] } : {}),
      });
    };

    stream.forEach((n, i) => {
      low.push(n);
      low.sort((a, b) => b - a);
      show(`${n} enters low`, 'Every new number goes to the lower half first. It may not belong there; the next step checks.', { ts: 'this.low.push(num);', py: 'heapq.heappush(self.low, -num)' }, i);
      const up = low.shift()!;
      high.push(up);
      high.sort((a, b) => a - b);
      show(`Pass low's largest, ${up}, to high`, 'After this, nothing left in low is bigger than anything in high.', { ts: 'this.high.push(this.low.pop()!);', py: 'heapq.heappush(self.high, -heapq.heappop(self.low))' }, i);
      if (high.length > low.length) {
        const down = high.shift()!;
        low.push(down);
        low.sort((a, b) => b - a);
        show(`high got too big: return ${down}`, 'low may hold the same count as high or one more, never fewer.', { ts: 'this.low.push(this.high.pop()!);', py: 'heapq.heappush(self.low, -heapq.heappop(self.high))' }, i);
      }
      const odd = low.length > high.length;
      const median = odd ? low[0] : (low[0] + high[0]) / 2;
      answers.push(null, median);
      show(
        `Median is ${median}`,
        odd ? `An odd count, so the middle value is the top of low.` : `An even count, so average the two tops: ${low[0]} and ${high[0]}.`,
        odd ? { ts: 'return this.low.peek()!;', py: 'return -self.low[0]' } : { ts: 'return (this.low.peek()! + this.high.peek()!) / 2;', py: 'return (-self.low[0] + self.high[0]) / 2' },
        i,
        i === stream.length - 1
      );
    });
    return frames;
  },
};

const stream = (nums: number[], medians: number[]) => ({
  args: calls(nums),
  expected: [null, ...medians.flatMap((m) => [null, m])],
});

const spec: CodingSpec = {
  id: 'code/heap/find-median-from-data-stream',
  title: 'Find Median from Data Stream',
  entryFnName: 'MedianFinder',
  defaultLang: 'python',
  io: { className: 'MedianFinder' },
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `class MedianFinder:
    """Median of all numbers added so far."""

    def __init__(self):
        self.low = []  # max-heap, stored negated
        self.high = []  # min-heap

    def add_num(self, num: int) -> None:
        heapq.heappush(self.low, -num)
        heapq.heappush(self.high, -heapq.heappop(self.low))
        if len(self.high) > len(self.low):
            heapq.heappush(self.low, -heapq.heappop(self.high))

    def find_median(self) -> float:
        if len(self.low) > len(self.high):
            return -self.low[0]
        return (-self.low[0] + self.high[0]) / 2
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export class MedianFinder {
  private low = new MaxHeap<number>();
  private high = new MinHeap<number>();

  addNum(num: number): void {
    this.low.push(num);
    this.high.push(this.low.pop()!);
    if (this.high.size > this.low.size) {
      this.low.push(this.high.pop()!);
    }
  }

  findMedian(): number {
    if (this.low.size > this.high.size) {
      return this.low.peek()!;
    }
    return (this.low.peek()! + this.high.peek()!) / 2;
  }
}
`,
      },
    ],
  },
  testCases: [
    { id: 'mixed', name: 'Mixed arrivals', inputDisplay: 'add 8,3,11,5,9,1', ...stream([8, 3, 11, 5, 9, 1], [8, 5.5, 8, 6.5, 8, 6.5]) },
    { id: 'one', name: 'One value', inputDisplay: 'add 7', ...stream([7], [7]) },
    { id: 'up', name: 'Ascending', inputDisplay: 'add 1,2,3,4,5', ...stream([1, 2, 3, 4, 5], [1, 1.5, 2, 2.5, 3]) },
    { id: 'down', name: 'Descending', inputDisplay: 'add 9,6,2', ...stream([9, 6, 2], [9, 7.5, 6]) },
    { id: 'same', name: 'All equal', inputDisplay: 'add 4,4,4', ...stream([4, 4, 4], [4, 4, 4]) },
    { id: 'neg', name: 'Negatives', inputDisplay: 'add -5,-1,-10', ...stream([-5, -1, -10], [-5, -3, -5]) },
  ],
  complexity: { bruteForce: 'O(n) per add with a sorted list, O(n) space', optimal: 'O(log n) add, O(1) median, O(n) space' },
  trace,
};

export default spec;
