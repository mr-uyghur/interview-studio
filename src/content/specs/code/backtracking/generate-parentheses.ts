import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone, TreePanel } from '@/visuals/algo/types';

interface Input {
  n: number;
}

/** The decision tree as far as the search has explored it. */
function makeTree(rootLabel: string) {
  const nodes: Array<{ id: string; value: string; edge?: string; badge?: string; tone: Tone; children: string[] }> = [
    { id: 'n0', value: rootLabel, tone: 'active', children: [] },
  ];
  const at = (id: string) => nodes[Number(id.slice(1))];
  return {
    at,
    add(parent: string, value: string, edge: string, tone: Tone = 'active') {
      const id = `n${nodes.length}`;
      nodes.push({ id, value, edge, tone, children: [] });
      at(parent).children.push(id);
      return id;
    },
    panel: (label: string): TreePanel => ({
      kind: 'tree',
      label,
      root: 'n0',
      nodes: nodes.map((n) => ({ ...n, children: [...n.children] })),
    }),
  };
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Two pairs', input: { n: 2 } },
    { label: 'Three pairs', input: { n: 3 } },
    { label: 'One pair', input: { n: 1 } },
  ],
  validate: ({ n }) => (!Number.isInteger(n) || n < 1 || n > 3 ? 'Use n from 1 to 3; larger trees are too wide to draw.' : null),
  frames: ({ n }) => {
    const frames: Frame[] = [];
    const tree = makeTree('""');
    const path: string[] = [];
    const results: string[] = [];

    const show = (title: string, note: string, opened: number, closed: number, code?: Frame['code'], result?: unknown) =>
      frames.push({
        title,
        note,
        code,
        panels: [
          tree.panel('Every prefix tried'),
          { kind: 'array', label: 'path', values: Array.from({ length: 2 * n }, (_, i) => path[i] ?? ''), tones: Object.fromEntries(path.map((_, i) => [i, 'active'] as const)), hideIndex: true },
          { kind: 'queue', label: 'Finished strings', items: results.map((value) => ({ value, tone: 'done' as const })) },
        ],
        vars: { opened, closed, n },
        ...(result === undefined ? {} : { result }),
      });

    show('Empty string', `We need ${n} "(" and ${n} ")", in an order that never closes too early.`, 0, 0, { ts: 'backtrack(0, 0);', py: 'backtrack(0, 0)' });
    const walk = (node: string, opened: number, closed: number): void => {
      if (path.length === 2 * n) {
        results.push(path.join(''));
        tree.at(node).tone = 'done';
        show(`Complete: ${path.join('')}`, 'The length is 2n and no rule was ever broken, so no final check is needed.', opened, closed, { ts: "result.push(path.join(''));", py: 'result.append("".join(path))' });
        return;
      }
      for (const ch of ['(', ')']) {
        const ok = ch === '(' ? opened < n : closed < opened;
        const text = path.join('') + ch;
        if (!ok) {
          const cut = tree.add(node, '✗', ch, 'bad');
          tree.at(cut).badge = ch === '(' ? 'none left' : 'unmatched';
          show(
            `Block "${ch}" after "${path.join('')}"`,
            ch === '(' ? `All ${n} opening brackets are used.` : `${closed} closed and ${opened} opened: this ")" would have nothing to close.`,
            opened,
            closed,
            ch === '(' ? { ts: 'if (opened < n) {', py: 'if opened < n:' } : { ts: 'if (closed < opened) {', py: 'if closed < opened:' }
          );
          continue;
        }
        const o = opened + (ch === '(' ? 1 : 0);
        const c = closed + (ch === ')' ? 1 : 0);
        const child = tree.add(node, text, ch);
        path.push(ch);
        show(`Add "${ch}"`, `Now ${o} opened and ${c} closed.`, o, c, ch === '(' ? { ts: "path.push('(');", py: 'path.append("(")' } : { ts: "path.push(')');", py: 'path.append(")")' });
        walk(child, o, c);
        path.pop();
        if (tree.at(child).tone !== 'done') tree.at(child).tone = 'mute';
      }
    };
    walk('n0', 0, 0);
    tree.at('n0').tone = 'mute';
    show(`${results.length} valid string(s)`, 'Every leaf that survived is correct by construction.', 0, 0, { ts: 'return result;', py: 'return result' }, results);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/backtracking/generate-parentheses',
  title: 'Generate Parentheses',
  entryFnName: 'generateParentheses',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def generate_parentheses(n: int) -> list[str]:
    """All well formed strings of n bracket pairs."""
    result: list[str] = []
    path: list[str] = []

    def backtrack(opened: int, closed: int) -> None:
        if len(path) == 2 * n:
            result.append("".join(path))
            return
        if opened < n:
            path.append("(")
            backtrack(opened + 1, closed)
            path.pop()
        if closed < opened:
            path.append(")")
            backtrack(opened, closed + 1)
            path.pop()

    backtrack(0, 0)
    return result
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function generateParentheses(n: number): string[] {
  const result: string[] = [];
  const path: string[] = [];

  const backtrack = (opened: number, closed: number): void => {
    if (path.length === 2 * n) {
      result.push(path.join(''));
      return;
    }
    if (opened < n) {
      path.push('(');
      backtrack(opened + 1, closed);
      path.pop();
    }
    if (closed < opened) {
      path.push(')');
      backtrack(opened, closed + 1);
      path.pop();
    }
  };

  backtrack(0, 0);
  return result;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'one', name: 'One pair', inputDisplay: 'n=1', args: [1], expected: ['()'], unorderedArray: true },
    { id: 'two', name: 'Two pairs', inputDisplay: 'n=2', args: [2], expected: ['(())','()()'], unorderedArray: true },
    { id: 'three', name: 'Three pairs', inputDisplay: 'n=3', args: [3], expected: ['((()))','(()())','(())()','()(())','()()()'], unorderedArray: true },
    { id: 'zero', name: 'Zero pairs', inputDisplay: 'n=0', args: [0], expected: [''], unorderedArray: true },
    { id: 'four', name: 'Four pairs', inputDisplay: 'n=4', args: [4], expected: ['(((())))','((()()))','((())())','((()))()','(()(()))','(()()())','(()())()','(())(())','(())()()','()((()))','()(()())','()(())()','()()(())','()()()()'], unorderedArray: true },
  ],
  complexity: { bruteForce: 'O(n · 4^n): build all 2^(2n) strings, then check each', optimal: 'O(4^n / √n) time, O(n) stack besides the output' },
  trace,
};

export default spec;
