import type { CodingSpec } from '@/content/specs/types';
import { listPanel, range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  head: number[];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Odd length, mirrored', input: { head: [2, 7, 5, 7, 2] } },
    { label: 'Mismatch', input: { head: [3, 8, 8, 1] } },
    { label: 'Two equal nodes', input: { head: [6, 6] } },
  ],
  validate: ({ head }) =>
    !Array.isArray(head) || head.length < 1 || head.length > 9 || head.some((v) => !Number.isInteger(v) || Math.abs(v) > 99)
      ? 'Use 1 to 9 whole numbers from -99 to 99.'
      : null,
  frames: ({ head }) => {
    const frames: Frame[] = [];
    const n = head.length;
    const next: Record<string, string | null> = {};
    head.forEach((_, i) => (next[i] = i + 1 < n ? String(i + 1) : null));
    const id = (i: number | null) => (i === null ? null : String(i));
    const to = (i: number): number | null => (next[i] === null ? null : Number(next[i]));

    const show = (
      title: string,
      note: string,
      code: Frame['code'],
      pointers: Record<string, number | null>,
      tones: Record<string, Tone> = {},
      result?: boolean
    ) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          listPanel(head, {
            label: 'List',
            next: { ...next },
            tones,
            pointers: Object.entries(pointers).map(([name, at]) => ({ name, at: id(at) })),
          }),
        ],
        ...(result === undefined ? {} : { result }),
      });
    };

    let slow = 0;
    let fast: number | null = 0;
    show('Find where the second half starts', 'A singly linked list cannot be read backwards. First locate the middle: slow steps 1, fast steps 2.', { ts: 'let fast = head;', py: 'slow = fast = head' }, { slow, fast });
    while (fast !== null && to(fast) !== null) {
      slow = to(slow)!;
      fast = to(to(fast)!);
      show('slow moves 1, fast moves 2', 'When fast runs out of list, slow has covered half as much.', { ts: 'fast = fast.next.next;', py: 'fast = fast.next.next' }, { slow, fast }, toneMap([slow], 'active'));
    }
    const mid = slow;
    let node: number | null = mid;
    let prev: number | null = null;
    show('slow is at the second half', 'Now flip the arrows from here to the tail, so we can walk that half backwards.', { ts: 'const back = reverse(slow);', py: 'back = reverse(slow)' }, { node, prev }, toneMap(range(mid, n - 1), 'alt'));
    while (node !== null) {
      const nxt: number | null = to(node);
      next[node] = id(prev);
      prev = node;
      node = nxt;
      show(`Point ${head[prev]} backwards`, 'Save the next node first, then redirect this arrow to the node behind it.', { ts: 'node.next = prev;', py: 'node.next = prev' }, { prev, node }, toneMap(range(mid, n - 1), 'alt', [prev], 'active'));
    }

    const back = prev!;
    let left: number = 0;
    let right: number | null = back;
    const matched: number[] = [];
    let same = true;
    show('Walk in from both ends', 'left starts at the head, right at the old tail. Both now move toward the middle.', { ts: 'let right = back;', py: 'left, right = head, back' }, { left, right });
    while (right !== null) {
      if (head[left] !== head[right]) {
        same = false;
        show(`${head[left]} is not ${head[right]}`, 'One mismatched pair is enough. Stop comparing, but still repair the list.', { ts: 'if (left!.val !== right.val) {', py: 'if left.val != right.val:' }, { left, right }, toneMap(matched, 'done', [left, right], 'bad'));
        break;
      }
      matched.push(left, right);
      show(`${head[left]} matches ${head[right]}`, 'This mirrored pair agrees. Move both pointers inward.', { ts: 'if (left!.val !== right.val) {', py: 'if left.val != right.val:' }, { left, right }, toneMap(matched, 'done'));
      left = to(left) ?? left;
      right = to(right);
    }

    head.forEach((_, i) => (next[i] = i + 1 < n ? String(i + 1) : null));
    show('Reverse the half again', 'The caller still owns this list. Reversing a second time restores every arrow.', { ts: 'reverse(back);', py: 'reverse(back)' }, {}, toneMap(range(mid, n - 1), 'alt'));
    show(
      same ? 'It is a palindrome' : 'It is not a palindrome',
      'Only a handful of pointers were used, and the list is back as it was.',
      { ts: 'return same;', py: 'return same' },
      {},
      toneMap(range(0, n - 1), same ? 'done' : 'mute'),
      same
    );
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/linked-list/palindrome-linked-list',
  title: 'Palindrome Linked List',
  entryFnName: 'isPalindrome',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def is_palindrome(head: Optional[ListNode]) -> bool:
    """True if the values read the same in both directions."""
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next

    back = reverse(slow)
    left, right = head, back
    same = True
    while right:
        if left.val != right.val:
            same = False
            break
        left = left.next
        right = right.next

    reverse(back)
    return same


def reverse(node: Optional[ListNode]) -> Optional[ListNode]:
    prev = None
    while node:
        nxt = node.next
        node.next = prev
        prev = node
        node = nxt
    return prev
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function isPalindrome(head: ListNode | null): boolean {
  let slow = head;
  let fast = head;
  while (fast && fast.next) {
    slow = slow!.next;
    fast = fast.next.next;
  }

  const back = reverse(slow);
  let left = head;
  let right = back;
  let same = true;
  while (right) {
    if (left!.val !== right.val) {
      same = false;
      break;
    }
    left = left!.next;
    right = right.next;
  }

  reverse(back);
  return same;
}

function reverse(node: ListNode | null): ListNode | null {
  let prev: ListNode | null = null;
  while (node) {
    const next: ListNode | null = node.next;
    node.next = prev;
    prev = node;
    node = next;
  }
  return prev;
}
`,
      },
    ],
  },
  io: { args: ['list'] },
  testCases: [
    { id: 'odd', name: 'Odd length, mirrored', inputDisplay: '[2,7,5,7,2]', args: [[2, 7, 5, 7, 2]], expected: true },
    { id: 'even', name: 'Even length, mirrored', inputDisplay: '[9,4,4,9]', args: [[9, 4, 4, 9]], expected: true },
    { id: 'mismatch', name: 'Ends differ', inputDisplay: '[3,8,8,1]', args: [[3, 8, 8, 1]], expected: false },
    { id: 'inner', name: 'Only the middle pair differs', inputDisplay: '[1,2,3,1]', args: [[1, 2, 3, 1]], expected: false },
    { id: 'one', name: 'One node', inputDisplay: '[5]', args: [[5]], expected: true },
    { id: 'two', name: 'Two different nodes', inputDisplay: '[1,2]', args: [[1, 2]], expected: false },
    { id: 'empty', name: 'Empty list', inputDisplay: '[]', args: [[]], expected: true },
  ],
  complexity: { bruteForce: 'O(n) time, O(n) space', optimal: 'O(n) time, O(1) space' },
  trace,
};

export default spec;
