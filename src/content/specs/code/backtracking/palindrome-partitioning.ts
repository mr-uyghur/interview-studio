import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone, TreePanel } from '@/visuals/algo/types';

interface Input {
  s: string;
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
    { label: '"aaba"', input: { s: 'aaba' } },
    { label: '"noon"', input: { s: 'noon' } },
    { label: '"abc", single letters only', input: { s: 'abc' } },
  ],
  validate: ({ s }) => (typeof s !== 'string' || !/^[a-z]{1,4}$/.test(s) ? 'Use 1 to 4 lowercase letters.' : null),
  frames: ({ s }) => {
    const frames: Frame[] = [];
    const tree = makeTree(s);
    const parts: string[] = [];
    const results: string[][] = [];

    const show = (title: string, note: string, start: number, end: number | null, tone: Tone, code?: Frame['code'], result?: unknown) =>
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            label: 's (green = already cut into pieces)',
            values: [...s],
            tones: Object.fromEntries([...s].map((_, i) => [i, i < start ? 'done' : end !== null && i < end ? tone : 'idle'] as const)),
            windows: end === null ? [] : [{ from: start, to: end - 1, label: 'next piece?', tone }],
          },
          tree.panel('Edge = piece cut off, node = text left'),
          { kind: 'stack', label: 'Pieces so far', items: parts.map((value) => ({ value, tone: 'active' as const })) },
          { kind: 'queue', label: 'Partitions found', items: results.map((r) => ({ value: r.join('|'), tone: 'done' as const })) },
        ],
        vars: { start, found: results.length },
        ...(result === undefined ? {} : { result }),
      });

    show('Where does the first piece end?', 'Try every length for the first piece. Each legal one leaves a smaller copy of the same problem.', 0, null, 'idle', { ts: 'backtrack(0);', py: 'backtrack(0)' });
    const walk = (node: string, start: number): void => {
      if (start === s.length) {
        results.push([...parts]);
        tree.at(node).tone = 'done';
        show(`Save ${parts.join(' | ')}`, 'The whole string is used up and every piece passed the test.', start, null, 'done', { ts: 'result.push([...parts]);', py: 'result.append(parts[:])' });
        return;
      }
      for (let end = start + 1; end <= s.length; end++) {
        const piece = s.slice(start, end);
        if (piece !== [...piece].reverse().join('')) {
          const cut = tree.add(node, '✗', piece, 'bad');
          tree.at(cut).badge = 'not pal';
          show(`Prune "${piece}": not a palindrome`, 'No later cut can repair a piece that is already bad. A longer piece may still pass, so the loop goes on.', start, end, 'bad', { ts: 'if (!isPalindrome(piece)) continue;', py: 'if piece != piece[::-1]:' });
          continue;
        }
        const child = tree.add(node, s.slice(end) || 'end', piece);
        parts.push(piece);
        show(`Cut off "${piece}"`, end < s.length ? `It reads the same both ways. Now partition "${s.slice(end)}".` : 'It reads the same both ways and nothing is left.', start, end, 'active', { ts: 'parts.push(piece);', py: 'parts.append(piece)' });
        walk(child, end);
        parts.pop();
        if (tree.at(child).tone !== 'done') tree.at(child).tone = 'mute';
      }
    };
    walk('n0', 0);
    tree.at('n0').tone = 'mute';
    show(`${results.length} partition(s)`, 'Single letters always pass, so there is at least one answer for any string.', s.length, null, 'done', { ts: 'return result;', py: 'return result' }, results);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/backtracking/palindrome-partitioning',
  title: 'Palindrome Partitioning',
  entryFnName: 'partitionPalindromes',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def partition_palindromes(s: str) -> list[list[str]]:
    """Every way to cut s so that each piece is a palindrome."""
    result: list[list[str]] = []
    parts: list[str] = []

    def backtrack(start: int) -> None:
        if start == len(s):
            result.append(parts[:])
            return
        for end in range(start + 1, len(s) + 1):
            piece = s[start:end]
            if piece != piece[::-1]:
                continue
            parts.append(piece)
            backtrack(end)
            parts.pop()

    backtrack(0)
    return result
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function partitionPalindromes(s: string): string[][] {
  const result: string[][] = [];
  const parts: string[] = [];

  const isPalindrome = (text: string): boolean => {
    for (let i = 0, j = text.length - 1; i < j; i++, j--) {
      if (text[i] !== text[j]) return false;
    }
    return true;
  };

  const backtrack = (start: number): void => {
    if (start === s.length) {
      result.push([...parts]);
      return;
    }
    for (let end = start + 1; end <= s.length; end++) {
      const piece = s.slice(start, end);
      if (!isPalindrome(piece)) continue;
      parts.push(piece);
      backtrack(end);
      parts.pop();
    }
  };

  backtrack(0);
  return result;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'aaba', name: 'Mixed', inputDisplay: 's=aaba', args: ['aaba'], expected: [['a','a','b','a'],['a','aba'],['aa','b','a']], unorderedArray: 'outer' },
    { id: 'one', name: 'One letter', inputDisplay: 's=z', args: ['z'], expected: [['z']], unorderedArray: 'outer' },
    { id: 'noon', name: 'Whole string is a palindrome', inputDisplay: 's=noon', args: ['noon'], expected: [['n','o','o','n'],['n','oo','n'],['noon']], unorderedArray: 'outer' },
    { id: 'abc', name: 'No long palindrome', inputDisplay: 's=abc', args: ['abc'], expected: [['a','b','c']], unorderedArray: 'outer' },
    { id: 'same', name: 'All the same letter', inputDisplay: 's=aaa', args: ['aaa'], expected: [['a','a','a'],['a','aa'],['aa','a'],['aaa']], unorderedArray: 'outer' },
    { id: 'odd', name: 'Odd centre', inputDisplay: 's=racecar', args: ['racecar'], expected: [['r','a','c','e','c','a','r'],['r','a','cec','a','r'],['r','aceca','r'],['racecar']], unorderedArray: 'outer' },
  ],
  complexity: { bruteForce: 'O(n · 2^n): make every set of cuts, then check the pieces', optimal: 'O(n · 2^n) worst case, O(n) stack besides the output' },
  trace,
};

export default spec;
