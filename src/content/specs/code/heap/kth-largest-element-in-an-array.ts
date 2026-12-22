import type { CodingSpec } from '@/content/specs/types';
import { heapPanel, range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  nums: number[];
  k: number;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Third largest', input: { nums: [5, 12, 3, 9, 15, 7, 11], k: 3 } },
    { label: 'Duplicates', input: { nums: [4, 8, 8, 2, 8, 6], k: 2 } },
    { label: 'k equals length', input: { nums: [7, 1, 5], k: 3 } },
  ],
  validate: ({ nums, k }) =>
    !Array.isArray(nums) || nums.length < 1 || nums.length > 12
      ? 'Use 1 to 12 numbers.'
      : nums.some((n) => !Number.isInteger(n) || Math.abs(n) > 99)
        ? 'Use whole numbers from -99 to 99.'
        : !Number.isInteger(k) || k < 1 || k > nums.length
          ? 'k must be between 1 and the number of values.'
          : null,
  frames: ({ nums, k }) => {
    const frames: Frame[] = [];
    // A sorted array is a valid min-heap, so it can stand in for one here.
    const heap: number[] = [];

    const show = (title: string, note: string, code: Frame['code'], i: number, done = false) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            label: 'nums',
            values: nums,
            tones: toneMap(range(0, i - 1), 'mute', i >= 0 && i < nums.length ? [i] : [], 'active'),
          },
          heapPanel([...heap], { label: `Best ${k} so far (smallest on top)`, tones: heap.length ? { 0: done ? 'done' : 'compare' } : {} }),
        ],
        vars: { k, size: heap.length },
        ...(done ? { result: heap[0] } : {}),
      });
    };
    const push = (v: number) => {
      heap.push(v);
      heap.sort((a, b) => a - b);
    };

    show('Keep a club of the k largest', 'The heap holds at most k values. Its smallest member sits on top and is the first to be thrown out.', { ts: 'const heap = new MinHeap<number>();', py: 'heap = []' }, -1);
    nums.forEach((n, i) => {
      if (heap.length < k) {
        push(n);
        show(`Room left: ${n} joins`, 'With fewer than k values, everything gets in.', { ts: 'heap.push(num);', py: 'heapq.heappush(heap, num)' }, i);
      } else if (n > heap[0]) {
        const out = heap.shift()!;
        push(n);
        show(`${n} beats ${out}: swap it in`, `${out} now has at least ${k} values ranked at or above it, so it can never be the answer.`, { ts: 'heap.push(num);@@2', py: 'heapq.heapreplace(heap, num)' }, i);
      } else {
        show(`${n} does not beat ${heap[0]}`, `The club already has ${k} values that are at least as large. Skip it.`, { ts: '} else if (num > heap.peek()!) {', py: 'elif num > heap[0]:' }, i);
      }
    });
    show(`The answer is ${heap[0]}`, `The heap holds the ${k} largest values, so its smallest is number ${k} from the top.`, { ts: 'return heap.peek()!;', py: 'return heap[0]' }, nums.length, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/heap/kth-largest-element-in-an-array',
  title: 'Kth Largest Element in an Array',
  entryFnName: 'findKthLargest',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def find_kth_largest(nums: list[int], k: int) -> int:
    """The k-th largest value, counting duplicates."""
    heap = []

    for num in nums:
        if len(heap) < k:
            heapq.heappush(heap, num)
        elif num > heap[0]:
            heapq.heapreplace(heap, num)

    return heap[0]
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function findKthLargest(nums: number[], k: number): number {
  const heap = new MinHeap<number>();

  for (const num of nums) {
    if (heap.size < k) {
      heap.push(num);
    } else if (num > heap.peek()!) {
      heap.pop();
      heap.push(num);
    }
  }

  return heap.peek()!;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'third', name: 'Third largest', inputDisplay: '[5,12,3,9,15,7,11], k=3', args: [[5, 12, 3, 9, 15, 7, 11], 3], expected: 11 },
    { id: 'one', name: 'One value', inputDisplay: '[4], k=1', args: [[4], 1], expected: 4 },
    { id: 'dupes', name: 'Duplicates count', inputDisplay: '[4,8,8,2,8,6], k=2', args: [[4, 8, 8, 2, 8, 6], 2], expected: 8 },
    { id: 'max', name: 'k is 1', inputDisplay: '[2,9,4], k=1', args: [[2, 9, 4], 1], expected: 9 },
    { id: 'min', name: 'k is the length', inputDisplay: '[7,1,5], k=3', args: [[7, 1, 5], 3], expected: 1 },
    { id: 'neg', name: 'Negatives', inputDisplay: '[-3,-10,-1,-7], k=2', args: [[-3, -10, -1, -7], 2], expected: -3 },
  ],
  complexity: { bruteForce: 'O(n log n) time, O(n) space', optimal: 'O(n log k) time, O(k) space' },
  trace,
};

export default spec;
