import type { CodingSpec } from '@/content/specs/types';
import { listPanel } from '@/visuals/algo/build';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  values: number[];
  pos: number;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Loop after a short tail', input: { values: [7, 3, 9, 4, 8, 2], pos: 2 } },
    { label: 'No loop', input: { values: [5, 1, 6, 2, 8], pos: -1 } },
    { label: 'Two-node ring', input: { values: [4, 1], pos: 0 } },
  ],
  validate: ({ values, pos }) =>
    !Array.isArray(values) || values.length > 9 || values.some((v) => !Number.isInteger(v) || Math.abs(v) > 99)
      ? 'Use up to 9 whole numbers from -99 to 99.'
      : !Number.isInteger(pos) || pos < -1 || pos >= values.length
        ? 'pos is -1 (no loop) or the index the last node points back to.'
        : null,
  args: ({ values, pos }) => [{ values, pos }],
  frames: ({ values, pos }) => {
    const frames: Frame[] = [];
    const n = values.length;
    const next = (i: number | null) => (i === null ? null : i + 1 < n ? i + 1 : pos >= 0 ? pos : null);
    const links: Record<string, string | null> = {};
    values.forEach((_, i) => {
      const to = next(i);
      links[i] = to === null ? null : String(to);
    });
    let slow: number | null = n ? 0 : null;
    let fast: number | null = n ? 0 : null;

    const show = (title: string, note: string, code: Frame['code'], vars: Frame['vars'], result?: boolean) => {
      const tones: Record<string, Tone> = {};
      if (slow !== null) tones[slow] = 'active';
      if (fast !== null) tones[fast] = fast === slow && result === true ? 'done' : 'compare';
      frames.push({
        title,
        note,
        code,
        vars,
        panels: [
          listPanel(values, {
            label: 'List',
            next: links,
            tones,
            pointers: [
              { name: 'slow', at: slow === null ? null : String(slow) },
              { name: 'fast', at: fast === null ? null : String(fast) },
            ],
          }),
        ],
        ...(result === undefined ? {} : { result }),
      });
    };

    show('Both pointers start at the head', 'slow will move one node per turn, fast two. We never store which nodes we have seen.', { ts: 'let fast = head;', py: 'slow = fast = head' }, {});
    let steps = 0;
    while (fast !== null && next(fast) !== null) {
      slow = next(slow);
      fast = next(next(fast));
      steps++;
      if (slow === fast) {
        show('They landed on the same node', 'Two pointers moving forward at different speeds can only meet again inside a loop.', { ts: 'if (slow === fast) return true;', py: 'if slow is fast:' }, { steps }, true);
        return frames;
      }
      const inLoop = pos >= 0 && slow! >= pos && fast !== null && fast >= pos;
      let gap = 0;
      if (inLoop) for (let i = fast; i !== slow; i = next(i)) gap++;
      show(
        inLoop ? `Both in the loop: fast is ${gap} behind` : 'slow moves 1, fast moves 2',
        inLoop
          ? `fast needs ${gap} more node${gap === 1 ? '' : 's'} of ground. Each turn it gains exactly 1, so it cannot jump past slow.`
          : 'They are not on the same node yet. Keep going while fast has two nodes it can step over.',
        { ts: 'fast = fast.next.next;', py: 'fast = fast.next.next' },
        inLoop ? { steps, gap } : { steps }
      );
    }
    show('fast reached the end', 'A list with a loop has no end. So there is no loop.', { ts: 'return false;', py: 'return False' }, { steps }, false);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/linked-list/linked-list-cycle',
  title: 'Linked List Cycle',
  entryFnName: 'hasCycle',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def has_cycle(head: Optional[ListNode]) -> bool:
    """True if following next pointers ever revisits a node."""
    slow = fast = head

    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            return True

    return False
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function hasCycle(head: ListNode | null): boolean {
  let slow = head;
  let fast = head;

  while (fast && fast.next) {
    slow = slow!.next;
    fast = fast.next.next;
    if (slow === fast) return true;
  }

  return false;
}
`,
      },
    ],
  },
  io: { args: ['cycleList'] },
  testCases: [
    { id: 'loop', name: 'Loop after a short tail', inputDisplay: 'values = [7,3,9,4,8,2], pos = 2', args: [{ values: [7, 3, 9, 4, 8, 2], pos: 2 }], expected: true },
    { id: 'straight', name: 'No loop', inputDisplay: 'values = [5,1,6,2,8], pos = -1', args: [{ values: [5, 1, 6, 2, 8], pos: -1 }], expected: false },
    { id: 'empty', name: 'Empty list', inputDisplay: 'values = [], pos = -1', args: [{ values: [], pos: -1 }], expected: false },
    { id: 'one', name: 'One node, no loop', inputDisplay: 'values = [4], pos = -1', args: [{ values: [4], pos: -1 }], expected: false },
    { id: 'self', name: 'Node pointing at itself', inputDisplay: 'values = [4], pos = 0', args: [{ values: [4], pos: 0 }], expected: true },
    { id: 'ring', name: 'Tail points at the head', inputDisplay: 'values = [1,2], pos = 0', args: [{ values: [1, 2], pos: 0 }], expected: true },
    { id: 'repeats', name: 'Equal values, no loop', inputDisplay: 'values = [6,6,6,6], pos = -1', args: [{ values: [6, 6, 6, 6], pos: -1 }], expected: false },
  ],
  complexity: { bruteForce: 'O(n) time, O(n) space', optimal: 'O(n) time, O(1) space' },
  trace,
};

export default spec;
