import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone, TreePanel } from '@/visuals/algo/types';

interface Input {
  words: string[];
  prefixes: string[];
}

const word = (w: unknown) => typeof w === 'string' && /^[a-z]{1,6}$/.test(w);

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Shared starts', input: { words: ['car', 'cart', 'cat', 'do'], prefixes: ['ca', 'car', 'cow'] } },
    { label: 'Repeated word', input: { words: ['go', 'go', 'gum'], prefixes: ['g', 'go'] } },
  ],
  validate: ({ words, prefixes }) =>
    !Array.isArray(words) || !Array.isArray(prefixes) || words.length < 1 || words.length > 6 || prefixes.length < 1 || prefixes.length > 4
      ? 'Use 1 to 6 words and 1 to 4 prefixes.'
      : ![...words, ...prefixes].every(word)
        ? 'Use lowercase words of 1 to 6 letters.'
        : words.join('').length > 20
          ? 'Keep the words to 20 letters in total.'
          : null,
  frames: ({ words, prefixes }) => {
    const frames: Frame[] = [];
    const count: Record<string, number> = { '': 0 };
    const kids: Record<string, string[]> = { '': [] };
    const answers: number[] = [];

    const show = (title: string, note: string, code: Frame['code'], path: string[] = [], tone: Tone = 'active', done = false) => {
      const tree: TreePanel = {
        kind: 'tree',
        label: 'Trie, badge = words passing through',
        root: 'n:',
        nodes: Object.keys(count).map((p) => ({
          id: `n:${p}`,
          value: p ? p[p.length - 1] : '•',
          children: kids[p].map((c) => `n:${c}`),
          badge: String(count[p]),
          tone: path.includes(p) ? tone : undefined,
        })),
      };
      frames.push({
        title,
        note,
        code,
        panels: [tree, { kind: 'array', label: 'answers', values: [...answers], hideIndex: true }],
        ...(done ? { result: [...answers] } : {}),
      });
    };

    show('Start with an empty root', 'The root stands for the empty prefix. Every word passes through it.', { ts: 'const root: TrieNode = { children: new Map(), count: 0 };', py: 'root = TrieNode()' });
    for (const w of words) {
      count['']++;
      const path = [''];
      let made = 0;
      for (let i = 1; i <= w.length; i++) {
        const p = w.slice(0, i);
        if (!(p in count)) {
          count[p] = 0;
          kids[p] = [];
          kids[w.slice(0, i - 1)].push(p);
          made++;
        }
        count[p]++;
        path.push(p);
      }
      show(
        `Insert "${w}": ${made} new node${made === 1 ? '' : 's'}`,
        made === w.length ? 'Nothing to share yet. Every node on the way gets +1.' : `${w.length - made} letter${w.length - made === 1 ? ' is' : 's are'} already there and get reused. Every node on the way gets +1.`,
        { ts: 'node.count++;@@2', py: 'node.count += 1@@2' },
        path
      );
    }
    for (const q of prefixes) {
      const path = [''];
      let found = true;
      for (let i = 1; i <= q.length; i++) {
        const p = q.slice(0, i);
        if (!(p in count)) {
          found = false;
          answers.push(0);
          show(`"${q}": no child "${q[i - 1]}"`, 'The path breaks, so no stored word starts with this. The answer is 0.', { ts: 'return node ? node.count : 0;', py: 'answers.append(node.count if node else 0)' }, path, 'bad');
          break;
        }
        path.push(p);
        show(`"${q}": step to "${q[i - 1]}"`, 'One letter, one child lookup. The other words are never looked at.', { ts: 'node = node?.children.get(char);', py: 'node = node.children.get(char)' }, path, 'compare');
      }
      if (found) {
        answers.push(count[q]);
        show(`"${q}" has ${count[q]} word${count[q] === 1 ? '' : 's'}`, 'The count was kept up to date during inserts, so nothing below needs visiting.', { ts: 'return node ? node.count : 0;', py: 'answers.append(node.count if node else 0)' }, path, 'done');
      }
    }
    show('All prefixes answered', 'Each query cost only the length of its prefix.', undefined, [], 'done', true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/trie/overview',
  title: 'Count Words by Prefix',
  entryFnName: 'prefixCounts',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `class TrieNode:
    def __init__(self):
        self.children = {}
        self.count = 0


def prefix_counts(words: list[str], prefixes: list[str]) -> list[int]:
    """For each prefix, how many words start with it."""
    root = TrieNode()
    for word in words:
        node = root
        node.count += 1
        for char in word:
            if char not in node.children:
                node.children[char] = TrieNode()
            node = node.children[char]
            node.count += 1

    answers = []
    for prefix in prefixes:
        node = root
        for char in prefix:
            node = node.children.get(char)
            if node is None:
                break
        answers.append(node.count if node else 0)
    return answers
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `type TrieNode = { children: Map<string, TrieNode>, count: number };

export function prefixCounts(words: string[], prefixes: string[]): number[] {
  const root: TrieNode = { children: new Map(), count: 0 };

  for (const word of words) {
    let node = root;
    node.count++;
    for (const char of word) {
      if (!node.children.has(char)) {
        node.children.set(char, { children: new Map(), count: 0 });
      }
      node = node.children.get(char)!;
      node.count++;
    }
  }

  return prefixes.map((prefix) => {
    let node: TrieNode | undefined = root;
    for (const char of prefix) {
      node = node?.children.get(char);
    }
    return node ? node.count : 0;
  });
}
`,
      },
    ],
  },
  testCases: [
    { id: 'shared', name: 'Shared starts', inputDisplay: '["car","cart","cat","do"], ["ca","car","cow"]', args: [['car', 'cart', 'cat', 'do'], ['ca', 'car', 'cow']], expected: [3, 2, 0] },
    { id: 'dupes', name: 'Repeated word', inputDisplay: '["go","go","gum"], ["g","go"]', args: [['go', 'go', 'gum'], ['g', 'go']], expected: [3, 2] },
    { id: 'empty', name: 'No words', inputDisplay: '[], ["a"]', args: [[], ['a']], expected: [0] },
    { id: 'all', name: 'Empty prefix matches all', inputDisplay: '["x","yz"], [""]', args: [['x', 'yz'], ['']], expected: [2] },
    { id: 'long', name: 'Prefix longer than the word', inputDisplay: '["at"], ["ate","at"]', args: [['at'], ['ate', 'at']], expected: [0, 1] },
  ],
  complexity: { bruteForce: 'O(q · n · L) time, O(1) extra space', optimal: 'O(total characters) time and space' },
  trace,
};

export default spec;
