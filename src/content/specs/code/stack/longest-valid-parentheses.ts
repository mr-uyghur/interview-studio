import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  text: string;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: "Two good runs", input: {"text": "()(()))(()"} },
    { label: "Junk in front", input: {"text": "))()()(()"} },
    { label: "Nothing matches", input: {"text": ")(("} },
  ],
  validate: ({ text }) =>
    typeof text !== 'string' || text.length < 1 || text.length > 14 || !/^[()]*$/.test(text) ? 'Use 1 to 14 of ( and ).' : null,
  frames: ({ text }) => {
    const frames: Frame[] = [];
    const chars = [...text];
    const stack: number[] = [-1];
    let best = 0;
    let bestFrom = 0;

    const show = (title: string, note: string, code: Frame['code'], at: number, run: number | null, result?: number) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            label: 'text',
            values: chars,
            tones: result === undefined ? toneMap(stack.filter((s) => s >= 0), 'alt', at >= 0 ? [at] : [], 'active') : toneMap(range(bestFrom, bestFrom + best - 1), 'done'),
            windows: run === null ? [] : [{ from: at - run + 1, to: at, label: `${run} long`, tone: 'done' }],
          },
          { kind: 'stack', label: 'indexes (bottom one is the last wall)', items: stack.map((s, i) => ({ value: s, id: `s${s}`, tone: i === 0 ? 'mute' : 'alt' })) },
        ],
        vars: { best },
        ...(result === undefined ? {} : { result }),
      });
    };

    show('Put a wall at -1', 'The bottom of the stack marks where the current run cannot extend past. Before the text starts, that is -1.', { ts: 'const stack = [-1];', py: 'stack = [-1]' }, -1, null);
    for (let i = 0; i < chars.length; i++) {
      if (chars[i] === '(') {
        stack.push(i);
        show(`( at ${i}: push its index`, 'It is unmatched for now. While it sits here, no valid run can cross it.', { ts: 'stack.push(i);', py: 'stack.append(i)' }, i, null);
        continue;
      }
      stack.pop();
      if (stack.length === 0) {
        stack.push(i);
        show(`) at ${i} has no partner: new wall`, 'The pop removed the old wall, so nothing was open. No valid run can contain this index.', { ts: 'stack.push(i); // new wall', py: 'stack.append(i)  # new wall' }, i, null);
      } else {
        const run = i - stack[stack.length - 1];
        const record = run > best;
        if (record) {
          best = run;
          bestFrom = i - run + 1;
        }
        show(`Matched: run of ${run}${record ? ', a new best' : ''}`, `The top is now ${stack[stack.length - 1]}, the closest index still unmatched. Everything after it, up to ${i}, is valid.`, { ts: 'best = Math.max(best, i - stack[stack.length - 1]);', py: 'best = max(best, i - stack[-1])' }, i, run);
      }
    }
    show(`Longest valid run: ${best}`, best ? 'Neighbouring pairs were joined automatically, because the length is measured back to the last unmatched index.' : 'No pair ever matched.', { ts: 'return best;', py: 'return best' }, -1, null, best);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/stack/longest-valid-parentheses',
  title: 'Longest Valid Parentheses',
  entryFnName: 'longestValidParentheses',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def longest_valid_parentheses(text: str) -> int:
    """Length of the longest well-formed stretch of brackets."""
    stack = [-1]
    best = 0

    for i, ch in enumerate(text):
        if ch == "(":
            stack.append(i)
        else:
            stack.pop()
            if not stack:
                stack.append(i)  # new wall
            else:
                best = max(best, i - stack[-1])

    return best
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function longestValidParentheses(text: string): number {
  const stack = [-1];
  let best = 0;

  for (let i = 0; i < text.length; i++) {
    if (text[i] === '(') {
      stack.push(i);
    } else {
      stack.pop();
      if (stack.length === 0) {
        stack.push(i); // new wall
      } else {
        best = Math.max(best, i - stack[stack.length - 1]);
      }
    }
  }

  return best;
}
`,
      },
    ],
  },
  testCases: [
    { id: "two", name: "Two good runs", inputDisplay: "\"()(()))(()\"", args: ["()(()))(()"], expected: 6 },
    { id: "junk", name: "Junk in front", inputDisplay: "\"))()()(()\"", args: ["))()()(()"], expected: 4 },
    { id: "none", name: "Nothing matches", inputDisplay: "\")((\"", args: [")(("], expected: 0 },
    { id: "empty", name: "Empty", inputDisplay: "\"\"", args: [""], expected: 0 },
    { id: "join", name: "Neighbours join", inputDisplay: "\"()()\"", args: ["()()"], expected: 4 },
    { id: "open", name: "Extra opener first", inputDisplay: "\"(()\"", args: ["(()"], expected: 2 },
    { id: "nest", name: "Fully nested", inputDisplay: "\"((()))\"", args: ["((()))"], expected: 6 },
  ],
  complexity: { bruteForce: 'O(n³) time, O(1) space (check every substring)', optimal: 'O(n) time, O(n) space' },
  trace,
};

export default spec;
