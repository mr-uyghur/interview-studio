import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  keys: string;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: "Fix a typo", input: {"keys": "cat<<ode"} },
    { label: "Backspace first", input: {"keys": "<<hi<"} },
    { label: "Erase everything", input: {"keys": "ab<<<"} },
  ],
  validate: ({ keys }) =>
    typeof keys !== 'string' || keys.length < 1 || keys.length > 18 ? 'Use 1 to 18 keys. < means backspace.' : null,
  frames: ({ keys }) => {
    const frames: Frame[] = [];
    const chars = [...keys];
    const stack: { value: string; id: string }[] = [];

    const show = (title: string, note: string, code: Frame['code'], at: number, result?: string) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            label: 'keys pressed',
            values: chars,
            tones: toneMap(range(0, at - 1), 'mute', at >= 0 && at < chars.length ? [at] : [], 'active'),
          },
          { kind: 'stack', label: 'text on screen (top is the last letter)', items: stack.map((s, i) => ({ ...s, tone: result === undefined && i === stack.length - 1 ? 'compare' : result === undefined ? 'idle' : 'done' })) },
        ],
        ...(result === undefined ? {} : { result }),
      });
    };

    show('Nothing typed yet', 'Only the newest letter can ever be erased, so a stack holds exactly what we need.', { ts: 'const stack: string[] = [];', py: 'stack = []' }, -1);
    chars.forEach((key, i) => {
      if (key !== '<') {
        stack.push({ value: key, id: `k${i}` });
        show(`Push "${key}"`, 'A normal key goes on top. It is now the next thing a backspace would remove.', { ts: 'stack.push(key);', py: 'stack.append(key)' }, i);
      } else if (stack.length) {
        const gone = stack.pop()!;
        show(`Backspace pops "${gone.value}"`, 'The most recent surviving letter leaves first. Older letters stay where they are.', { ts: 'stack.pop();', py: 'stack.pop()' }, i);
      } else {
        show('Backspace on an empty screen', 'There is nothing to erase. Check for empty before you pop.', { ts: 'if (stack.length > 0) {', py: 'if stack:' }, i);
      }
    });
    const text = stack.map((s) => s.value).join('');
    show(text ? `The screen reads "${text}"` : 'The screen is empty', 'Read the stack from bottom to top to get the letters in typing order.', { ts: "return stack.join('');", py: 'return "".join(stack)' }, chars.length, text);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/stack/overview',
  title: 'Stack: Backspace Keys',
  entryFnName: 'typeText',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def type_text(keys: str) -> str:
    """Final text after typing keys, where "<" is backspace."""
    stack = []

    for key in keys:
        if key != "<":
            stack.append(key)
        else:
            if stack:
                stack.pop()

    return "".join(stack)
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function typeText(keys: string): string {
  const stack: string[] = [];

  for (const key of keys) {
    if (key !== '<') {
      stack.push(key);
    } else {
      if (stack.length > 0) {
        stack.pop();
      }
    }
  }

  return stack.join('');
}
`,
      },
    ],
  },
  testCases: [
    { id: "typo", name: "Fix a typo", inputDisplay: "\"cat<<ode\"", args: ["cat<<ode"], expected: "code" },
    { id: "first", name: "Backspace first", inputDisplay: "\"<<hi<\"", args: ["<<hi<"], expected: "h" },
    { id: "all", name: "Erase everything", inputDisplay: "\"ab<<<\"", args: ["ab<<<"], expected: "" },
    { id: "none", name: "No backspace", inputDisplay: "\"queue\"", args: ["queue"], expected: "queue" },
    { id: "empty", name: "No keys", inputDisplay: "\"\"", args: [""], expected: "" },
    { id: "alt", name: "Alternating", inputDisplay: "\"a<b<c\"", args: ["a<b<c"], expected: "c" },
  ],
  complexity: { bruteForce: 'O(n²) time, O(n) space (delete from the middle repeatedly)', optimal: 'O(n) time, O(n) space' },
  trace,
};

export default spec;
