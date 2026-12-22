import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone, TreePanel } from '@/visuals/algo/types';

type Op = [string, string];
interface Input {
  ops: Op[];
}

const NAMES = ['insert', 'search', 'startsWith', 'delete'];

const trace: AlgoTrace<Input> = {
  presets: [
    {
      label: 'Delete a shared word',
      input: { ops: [['insert', 'tea'], ['insert', 'team'], ['insert', 'ten'], ['search', 'te'], ['startsWith', 'te'], ['delete', 'tea'], ['search', 'team'], ['delete', 'team'], ['startsWith', 'tea']] },
    },
    { label: 'Missing words', input: { ops: [['search', 'a'], ['insert', 'an'], ['delete', 'ant'], ['delete', 'a'], ['search', 'an']] } },
  ],
  validate: ({ ops }) =>
    !Array.isArray(ops) || ops.length < 1 || ops.length > 10
      ? 'Use 1 to 10 operations.'
      : ops.some((o) => !Array.isArray(o) || !NAMES.includes(o[0]) || !/^[a-z]{1,6}$/.test(o[1]))
        ? 'Each operation is ["insert" | "search" | "startsWith" | "delete", word of 1 to 6 lowercase letters].'
        : null,
  args: ({ ops }) => [
    ['Trie', ...ops.map((o) => o[0])],
    [[], ...ops.map((o) => [o[1]])],
  ],
  frames: ({ ops }) => {
    const frames: Frame[] = [];
    const kids: Record<string, string[]> = { '': [] };
    const ends = new Set<string>();
    const results: (boolean | null)[] = [null];

    const show = (title: string, note: string, code: Frame['code'], path: string[] = [], tone: Tone = 'active', done = false) => {
      const tree: TreePanel = {
        kind: 'tree',
        label: 'Trie, ✓ marks the end of a word',
        root: 'n:',
        nodes: Object.keys(kids).map((p) => ({
          id: `n:${p}`,
          value: p ? p[p.length - 1] : '•',
          children: kids[p].map((c) => `n:${c}`),
          badge: ends.has(p) ? '✓' : undefined,
          tone: path.includes(p) ? tone : undefined,
        })),
      };
      frames.push({ title, note, code, panels: [tree], ...(done ? { result: [...results] } : {}) });
    };

    /** Prefixes of text that exist in the trie, root first. */
    const walk = (text: string) => {
      const path = [''];
      for (let i = 1; i <= text.length && text.slice(0, i) in kids; i++) path.push(text.slice(0, i));
      return path;
    };

    show('An empty trie', 'Only the root exists, and it ends no word.', undefined);
    for (const [op, text] of ops) {
      if (op === 'insert') {
        let made = 0;
        for (let i = 1; i <= text.length; i++) {
          const p = text.slice(0, i);
          if (!(p in kids)) {
            kids[p] = [];
            kids[text.slice(0, i - 1)].push(p);
            made++;
          }
        }
        ends.add(text);
        results.push(null);
        show(`insert "${text}": ${made} new node${made === 1 ? '' : 's'}`, 'Follow existing letters, create the missing ones, then mark the last node.', { ts: 'node.isWord = true;', py: 'node.is_word = True' }, walk(text), 'done');
        continue;
      }
      const path = walk(text);
      const reached = path.length === text.length + 1;
      if (op === 'search') {
        const ok = reached && ends.has(text);
        results.push(ok);
        show(
          `search "${text}": ${ok}`,
          ok ? 'The path exists and its last node is marked.' : reached ? 'The path exists, but no word ends here.' : 'The path breaks before the last letter.',
          { ts: 'return this.find(word)?.isWord ?? false;', py: 'return node is not None and node.is_word' },
          path,
          ok ? 'done' : 'bad'
        );
      } else if (op === 'startsWith') {
        results.push(reached);
        show(
          `startsWith "${text}": ${reached}`,
          reached ? 'Reaching the node is enough. Deletes prune dead branches, so some word lies at or below it.' : 'The path breaks, so no word starts this way.',
          { ts: 'return this.find(prefix) !== undefined;', py: 'return self._find(prefix) is not None' },
          path,
          reached ? 'done' : 'bad'
        );
      } else {
        results.push(null);
        if (!reached || !ends.has(text)) {
          show(`delete "${text}": not stored`, 'Nothing to unmark, so nothing changes.', { ts: reached ? 'if (!path[word.length].isWord) return;' : 'if (!next) return;', py: 'if len(path) <= len(word) or not path[-1].is_word:' }, path, 'bad');
          continue;
        }
        ends.delete(text);
        show(`delete "${text}": unmark the end`, 'The word is gone already. Now see which nodes no longer serve anyone.', { ts: 'path[word.length].isWord = false;', py: 'path[-1].is_word = False' }, path, 'compare');
        for (let i = text.length; i > 0; i--) {
          const p = text.slice(0, i);
          if (ends.has(p) || kids[p].length > 0) {
            show(`Stop at "${p}"`, ends.has(p) ? 'Another word ends here, so this node and all above it stay.' : 'Other words continue below, so this node and all above it stay.', { ts: 'if (path[i].isWord || path[i].children.size > 0) break;', py: 'if path[i].is_word or path[i].children:' }, walk(p), 'done');
            break;
          }
          delete kids[p];
          const parent = text.slice(0, i - 1);
          kids[parent] = kids[parent].filter((c) => c !== p);
          show(`Prune "${p}"`, 'No word ends here and nothing hangs below it.', { ts: 'path[i - 1].children.delete(word[i - 1]);', py: 'del path[i - 1].children[word[i - 1]]' }, walk(parent), 'bad');
        }
      }
    }
    show('Done', 'Every operation touched only the letters of its own word.', undefined, [], 'done', true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/trie/implement-trie',
  title: 'Implement a Trie',
  entryFnName: 'Trie',
  io: { className: 'Trie' },
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `class TrieNode:
    def __init__(self):
        self.children = {}
        self.is_word = False


class Trie:
    def __init__(self):
        self.root = TrieNode()

    def insert(self, word: str) -> None:
        node = self.root
        for char in word:
            if char not in node.children:
                node.children[char] = TrieNode()
            node = node.children[char]
        node.is_word = True

    def search(self, word: str) -> bool:
        node = self._find(word)
        return node is not None and node.is_word

    def starts_with(self, prefix: str) -> bool:
        return self._find(prefix) is not None

    def delete(self, word: str) -> None:
        path = [self.root]
        for char in word:
            if char not in path[-1].children:
                break
            path.append(path[-1].children[char])
        if len(path) <= len(word) or not path[-1].is_word:
            return
        path[-1].is_word = False

        for i in range(len(word), 0, -1):
            if path[i].is_word or path[i].children:
                break
            del path[i - 1].children[word[i - 1]]

    def _find(self, text):
        node = self.root
        for char in text:
            node = node.children.get(char)
            if node is None:
                return None
        return node
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `type TrieNode = { children: Map<string, TrieNode>, isWord: boolean };

export class Trie {
  private root: TrieNode = { children: new Map(), isWord: false };

  insert(word: string): void {
    let node = this.root;
    for (const char of word) {
      if (!node.children.has(char)) {
        node.children.set(char, { children: new Map(), isWord: false });
      }
      node = node.children.get(char)!;
    }
    node.isWord = true;
  }

  search(word: string): boolean {
    return this.find(word)?.isWord ?? false;
  }

  startsWith(prefix: string): boolean {
    return this.find(prefix) !== undefined;
  }

  delete(word: string): void {
    const path = [this.root];
    for (const char of word) {
      const next = path[path.length - 1].children.get(char);
      if (!next) return;
      path.push(next);
    }
    if (!path[word.length].isWord) return;
    path[word.length].isWord = false;

    for (let i = word.length; i > 0; i--) {
      if (path[i].isWord || path[i].children.size > 0) break;
      path[i - 1].children.delete(word[i - 1]);
    }
  }

  private find(text: string): TrieNode | undefined {
    let node: TrieNode | undefined = this.root;
    for (const char of text) {
      node = node?.children.get(char);
    }
    return node;
  }
}
`,
      },
    ],
  },
  testCases: [
    {
      id: 'basic', name: 'Word against prefix', inputDisplay: 'insert tea; search te, tea; startsWith te',
      args: [['Trie', 'insert', 'search', 'search', 'startsWith'], [[], ['tea'], ['te'], ['tea'], ['te']]],
      expected: [null, null, false, true, true],
    },
    {
      id: 'empty', name: 'Empty trie', inputDisplay: 'search a; startsWith a; delete a',
      args: [['Trie', 'search', 'startsWith', 'delete'], [[], ['a'], ['a'], ['a']]],
      expected: [null, false, false, null],
    },
    {
      id: 'longer', name: 'Delete the shorter word', inputDisplay: 'insert tea, team; delete tea; search team, tea',
      args: [['Trie', 'insert', 'insert', 'delete', 'search', 'search'], [[], ['tea'], ['team'], ['tea'], ['team'], ['tea']]],
      expected: [null, null, null, null, true, false],
    },
    {
      id: 'prune', name: 'Delete prunes dead nodes', inputDisplay: 'insert tea, team; delete team; startsWith team, tea',
      args: [['Trie', 'insert', 'insert', 'delete', 'startsWith', 'search'], [[], ['tea'], ['team'], ['team'], ['team'], ['tea']]],
      expected: [null, null, null, null, false, true],
    },
    {
      id: 'absent', name: 'Delete something not stored', inputDisplay: 'insert an; delete a, ant; search an',
      args: [['Trie', 'insert', 'delete', 'delete', 'search'], [[], ['an'], ['a'], ['ant'], ['an']]],
      expected: [null, null, null, null, true],
    },
    {
      id: 'twice', name: 'Insert twice, delete once', inputDisplay: 'insert go, go; delete go; search go; startsWith g',
      args: [['Trie', 'insert', 'insert', 'delete', 'search', 'startsWith'], [[], ['go'], ['go'], ['go'], ['go'], ['g']]],
      expected: [null, null, null, null, false, false],
    },
  ],
  complexity: { bruteForce: 'O(n · L) per query with a list of words', optimal: 'O(L) time per operation, O(total characters) space' },
  trace,
};

export default spec;
