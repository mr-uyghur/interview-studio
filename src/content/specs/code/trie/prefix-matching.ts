import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone, TreePanel } from '@/visuals/algo/types';

interface Input {
  words: string[];
  prefix: string;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Branching matches', input: { words: ['map', 'maple', 'march', 'mat', 'sun'], prefix: 'ma' } },
    { label: 'No match', input: { words: ['map', 'mat'], prefix: 'mop' } },
    { label: 'Prefix is a word', input: { words: ['in', 'inn', 'ink'], prefix: 'in' } },
  ],
  validate: ({ words, prefix }) =>
    !Array.isArray(words) || words.length < 1 || words.length > 6 || !words.every((w) => /^[a-z]{1,6}$/.test(w))
      ? 'Use 1 to 6 lowercase words of up to 6 letters.'
      : words.join('').length > 22
        ? 'Keep the words to 22 letters in total.'
        : typeof prefix !== 'string' || !/^[a-z]{0,6}$/.test(prefix)
          ? 'The prefix is up to 6 lowercase letters.'
          : null,
  frames: ({ words, prefix }) => {
    const frames: Frame[] = [];
    const kids: Record<string, string[]> = { '': [] };
    const ends = new Set(words);
    for (const w of words) {
      for (let i = 1; i <= w.length; i++) {
        const p = w.slice(0, i);
        if (!(p in kids)) {
          kids[p] = [];
          kids[w.slice(0, i - 1)].push(p);
        }
      }
    }
    const found: string[] = [];
    const tones: Record<string, Tone> = {};
    const letters: string[] = [];

    const show = (title: string, note: string, code: Frame['code'], done = false) => {
      const tree: TreePanel = {
        kind: 'tree',
        label: 'Trie, ✓ marks the end of a word',
        root: 'n:',
        nodes: Object.keys(kids).map((p) => ({
          id: `n:${p}`,
          value: p ? p[p.length - 1] : '•',
          children: kids[p].map((c) => `n:${c}`),
          badge: ends.has(p) ? '✓' : undefined,
          tone: tones[p],
        })),
      };
      frames.push({
        title,
        note,
        code,
        panels: [
          tree,
          { kind: 'stack', label: 'letters (current path)', items: letters.map((value, i) => ({ value, id: `l${i}` })) },
          { kind: 'array', label: 'found', values: [...found], hideIndex: true },
        ],
        ...(done ? { result: [...found] } : {}),
      });
    };

    show('All words share one tree', `We want every word under the prefix "${prefix}".`, { ts: 'node.isWord = true;', py: 'node.is_word = True' });
    for (let i = 1; i <= prefix.length; i++) {
      const p = prefix.slice(0, i);
      if (!(p in kids)) {
        tones[prefix.slice(0, i - 1)] = 'bad';
        show(`No child "${prefix[i - 1]}": nothing matches`, 'No stored word starts this way, so return early with an empty list.', { ts: 'if (!next) return [];', py: 'return []' }, true);
        return frames;
      }
      tones[p] = 'compare';
      letters.push(prefix[i - 1]);
      show(`Walk down "${prefix[i - 1]}"`, 'This step only narrows down. Sibling branches are ruled out without being visited.', { ts: 'node = next;', py: 'node = node.children[char]' });
    }

    const visit = (p: string) => {
      tones[p] = 'active';
      if (ends.has(p)) {
        found.push(p);
        show(`✓ here: record "${p}"`, 'The path from the root spells a whole word. Keep going, longer words may hang below.', { ts: "if (current.isWord) found.push(letters.join(''));", py: 'found.append("".join(letters))' });
      } else {
        show(`At "${p}": not a word`, 'Nothing to record. Explore each child in turn.', { ts: 'for (const [char, child] of current.children) {', py: 'for char, child in current.children.items():' });
      }
      for (const c of kids[p]) {
        letters.push(c[c.length - 1]);
        visit(c);
        letters.pop();
      }
      tones[p] = 'done';
    };
    visit(prefix);
    show(`${found.length} match${found.length === 1 ? '' : 'es'}`, 'Only the subtree under the prefix was explored.', { ts: 'return found;', py: 'return found' }, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/trie/prefix-matching',
  title: 'Prefix Matching',
  entryFnName: 'prefixMatch',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `class TrieNode:
    def __init__(self):
        self.children = {}
        self.is_word = False


def prefix_match(words: list[str], prefix: str) -> list[str]:
    """Every stored word that starts with prefix, in any order."""
    root = TrieNode()
    for word in words:
        node = root
        for char in word:
            if char not in node.children:
                node.children[char] = TrieNode()
            node = node.children[char]
        node.is_word = True

    node = root
    for char in prefix:
        if char not in node.children:
            return []
        node = node.children[char]

    found = []
    letters = list(prefix)

    def collect(current):
        if current.is_word:
            found.append("".join(letters))
        for char, child in current.children.items():
            letters.append(char)
            collect(child)
            letters.pop()

    collect(node)
    return found
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `type TrieNode = { children: Map<string, TrieNode>, isWord: boolean };

export function prefixMatch(words: string[], prefix: string): string[] {
  const root: TrieNode = { children: new Map(), isWord: false };
  for (const word of words) {
    let node = root;
    for (const char of word) {
      if (!node.children.has(char)) {
        node.children.set(char, { children: new Map(), isWord: false });
      }
      node = node.children.get(char)!;
    }
    node.isWord = true;
  }

  let node = root;
  for (const char of prefix) {
    const next = node.children.get(char);
    if (!next) return [];
    node = next;
  }

  const found: string[] = [];
  const letters = [...prefix];

  function collect(current: TrieNode): void {
    if (current.isWord) found.push(letters.join(''));
    for (const [char, child] of current.children) {
      letters.push(char);
      collect(child);
      letters.pop();
    }
  }

  collect(node);
  return found;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'branch', name: 'Branching matches', inputDisplay: '["map","maple","march","mat","sun"], "ma"', args: [['map', 'maple', 'march', 'mat', 'sun'], 'ma'], expected: ['map', 'maple', 'march', 'mat'], unorderedArray: true },
    { id: 'none', name: 'No match', inputDisplay: '["map","mat"], "mop"', args: [['map', 'mat'], 'mop'], expected: [], unorderedArray: true },
    { id: 'self', name: 'Prefix is a word', inputDisplay: '["in","inn","ink"], "in"', args: [['in', 'inn', 'ink'], 'in'], expected: ['in', 'inn', 'ink'], unorderedArray: true },
    { id: 'all', name: 'Empty prefix', inputDisplay: '["b","a"], ""', args: [['b', 'a'], ''], expected: ['a', 'b'], unorderedArray: true },
    { id: 'dupes', name: 'Duplicate words listed once', inputDisplay: '["ox","ox"], "o"', args: [['ox', 'ox'], 'o'], expected: ['ox'], unorderedArray: true },
    { id: 'long', name: 'Prefix longer than any word', inputDisplay: '["at"], "atom"', args: [['at'], 'atom'], expected: [], unorderedArray: true },
  ],
  complexity: { bruteForce: 'O(n · L) time per query', optimal: 'O(total characters) to build once, then O(P + S + output) per query (P prefix length, S nodes under it)' },
  trace,
};

export default spec;
