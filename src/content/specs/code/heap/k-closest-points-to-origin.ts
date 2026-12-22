import type { CodingSpec } from '@/content/specs/types';
import { heapPanel, range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  points: number[][];
  k: number;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Six shops, keep 3', input: { points: [[5, 4], [1, 2], [-3, 1], [6, -2], [2, -1], [0, 4]], k: 3 } },
    { label: 'Same distance', input: { points: [[3, 4], [0, 5], [1, 1]], k: 1 } },
    { label: 'Keep everything', input: { points: [[2, 2], [-1, 0]], k: 2 } },
  ],
  validate: ({ points, k }) =>
    !Array.isArray(points) || points.length < 1 || points.length > 10
      ? 'Use 1 to 10 points.'
      : points.some((p) => !Array.isArray(p) || p.length !== 2 || p.some((v) => !Number.isInteger(v) || Math.abs(v) > 20))
        ? 'Each point is [x, y] with whole numbers from -20 to 20.'
        : !Number.isInteger(k) || k < 1 || k > points.length
          ? 'k must be between 1 and the number of points.'
          : null,
  frames: ({ points, k }) => {
    const frames: Frame[] = [];
    const names = points.map(([x, y]) => `(${x},${y})`);
    // Sorted farthest first, which is a valid max-heap.
    const kept: { d: number; p: number[] }[] = [];

    const show = (title: string, note: string, code: Frame['code'], i: number, done = false) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          { kind: 'array', label: 'points', values: names, tones: toneMap(range(0, i - 1), 'mute', i >= 0 && i < points.length ? [i] : [], 'active') },
          heapPanel(kept.map((e) => e.d), { label: 'Squared distances kept (farthest on top)', tones: kept.length ? { 0: done ? 'done' : 'compare' } : {} }),
          { kind: 'array', label: 'Kept points, same order as the heap', values: kept.map((e) => `(${e.p[0]},${e.p[1]})`), hideIndex: true },
        ],
        ...(done ? { result: kept.map((e) => e.p) } : {}),
      });
    };
    const push = (d: number, p: number[]) => {
      kept.push({ d, p });
      kept.sort((a, b) => b.d - a.d);
    };

    show('Keep the k nearest, farthest on top', 'Compare x² + y². The square root would not change which point is nearer.', { ts: 'const heap = new MaxHeap<[number, number[]]>((a, b) => b[0] - a[0]);', py: 'heap = []' }, -1);
    points.forEach(([x, y], i) => {
      const d = x * x + y * y;
      if (kept.length < k) {
        push(d, [x, y]);
        show(`${names[i]} joins at ${d}`, `Fewer than ${k} points kept, so it gets in.`, { ts: 'heap.push([dist, [x, y]]);', py: 'heapq.heappush(heap, (-dist, x, y))' }, i);
      } else if (d < kept[0].d) {
        const out = kept.shift()!;
        push(d, [x, y]);
        show(`${d} is nearer than ${out.d}: replace`, `The farthest kept point (${out.p[0]},${out.p[1]}) now has ${k} points closer than it.`, { ts: 'heap.push([dist, [x, y]]);@@2', py: 'heapq.heapreplace(heap, (-dist, x, y))' }, i);
      } else {
        show(`${d} is not nearer than ${kept[0].d}`, `There are already ${k} points at least this close. Skip ${names[i]}.`, { ts: '} else if (dist < heap.peek()![0]) {', py: 'elif dist < -heap[0][0]:' }, i);
      }
    });
    show(`The ${k} nearest remain`, 'Order does not matter, so return the heap contents as they are.', { ts: 'return result;', py: 'return [[x, y] for _, x, y in heap]' }, points.length, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/heap/k-closest-points-to-origin',
  title: 'K Closest Points to Origin',
  entryFnName: 'kClosest',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def k_closest(points: list[list[int]], k: int) -> list[list[int]]:
    """The k points nearest to (0, 0), in any order."""
    heap = []

    for x, y in points:
        dist = x * x + y * y
        if len(heap) < k:
            heapq.heappush(heap, (-dist, x, y))
        elif dist < -heap[0][0]:
            heapq.heapreplace(heap, (-dist, x, y))

    return [[x, y] for _, x, y in heap]
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function kClosest(points: number[][], k: number): number[][] {
  const heap = new MaxHeap<[number, number[]]>((a, b) => b[0] - a[0]);

  for (const [x, y] of points) {
    const dist = x * x + y * y;
    if (heap.size < k) {
      heap.push([dist, [x, y]]);
    } else if (dist < heap.peek()![0]) {
      heap.pop();
      heap.push([dist, [x, y]]);
    }
  }

  const result: number[][] = [];
  while (heap.size > 0) {
    result.push(heap.pop()![1]);
  }
  return result;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'shops', name: 'Six points', inputDisplay: 'k=3', args: [[[5, 4], [1, 2], [-3, 1], [6, -2], [2, -1], [0, 4]], 3], expected: [[1, 2], [2, -1], [-3, 1]], unorderedArray: 'outer' },
    { id: 'one', name: 'One point', inputDisplay: '[[7,7]], k=1', args: [[[7, 7]], 1], expected: [[7, 7]], unorderedArray: 'outer' },
    { id: 'origin', name: 'Point at origin', inputDisplay: '[[2,0],[0,0]], k=1', args: [[[2, 0], [0, 0]], 1], expected: [[0, 0]], unorderedArray: 'outer' },
    { id: 'tie', name: 'Tie inside the answer', inputDisplay: '[[3,4],[9,9],[0,5]], k=2', args: [[[3, 4], [9, 9], [0, 5]], 2], expected: [[3, 4], [0, 5]], unorderedArray: 'outer' },
    { id: 'dupes', name: 'Repeated point', inputDisplay: '[[1,1],[1,1],[4,4]], k=2', args: [[[1, 1], [1, 1], [4, 4]], 2], expected: [[1, 1], [1, 1]], unorderedArray: 'outer' },
    { id: 'all', name: 'k is the length', inputDisplay: '[[2,2],[-1,0]], k=2', args: [[[2, 2], [-1, 0]], 2], expected: [[-1, 0], [2, 2]], unorderedArray: 'outer' },
  ],
  complexity: { bruteForce: 'O(n log n) time, O(n) space', optimal: 'O(n log k) time, O(k) space' },
  trace,
};

export default spec;
