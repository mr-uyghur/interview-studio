import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, ListPanel, Tone } from '@/visuals/algo/types';

interface Input {
  head: number[];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Five nodes', input: { head: [10, 20, 30, 40, 50] } },
    { label: 'Even length', input: { head: [6, 2, 9, 4] } },
    { label: 'Three nodes', input: { head: [8, 3, 5] } },
  ],
  validate: ({ head }) =>
    !Array.isArray(head) || head.length < 1 || head.length > 8 || head.some((v) => !Number.isInteger(v) || Math.abs(v) > 99)
      ? 'Use 1 to 8 whole numbers from -99 to 99.'
      : null,
  frames: ({ head }) => {
    const frames: Frame[] = [];
    const values = ['D', ...head];
    const size = head.length;
    // Node 0 is the dummy. next[i] is where node i points; order is the drawing order.
    const next: (number | null)[] = values.map((_, i) => (i < size ? i + 1 : null));
    const order = values.map((_, i) => i);
    let prev = 0;

    const show = (
      title: string,
      note: string,
      code: Frame['code'],
      pair: [number, number] | null,
      done: number,
      result?: number[]
    ) => {
      const nodes: ListPanel['nodes'] = values.map((value, i) => {
        let tone: Tone = i === 0 ? 'alt' : order.indexOf(i) <= done ? 'done' : 'idle';
        if (pair && i === pair[0]) tone = 'active';
        if (pair && i === pair[1]) tone = 'compare';
        const to = next[i];
        return { id: String(i), value, next: to === null ? null : String(to), tone, col: order.indexOf(i) };
      });
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'list',
            label: 'D is the dummy node',
            nodes,
            pointers: result
              ? []
              : [
                  { name: 'prev', at: String(prev) },
                  ...(pair ? [{ name: 'first', at: String(pair[0]) }, { name: 'second', at: String(pair[1]) }] : []),
                ],
          },
        ],
        ...(result ? { result } : {}),
      });
    };

    let done = 0;
    show('Add a dummy before the head', 'prev is always the node just before the pair being swapped. The dummy gives the first pair one.', { ts: 'let prev = dummy;', py: 'prev = dummy' }, null, done);
    while (next[prev] !== null && next[next[prev]!] !== null) {
      const first = next[prev]!;
      const second = next[first]!;
      const pair: [number, number] = [first, second];
      show(`Next pair: ${values[first]} and ${values[second]}`, 'Name both nodes before changing anything. Three arrows must move.', { ts: 'const second = first.next!;', py: 'second = first.next' }, pair, done);
      next[first] = next[second];
      show(`1. ${values[first]} takes over what follows`, 'first now points past second. Do this while second.next still knows the rest of the list.', { ts: 'first.next = second.next;', py: 'first.next = second.next' }, pair, done);
      next[second] = first;
      show(`2. ${values[second]} points back at ${values[first]}`, 'The pair is now in the new order, but prev still points at first.', { ts: 'second.next = first;', py: 'second.next = first' }, pair, done);
      next[prev] = second;
      show(`3. prev points at ${values[second]}`, 'The last arrow. The list is whole again, with this pair swapped.', { ts: 'prev.next = second;', py: 'prev.next = second' }, pair, done);
      const a = order.indexOf(first);
      order[a] = second;
      order[a + 1] = first;
      done += 2;
      prev = first;
      show('Slide forward', `${values[first]} is now the second of its pair, so it is the node before the next pair.`, { ts: 'prev = first;', py: 'prev = first' }, null, done);
    }
    const result = order.slice(1).map((i) => head[i - 1]);
    show(
      next[prev] === null ? 'No nodes left' : 'One node left over',
      next[prev] === null ? 'Every node has been paired. Return dummy.next.' : 'A single node has no partner, so it stays where it is. Return dummy.next.',
      { ts: 'return dummy.next;', py: 'return dummy.next' },
      null,
      size,
      result
    );
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/linked-list/swap-nodes-in-pairs',
  title: 'Swap Nodes in Pairs',
  entryFnName: 'swapPairs',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def swap_pairs(head: Optional[ListNode]) -> Optional[ListNode]:
    """Swap each adjacent pair by relinking nodes, not by copying values."""
    dummy = ListNode(0, head)
    prev = dummy

    while prev.next and prev.next.next:
        first = prev.next
        second = first.next

        first.next = second.next
        second.next = first
        prev.next = second

        prev = first

    return dummy.next
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function swapPairs(head: ListNode | null): ListNode | null {
  const dummy = new ListNode(0, head);
  let prev = dummy;

  while (prev.next && prev.next.next) {
    const first = prev.next;
    const second = first.next!;

    first.next = second.next;
    second.next = first;
    prev.next = second;

    prev = first;
  }

  return dummy.next;
}
`,
      },
    ],
  },
  io: { args: ['list'], returns: 'list' },
  testCases: [
    { id: 'odd', name: 'Five nodes', inputDisplay: '[10,20,30,40,50]', args: [[10, 20, 30, 40, 50]], expected: [20, 10, 40, 30, 50] },
    { id: 'even', name: 'Even length', inputDisplay: '[6,2,9,4]', args: [[6, 2, 9, 4]], expected: [2, 6, 4, 9] },
    { id: 'empty', name: 'Empty list', inputDisplay: '[]', args: [[]], expected: [] },
    { id: 'one', name: 'One node', inputDisplay: '[8]', args: [[8]], expected: [8] },
    { id: 'two', name: 'Two nodes', inputDisplay: '[1,2]', args: [[1, 2]], expected: [2, 1] },
    { id: 'repeats', name: 'Repeated values', inputDisplay: '[5,5,7,7,5]', args: [[5, 5, 7, 7, 5]], expected: [5, 5, 7, 7, 5] },
  ],
  complexity: { bruteForce: 'O(n) time, O(n) space', optimal: 'O(n) time, O(1) space' },
  trace,
};

export default spec;
