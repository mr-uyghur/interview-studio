import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  code: string;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: "Nested groups", input: {"code": "2[x3[y]z]w"} },
    { label: "Two-digit count", input: {"code": "12[a]b"} },
    { label: "Side by side", input: {"code": "2[ha]3[o]"} },
  ],
  validate: ({ code }) => {
    if (typeof code !== 'string' || code.length < 1 || code.length > 16) return 'Use 1 to 16 characters.';
    if (!/^(?:[a-z]|[1-9][0-9]?\[|\])+$/.test(code)) return 'Use lowercase letters and groups like 3[ab].';
    let depth = 0;
    let length = 0;
    const open: { before: number; times: number }[] = [];
    for (const part of code.match(/[a-z]|[0-9]+\[|\]/g)!) {
      if (part === ']') {
        if (--depth < 0) return 'A ] has no matching [.';
        const g = open.pop()!;
        length = g.before + length * g.times;
      } else if (part.endsWith('[')) {
        depth++;
        open.push({ before: length, times: parseInt(part, 10) });
        length = 0;
      } else length++;
      if (length > 60) return 'Keep the decoded text under 60 letters.';
    }
    return depth ? 'A [ is never closed.' : null;
  },
  frames: ({ code }) => {
    const frames: Frame[] = [];
    const chars = [...code];
    const stack: { prefix: string; times: number; id: string }[] = [];
    let current = '';
    let count = 0;

    const show = (title: string, note: string, line: Frame['code'], at: number, result?: string) => {
      frames.push({
        title,
        note,
        code: line,
        panels: [
          { kind: 'array', label: 'code', values: chars, tones: toneMap(range(0, at - 1), 'mute', at >= 0 && at < chars.length ? [at] : [], 'active') },
          { kind: 'stack', label: 'paused outer groups', items: stack.map((s, i) => ({ value: `"${s.prefix}" then ×${s.times}`, id: s.id, tone: i === stack.length - 1 ? 'compare' : 'idle' })) },
          { kind: 'text', label: 'group being built', value: current || '(empty)', tone: result === undefined ? 'active' : 'done' },
        ],
        vars: { count },
        ...(result === undefined ? {} : { result }),
      });
    };

    show('Start with an empty group', 'We build one group at a time. Unfinished outer groups wait on the stack.', { ts: "let current = '';", py: 'current, count = "", 0' }, -1);
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      if (/[0-9]/.test(ch)) {
        count = count * 10 + Number(ch);
        show(`Digit ${ch}: count is ${count}`, 'A count can have several digits, so shift the old value left and add the new one.', { ts: 'count = count * 10 + Number(ch);', py: 'count = count * 10 + int(ch)' }, i);
      } else if (ch === '[') {
        stack.push({ prefix: current, times: count, id: `g${i}` });
        current = '';
        count = 0;
        show('[ pauses the outer group', 'Save what was built and how often to repeat the new group. Then start the inner group fresh.', { ts: 'stack.push([current, count]);', py: 'stack.append((current, count))' }, i);
      } else if (ch === ']') {
        const g = stack.pop()!;
        const inner = current;
        current = g.prefix + inner.repeat(g.times);
        show(`] repeats "${inner}" ${g.times} times`, 'The innermost group is complete. Repeat it and glue it onto the text that was waiting.', { ts: 'current = prefix + current.repeat(times);', py: 'current = prefix + current * times' }, i);
      } else {
        current += ch;
        show(`Letter ${ch}`, 'Letters simply join the group being built.', { ts: 'current += ch;', py: 'current += ch' }, i);
      }
    }
    show('Done', 'The stack is empty, so the current group is the whole answer.', { ts: 'return current;', py: 'return current' }, chars.length, current);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/stack/decode-string',
  title: 'Decode String',
  entryFnName: 'decodeString',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def decode_string(code: str) -> str:
    """Expand k[text] groups, which may be nested."""
    stack = []
    current, count = "", 0

    for ch in code:
        if ch.isdigit():
            count = count * 10 + int(ch)
        elif ch == "[":
            stack.append((current, count))
            current, count = "", 0
        elif ch == "]":
            prefix, times = stack.pop()
            current = prefix + current * times
        else:
            current += ch

    return current
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function decodeString(code: string): string {
  const stack: [string, number][] = [];
  let current = '';
  let count = 0;

  for (const ch of code) {
    if (ch >= '0' && ch <= '9') {
      count = count * 10 + Number(ch);
    } else if (ch === '[') {
      stack.push([current, count]);
      current = '';
      count = 0;
    } else if (ch === ']') {
      const [prefix, times] = stack.pop()!;
      current = prefix + current.repeat(times);
    } else {
      current += ch;
    }
  }

  return current;
}
`,
      },
    ],
  },
  testCases: [
    { id: "nest", name: "Nested groups", inputDisplay: "\"2[x3[y]z]w\"", args: ["2[x3[y]z]w"], expected: "xyyyzxyyyzw" },
    { id: "multi", name: "Two-digit count", inputDisplay: "\"12[a]b\"", args: ["12[a]b"], expected: "aaaaaaaaaaaab" },
    { id: "side", name: "Side by side", inputDisplay: "\"2[ha]3[o]\"", args: ["2[ha]3[o]"], expected: "hahaooo" },
    { id: "plain", name: "No groups", inputDisplay: "\"abc\"", args: ["abc"], expected: "abc" },
    { id: "deep", name: "Triple nesting", inputDisplay: "\"2[2[2[z]]]\"", args: ["2[2[2[z]]]"], expected: "zzzzzzzz" },
    { id: "one", name: "Count of one", inputDisplay: "\"1[q]\"", args: ["1[q]"], expected: "q" },
  ],
  complexity: { bruteForce: 'O(n·m) time (rescan and expand one group per pass)', optimal: 'O(n + d·m) time, O(n + m) space (m output length, d depth)' },
  trace,
};

export default spec;
