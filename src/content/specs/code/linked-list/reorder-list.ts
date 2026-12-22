import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, ListPanel, Tone } from '@/visuals/algo/types';

interface Input {
  head: number[];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Five nodes', input: { head: [1, 2, 3, 4, 5] } },
    { label: 'Six nodes', input: { head: [11, 22, 33, 44, 55, 66] } },
    { label: 'Two nodes', input: { head: [9, 4] } },
  ],
  validate: ({ head }) =>
    !Array.isArray(head) || head.length < 1 || head.length > 8 || head.some((v) => !Number.isInteger(v) || Math.abs(v) > 99)
      ? 'Use 1 to 8 whole numbers from -99 to 99.'
      : null,
  frames: ({ head }) => {
    const frames: Frame[] = [];
    const n = head.length;
    const next: (number | null)[] = head.map((_, i) => (i + 1 < n ? i + 1 : null));
    // Where each node is drawn.
    const spot = head.map((_, i) => ({ row: 0, col: i }));
    const merged = new Set<number>();

    const show = (
      title: string,
      note: string,
      code: Frame['code'],
      pointers: Record<string, number | null>,
      tones: Record<number, Tone> = {},
      result?: number[]
    ) => {
      const nodes: ListPanel['nodes'] = head.map((value, i) => ({
        id: String(i),
        value,
        next: next[i] === null ? null : String(next[i]),
        tone: tones[i] ?? (merged.has(i) ? 'done' : spot[i].row === 1 ? 'alt' : 'idle'),
        row: spot[i].row,
        col: spot[i].col,
      }));
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'list',
            label: 'List',
            nodes,
            pointers: Object.entries(pointers).map(([name, at]) => ({ name, at: at === null ? null : String(at) })),
          },
        ],
        ...(result ? { result } : {}),
      });
    };

    let slow = 0;
    let fast: number | null = 0;
    show('Goal: first, last, second, second last', 'The back half is needed in reverse. First find where it starts.', { ts: 'let fast: ListNode | null = head;', py: 'slow = fast = head' }, { slow, fast }, { 0: 'active' });
    while (fast !== null && next[fast] !== null) {
      slow = next[slow]!;
      fast = next[next[fast]!];
      show('slow moves 1, fast moves 2', 'When fast runs out, slow is in the middle.', { ts: 'fast = fast.next.next;', py: 'fast = fast.next.next' }, { slow, fast }, { [slow]: 'active' });
    }

    let curr: number | null = next[slow];
    next[slow] = null;
    const tail: number[] = [];
    for (let i = curr; i !== null; i = next[i]) tail.push(i);
    tail.forEach((i, k) => (spot[i] = { row: 1, col: k }));
    show('Cut after slow', tail.length ? 'Two separate lists now. The front one is always the longer of the two.' : 'Nothing comes after slow, so the back list is empty.', { ts: 'slow.next = null;', py: 'slow.next = None' }, { slow, curr });

    let back: number | null = null;
    while (curr !== null) {
      const nxt: number | null = next[curr];
      next[curr] = back;
      back = curr;
      curr = nxt;
      show(`Turn ${head[back]} around`, 'Save the following node, point this one at the previous one, step forward.', { ts: 'curr.next = back;', py: 'curr.next = back' }, { back, curr }, { [back]: 'active' });
    }

    [...tail].reverse().forEach((i, k) => (spot[i] = { row: 1, col: k }));
    let front: number | null = 0;
    show(tail.length ? 'Both halves are ready' : 'Nothing to weave', tail.length ? 'The back list, redrawn from its new head. Now take one node from each in turn.' : 'With no back list, the order is already right.', { ts: 'let front: ListNode | null = head;', py: 'front = head' }, { front, back });

    // Nodes already placed, in final order.
    const placed: number[] = [];
    const layout = (f: number | null, b: number | null) => {
      placed.forEach((i, k) => (spot[i] = { row: 0, col: k }));
      let col = placed.length;
      for (let i = f; i !== null && !placed.includes(i); i = next[i]) spot[i] = { row: 0, col: col++ };
      col = placed.length;
      for (let i = b; i !== null; i = next[i]) spot[i] = { row: 1, col: col++ };
    };
    while (back !== null) {
      const f: number = front!;
      const b: number = back;
      const frontNext: number | null = next[f];
      const backNext: number | null = next[b];
      next[f] = b;
      show(`${head[f]} points to ${head[b]}`, 'The next front and back nodes were saved, so this write loses nothing.', { ts: 'front!.next = back;', py: 'front.next = back' }, { front: f, back: b }, { [f]: 'active', [b]: 'compare' });
      next[b] = frontNext;
      placed.push(f, b);
      merged.add(f);
      merged.add(b);
      front = frontNext;
      back = backNext;
      layout(front, back);
      show(
        `${head[b]} is now woven in`,
        front === null ? 'The back node ends the list.' : `It points on to ${head[front]}, the next node from the front half.`,
        { ts: 'back.next = frontNext;', py: 'back.next = front_next' },
        { front, back }
      );
    }

    const result: number[] = [];
    for (let i: number | null = 0; i !== null; i = next[i]) {
      result.push(head[i]);
      merged.add(i);
    }
    result.forEach((_, k) => {
      let i = 0;
      for (let s = 0; s < k; s++) i = next[i]!;
      spot[i] = { row: 0, col: k };
    });
    show('Done, in place', 'The back list is used up. What remains of the front is already in its place.', { ts: 'while (back) {', py: 'while back:' }, {}, {}, result);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/linked-list/reorder-list',
  title: 'Reorder List',
  entryFnName: 'reorderList',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def reorder_list(head: Optional[ListNode]) -> None:
    """Rearrange in place: first, last, second, second last, and so on."""
    if not head:
        return

    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next

    curr = slow.next
    slow.next = None
    back = None
    while curr:
        nxt = curr.next
        curr.next = back
        back = curr
        curr = nxt

    front = head
    while back:
        front_next = front.next
        back_next = back.next
        front.next = back
        back.next = front_next
        front = front_next
        back = back_next
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function reorderList(head: ListNode | null): void {
  if (!head) return;

  let slow = head;
  let fast: ListNode | null = head;
  while (fast && fast.next) {
    slow = slow.next!;
    fast = fast.next.next;
  }

  let curr = slow.next;
  slow.next = null;
  let back: ListNode | null = null;
  while (curr) {
    const next: ListNode | null = curr.next;
    curr.next = back;
    back = curr;
    curr = next;
  }

  let front: ListNode | null = head;
  while (back) {
    const frontNext: ListNode | null = front!.next;
    const backNext: ListNode | null = back.next;
    front!.next = back;
    back.next = frontNext;
    front = frontNext;
    back = backNext;
  }
}
`,
      },
    ],
  },
  io: { args: ['list'], resultFromArg: 0, returns: 'list' },
  testCases: [
    { id: 'odd', name: 'Five nodes', inputDisplay: '[1,2,3,4,5]', args: [[1, 2, 3, 4, 5]], expected: [1, 5, 2, 4, 3] },
    { id: 'even', name: 'Six nodes', inputDisplay: '[11,22,33,44,55,66]', args: [[11, 22, 33, 44, 55, 66]], expected: [11, 66, 22, 55, 33, 44] },
    { id: 'one', name: 'One node', inputDisplay: '[7]', args: [[7]], expected: [7] },
    { id: 'two', name: 'Two nodes', inputDisplay: '[9,4]', args: [[9, 4]], expected: [9, 4] },
    { id: 'three', name: 'Three nodes', inputDisplay: '[1,2,3]', args: [[1, 2, 3]], expected: [1, 3, 2] },
    { id: 'empty', name: 'Empty list', inputDisplay: '[]', args: [[]], expected: [] },
  ],
  complexity: { bruteForce: 'O(n) time, O(n) space', optimal: 'O(n) time, O(1) space' },
  trace,
};

export default spec;
