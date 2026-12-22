import type { CodingSpec } from '@/content/specs/types';
import { heapPanel } from '@/visuals/algo/build';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  lists: number[][];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Three lists', input: { lists: [[2, 6, 9], [1, 7], [3, 4, 8]] } },
    { label: 'One list empty', input: { lists: [[5, 5], [], [1, 5]] } },
    { label: 'No overlap', input: { lists: [[1, 2], [3, 4]] } },
  ],
  validate: ({ lists }) =>
    !Array.isArray(lists) || lists.length > 4 || lists.some((l) => !Array.isArray(l) || l.length > 5)
      ? 'Use up to 4 lists of up to 5 numbers.'
      : lists.some((l) => l.some((n, i) => !Number.isInteger(n) || Math.abs(n) > 99 || (i > 0 && n < l[i - 1])))
        ? 'Each list must be whole numbers from -99 to 99, in ascending order.'
        : null,
  frames: ({ lists }) => {
    const frames: Frame[] = [];
    const taken = lists.map(() => 0);
    const out: number[] = [];
    // Kept sorted, which is a valid min-heap.
    const heap: { v: number; list: number }[] = [];

    const show = (title: string, note: string, code: Frame['code'], done = false) => {
      const inHeap = new Set(heap.map((e) => `${e.list}-${taken[e.list]}`));
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'list',
            label: 'Input lists (highlighted nodes are in the heap)',
            nodes: lists.flatMap((l, li) =>
              l.map((value, j) => {
                const id = `${li}-${j}`;
                const tone: Tone = j < taken[li] ? 'mute' : inHeap.has(id) ? 'compare' : 'idle';
                return { id, value, next: j + 1 < l.length ? `${li}-${j + 1}` : null, row: li, col: j, tone };
              })
            ),
          },
          heapPanel(heap.map((e) => e.v), { label: 'Heap: one head per list', tones: heap.length ? { 0: 'active' } : {} }),
          { kind: 'array', label: 'Merged', values: [...out], hideIndex: true },
        ],
        ...(done ? { result: [...out] } : {}),
      });
    };
    const push = (v: number, list: number) => {
      heap.push({ v, list });
      heap.sort((a, b) => a.v - b.v || a.list - b.list);
    };

    show('Only the heads can be next', 'Each list is sorted, so the smallest unused value overall is at the front of one of them.', { ts: 'const heap = new MinHeap<ListNode>((a, b) => a.val - b.val);', py: 'heap = []' });
    lists.forEach((l, li) => {
      if (l.length) {
        push(l[0], li);
        show(`Add head ${l[0]} from list ${li + 1}`, 'The heap gets at most one node from each list.', { ts: 'if (head) heap.push(head);', py: 'heapq.heappush(heap, (head.val, i, head))' });
      }
    });
    while (heap.length) {
      const { v, list } = heap.shift()!;
      out.push(v);
      taken[list]++;
      const next = lists[list][taken[list]];
      if (next !== undefined) push(next, list);
      show(
        next !== undefined ? `Take ${v}, add ${next}` : `Take ${v}; list ${list + 1} is used up`,
        next !== undefined ? `${v} is the smallest head, so it goes out next. Its successor from list ${list + 1} takes its place.` : `${v} is the smallest head. Nothing follows it, so the heap shrinks.`,
        next !== undefined ? { ts: 'if (node.next) heap.push(node.next);', py: 'heapq.heappush(heap, (node.next.val, i, node.next))' } : { ts: 'tail = node;', py: 'tail = node' }
      );
    }
    show('All lists are merged', 'The heap is empty, so every node has been linked once.', { ts: 'return dummy.next;', py: 'return dummy.next' }, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/heap/merge-k-sorted-lists',
  title: 'Merge K Sorted Lists',
  entryFnName: 'mergeKLists',
  defaultLang: 'python',
  io: { args: ['lists'], returns: 'list' },
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def merge_k_lists(lists: list) -> "ListNode | None":
    """Merge sorted linked lists into one sorted list."""
    heap = []
    for i, head in enumerate(lists):
        if head:
            heapq.heappush(heap, (head.val, i, head))

    dummy = tail = ListNode(0)
    while heap:
        _, i, node = heapq.heappop(heap)
        tail.next = node
        tail = node
        if node.next:
            heapq.heappush(heap, (node.next.val, i, node.next))

    return dummy.next
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function mergeKLists(lists: (ListNode | null)[]): ListNode | null {
  const heap = new MinHeap<ListNode>((a, b) => a.val - b.val);
  for (const head of lists) {
    if (head) heap.push(head);
  }

  const dummy = new ListNode(0);
  let tail = dummy;
  while (heap.size > 0) {
    const node = heap.pop()!;
    tail.next = node;
    tail = node;
    if (node.next) heap.push(node.next);
  }

  return dummy.next;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'three', name: 'Three lists', inputDisplay: '[[2,6,9],[1,7],[3,4,8]]', args: [[[2, 6, 9], [1, 7], [3, 4, 8]]], expected: [1, 2, 3, 4, 6, 7, 8, 9] },
    { id: 'none', name: 'No lists', inputDisplay: '[]', args: [[]], expected: [] },
    { id: 'empties', name: 'Only empty lists', inputDisplay: '[[],[]]', args: [[[], []]], expected: [] },
    { id: 'dupes', name: 'Equal values', inputDisplay: '[[5,5],[],[1,5]]', args: [[[5, 5], [], [1, 5]]], expected: [1, 5, 5, 5] },
    { id: 'single', name: 'One list', inputDisplay: '[[-2,0,4]]', args: [[[-2, 0, 4]]], expected: [-2, 0, 4] },
    { id: 'uneven', name: 'Uneven lengths', inputDisplay: '[[9],[1,2,3,4]]', args: [[[9], [1, 2, 3, 4]]], expected: [1, 2, 3, 4, 9] },
  ],
  complexity: { bruteForce: 'O(N k) time, O(1) extra space', optimal: 'O(N log k) time, O(k) space' },
  trace,
};

export default spec;
