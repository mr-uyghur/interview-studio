import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, ListPanel, Tone } from '@/visuals/algo/types';

interface Input {
  head: number[];
  n: number;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Second from the end', input: { head: [12, 25, 31, 47, 58, 64], n: 2 } },
    { label: 'Remove the head', input: { head: [5, 9, 2], n: 3 } },
    { label: 'Only node', input: { head: [7], n: 1 } },
  ],
  validate: ({ head, n }) =>
    !Array.isArray(head) || head.length < 1 || head.length > 8 || head.some((v) => !Number.isInteger(v) || Math.abs(v) > 99)
      ? 'Use 1 to 8 whole numbers from -99 to 99.'
      : !Number.isInteger(n) || n < 1 || n > head.length
        ? `n must be from 1 to ${head.length}.`
        : null,
  frames: ({ head, n }) => {
    const frames: Frame[] = [];
    const size = head.length;
    // Position 0 is the dummy; position i holds head[i - 1].
    let slow = 0;
    let fast = 0;
    let removed: number | null = null;

    const show = (title: string, note: string, code: Frame['code'], result?: number[]) => {
      const nodes: ListPanel['nodes'] = ['D', ...head].map((value, i) => {
        let next = i < size ? i + 1 : null;
        if (removed !== null && i === removed - 1) next = removed < size ? removed + 1 : null;
        let tone: Tone = i === 0 ? 'alt' : 'idle';
        if (i === slow) tone = 'active';
        if (i === fast && i !== slow) tone = 'compare';
        if (i === removed) tone = 'bad';
        return { id: String(i), value, next: next === null ? null : String(next), tone, row: i === removed ? 1 : 0, col: i };
      });
      frames.push({
        title,
        note,
        code,
        vars: { n, gap: fast - slow },
        panels: [
          {
            kind: 'list',
            label: 'D is the dummy node',
            nodes,
            pointers: result
              ? []
              : [
                  { name: 'slow', at: String(slow) },
                  { name: 'fast', at: String(fast) },
                ],
          },
        ],
        ...(result ? { result } : {}),
      });
    };

    show('Put a dummy in front of the head', 'Now every real node has a node before it, including the head.', { ts: 'const dummy = new ListNode(0, head);', py: 'dummy = ListNode(0, head)' });
    for (let i = 0; i < n; i++) {
      fast++;
      show(`Give fast a head start: ${i + 1} of ${n}`, `Open a gap of exactly ${n} between the two pointers.`, { ts: 'fast = fast.next!;', py: 'fast = fast.next' });
    }
    while (fast < size) {
      slow++;
      fast++;
      show('Move both by one', `The gap stays ${n}. We stop when fast is on the last node.`, { ts: 'slow = slow.next!;', py: 'slow = slow.next' });
    }
    removed = slow + 1;
    show(
      `slow sits just before ${head[removed - 1]}`,
      `fast is on the last node and slow is ${n} behind it, so the node after slow is number ${n} from the end. Route around it.`,
      { ts: 'slow.next = slow.next!.next;', py: 'slow.next = slow.next.next' }
    );
    const result = head.filter((_, i) => i !== removed! - 1);
    show(
      'Return what the dummy points to',
      removed === 1 ? 'The head was removed, and dummy.next already names the new head. No special case.' : 'The head did not change here, and the same line covers the case where it does.',
      { ts: 'return dummy.next;', py: 'return dummy.next' },
      result
    );
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/linked-list/remove-nth-node-from-end-of-list',
  title: 'Remove Nth Node From End of List',
  entryFnName: 'removeNthFromEnd',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def remove_nth_from_end(head: Optional[ListNode], n: int) -> Optional[ListNode]:
    """Unlink the n-th node counted from the tail (the tail is 1)."""
    dummy = ListNode(0, head)
    slow = fast = dummy

    for _ in range(n):
        fast = fast.next

    while fast.next:
        slow = slow.next
        fast = fast.next

    slow.next = slow.next.next
    return dummy.next
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function removeNthFromEnd(head: ListNode | null, n: number): ListNode | null {
  const dummy = new ListNode(0, head);
  let slow = dummy;
  let fast = dummy;

  for (let i = 0; i < n; i++) {
    fast = fast.next!;
  }

  while (fast.next) {
    slow = slow.next!;
    fast = fast.next;
  }

  slow.next = slow.next!.next;
  return dummy.next;
}
`,
      },
    ],
  },
  io: { args: ['list', 'json'], returns: 'list' },
  testCases: [
    { id: 'second', name: 'Second from the end', inputDisplay: 'head = [12,25,31,47,58,64], n = 2', args: [[12, 25, 31, 47, 58, 64], 2], expected: [12, 25, 31, 47, 64] },
    { id: 'tail', name: 'Remove the tail', inputDisplay: 'head = [8,3,6], n = 1', args: [[8, 3, 6], 1], expected: [8, 3] },
    { id: 'head', name: 'Remove the head', inputDisplay: 'head = [5,9,2], n = 3', args: [[5, 9, 2], 3], expected: [9, 2] },
    { id: 'only', name: 'Only node', inputDisplay: 'head = [7], n = 1', args: [[7], 1], expected: [] },
    { id: 'pair', name: 'Two nodes, remove first', inputDisplay: 'head = [1,2], n = 2', args: [[1, 2], 2], expected: [2] },
    { id: 'repeats', name: 'Equal values', inputDisplay: 'head = [4,4,4,4], n = 3', args: [[4, 4, 4, 4], 3], expected: [4, 4, 4] },
  ],
  complexity: { bruteForce: 'O(L) time, two passes, O(1) space', optimal: 'O(L) time, one pass, O(1) space' },
  trace,
};

export default spec;
