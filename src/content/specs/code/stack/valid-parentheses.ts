import type { CodingSpec } from '@/content/specs/types';
import { toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  text: string;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: "Nested", input: {"text": "{[()()]}"} },
    { label: "Crossed", input: {"text": "([)]"} },
    { label: "Never closed", input: {"text": "(()"} },
    { label: "One closer too many", input: {"text": "()]"} },
  ],
  validate: ({ text }) =>
    typeof text !== 'string' || text.length > 14 || !/^[()[\]{}]*$/.test(text) || text.length < 1
      ? 'Use 1 to 14 of these: ( ) [ ] { }'
      : null,
  frames: ({ text }) => {
    const frames: Frame[] = [];
    const chars = [...text];
    const opener: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
    const stack: { value: string; id: string }[] = [];
    const done: number[] = [];

    const show = (title: string, note: string, code: Frame['code'], at: number, bad = false, result?: boolean) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            label: 'text',
            values: chars,
            tones: toneMap(done, 'done', at >= 0 ? [at] : [], bad ? 'bad' : 'active'),
          },
          { kind: 'stack', label: 'waiting to be closed', items: stack.map((s, i) => ({ ...s, tone: i === stack.length - 1 ? (bad ? 'bad' : 'compare') : 'idle' })) },
        ],
        ...(result === undefined ? {} : { result }),
      });
    };

    show('Start with nothing open', 'The stack will hold every bracket that has been opened and not yet closed.', { ts: 'const stack: string[] = [];', py: 'stack = []' }, -1);
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      if (!(ch in opener)) {
        stack.push({ value: ch, id: `b${i}` });
        show(`Open ${ch}: push it`, 'It must be closed before anything underneath it, so it goes on top.', { ts: 'stack.push(ch);', py: 'stack.append(ch)' }, i);
      } else if (!stack.length) {
        show(`${ch} has nothing to close`, 'The stack is empty, so this closer has no partner. Stop now.', { ts: 'if (stack.pop() !== opener[ch]) return false;', py: 'if not stack or stack.pop() != opener[ch]:' }, i, true, false);
        return frames;
      } else if (stack[stack.length - 1].value !== opener[ch]) {
        show(`${ch} meets ${stack[stack.length - 1].value}: wrong kind`, 'The newest open bracket must close first. It cannot, so no later character can fix this.', { ts: 'if (stack.pop() !== opener[ch]) return false;', py: 'if not stack or stack.pop() != opener[ch]:' }, i, true, false);
        return frames;
      } else {
        const top = stack.pop()!;
        done.push(Number(top.id.slice(1)), i);
        show(`${ch} closes ${top.value}`, 'The top matches, so this pair is finished. The bracket below is now the newest one open.', { ts: 'if (stack.pop() !== opener[ch]) return false;', py: 'if not stack or stack.pop() != opener[ch]:' }, i);
      }
    }
    const ok = stack.length === 0;
    show(ok ? 'Stack is empty: valid' : `${stack.length} still open: invalid`, ok ? 'Every opener found its closer in the right order.' : 'No closer was wrong, but some openers were never closed. This is why the last line checks the stack.', { ts: 'return stack.length === 0;', py: 'return not stack' }, -1, !ok, ok);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/stack/valid-parentheses',
  title: 'Valid Parentheses',
  entryFnName: 'isValid',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def is_valid(text: str) -> bool:
    """Is every bracket closed by its own kind, in the right order?"""
    opener = {")": "(", "]": "[", "}": "{"}
    stack = []

    for ch in text:
        if ch not in opener:
            stack.append(ch)
        else:
            if not stack or stack.pop() != opener[ch]:
                return False

    return not stack
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function isValid(text: string): boolean {
  const opener: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
  const stack: string[] = [];

  for (const ch of text) {
    if (!(ch in opener)) {
      stack.push(ch);
    } else {
      if (stack.pop() !== opener[ch]) return false;
    }
  }

  return stack.length === 0;
}
`,
      },
    ],
  },
  testCases: [
    { id: "nested", name: "Nested", inputDisplay: "\"{[()()]}\"", args: ["{[()()]}"], expected: true },
    { id: "crossed", name: "Crossed pairs", inputDisplay: "\"([)]\"", args: ["([)]"], expected: false },
    { id: "open", name: "Never closed", inputDisplay: "\"(()\"", args: ["(()"], expected: false },
    { id: "early", name: "Closer first", inputDisplay: "\"]()\"", args: ["]()"], expected: false },
    { id: "empty", name: "Empty", inputDisplay: "\"\"", args: [""], expected: true },
    { id: "one", name: "Single bracket", inputDisplay: "\"{\"", args: ["{"], expected: false },
    { id: "row", name: "Side by side", inputDisplay: "\"()[]{}\"", args: ["()[]{}"], expected: true },
  ],
  complexity: { bruteForce: 'O(n²) time, O(n) space (delete matching pairs until none are left)', optimal: 'O(n) time, O(n) space' },
  trace,
};

export default spec;
