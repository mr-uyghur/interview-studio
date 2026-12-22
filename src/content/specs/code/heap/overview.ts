import type { CodingSpec } from '@/content/specs/types';
import { heapPanel, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  nums: number[];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Seven numbers', input: { nums: [9, 4, 7, 1, 8, 2, 5] } },
    { label: 'Repeats', input: { nums: [3, 1, 3, 1, 2] } },
    { label: 'Already a heap', input: { nums: [1, 2, 3, 4] } },
  ],
  validate: ({ nums }) =>
    !Array.isArray(nums) || nums.length < 1 || nums.length > 9
      ? 'Use 1 to 9 numbers.'
      : nums.some((n) => !Number.isInteger(n) || Math.abs(n) > 99)
        ? 'Use whole numbers from -99 to 99.'
        : null,
  frames: ({ nums }) => {
    const frames: Frame[] = [];
    const heap = [...nums];
    const result: number[] = [];

    const show = (title: string, note: string, code: Frame['code'], tones: Record<number, Tone> = {}, done = false) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          heapPanel([...heap], { label: 'Heap as a tree', tones }),
          { kind: 'array', label: 'The same heap as a list', values: [...heap], tones: toneMap(...Object.entries(tones).flatMap(([i, t]) => [[i], t])) },
          { kind: 'array', label: 'Popped, in order', values: [...result], hideIndex: true },
        ],
        ...(done ? { result: [...result] } : {}),
      });
    };

    const siftDown = (start: number) => {
      let i = start;
      while (2 * i + 1 < heap.length) {
        let child = 2 * i + 1;
        if (child + 1 < heap.length && heap[child + 1] < heap[child]) child++;
        if (heap[i] <= heap[child]) {
          show(`${heap[i]} is no bigger than its children`, 'The parent rule holds here, so sifting stops.', { ts: 'if (heap[i] <= heap[child]) return;', py: 'if heap[i] <= heap[child]:' }, { [i]: 'done' });
          return;
        }
        const big = heap[i];
        const small = heap[child];
        [heap[i], heap[child]] = [small, big];
        show(`Swap ${big} with ${small}`, `${small} is the smaller child, so it is safe as the new parent. ${big} moves down one level.`, { ts: '[heap[i], heap[child]] = [heap[child], heap[i]];', py: 'heap[i], heap[child] = heap[child], heap[i]' }, { [i]: 'done', [child]: 'active' });
        i = child;
      }
    };

    show('Any list is already a tree', 'Position i has children at 2i+1 and 2i+2. Nothing is ordered yet. Heapify fixes parents from the bottom up; leaves need no work.', { ts: 'const heap = [...nums];', py: 'heap = list(nums)' });
    for (let i = Math.floor(heap.length / 2) - 1; i >= 0; i--) {
      show(`Heapify: check ${heap[i]}`, 'Both subtrees below are already heaps. Only this value may be out of place.', { ts: 'siftDown(i);', py: 'sift_down(i)' }, { [i]: 'active' });
      siftDown(i);
    }
    while (heap.length > 0) {
      const top = heap[0];
      result.push(top);
      const last = heap.pop()!;
      if (heap.length === 0) {
        show(`Pop ${top}`, 'That was the last value.', { ts: 'result.push(heap[0]);', py: 'result.append(heap[0])' });
        break;
      }
      heap[0] = last;
      show(`Pop ${top}, move ${last} to the top`, 'The root was the smallest. The last leaf fills the hole, which keeps the tree complete.', { ts: 'heap[0] = last;', py: 'heap[0] = last' }, { 0: 'active' });
      siftDown(0);
    }
    show('Drained in sorted order', 'Each pop returned the smallest value left.', { ts: 'return result;', py: 'return result' }, {}, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/heap/overview',
  title: 'Build a heap and drain it',
  entryFnName: 'heapSort',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def heap_sort(nums: list[int]) -> list[int]:
    """Sort by building a min-heap, then popping until it is empty."""
    heap = list(nums)

    def sift_down(i: int) -> None:
        while 2 * i + 1 < len(heap):
            child = 2 * i + 1
            if child + 1 < len(heap) and heap[child + 1] < heap[child]:
                child += 1
            if heap[i] <= heap[child]:
                return
            heap[i], heap[child] = heap[child], heap[i]
            i = child

    for i in range(len(heap) // 2 - 1, -1, -1):
        sift_down(i)

    result = []
    while heap:
        result.append(heap[0])
        last = heap.pop()
        if heap:
            heap[0] = last
            sift_down(0)
    return result
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function heapSort(nums: number[]): number[] {
  const heap = [...nums];

  const siftDown = (i: number) => {
    while (2 * i + 1 < heap.length) {
      let child = 2 * i + 1;
      if (child + 1 < heap.length && heap[child + 1] < heap[child]) child++;
      if (heap[i] <= heap[child]) return;
      [heap[i], heap[child]] = [heap[child], heap[i]];
      i = child;
    }
  };

  for (let i = Math.floor(heap.length / 2) - 1; i >= 0; i--) {
    siftDown(i);
  }

  const result: number[] = [];
  while (heap.length > 0) {
    result.push(heap[0]);
    const last = heap.pop()!;
    if (heap.length > 0) {
      heap[0] = last;
      siftDown(0);
    }
  }
  return result;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'mixed', name: 'Mixed', inputDisplay: '[9,4,7,1,8,2,5]', args: [[9, 4, 7, 1, 8, 2, 5]], expected: [1, 2, 4, 5, 7, 8, 9] },
    { id: 'empty', name: 'Empty', inputDisplay: '[]', args: [[]], expected: [] },
    { id: 'one', name: 'One value', inputDisplay: '[6]', args: [[6]], expected: [6] },
    { id: 'dupes', name: 'Repeats', inputDisplay: '[3,1,3,1,2]', args: [[3, 1, 3, 1, 2]], expected: [1, 1, 2, 3, 3] },
    { id: 'neg', name: 'Negatives', inputDisplay: '[0,-5,3,-1]', args: [[0, -5, 3, -1]], expected: [-5, -1, 0, 3] },
    { id: 'desc', name: 'Reversed', inputDisplay: '[5,4,3,2,1]', args: [[5, 4, 3, 2, 1]], expected: [1, 2, 3, 4, 5] },
  ],
  complexity: { bruteForce: 'O(n²) time, O(n) space', optimal: 'O(n log n) time, O(n) space' },
  trace,
};

export default spec;
