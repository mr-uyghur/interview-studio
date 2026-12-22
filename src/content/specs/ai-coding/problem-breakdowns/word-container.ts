import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  words: string[];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Pronouns and friends', input: { words: ['he', 'she', 'hers', 'sea'] } },
    { label: 'Duplicates', input: { words: ['on', 'on', 'onion'] } },
  ],
  validate: ({ words }) =>
    !Array.isArray(words) || words.length < 1 || words.length > 5 || words.some((w) => typeof w !== 'string' || !/^[a-z]{1,6}$/.test(w))
      ? 'Use 1 to 5 lowercase words of up to 6 letters.'
      : null,
  frames: ({ words }) => {
    const frames: Frame[] = [];
    const nodes: { id: string; value: string; edge?: string; children: string[] }[] = [{ id: '', value: '·', children: [] }];
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const ends = new Set<string>();
    const result: string[] = [];

    const show = (word: string, title: string, note: string, code: Frame['code'], path: string[] = [], tone: Tone = 'active', from?: number, to?: number, extra: Partial<Frame> = {}) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          { kind: 'array', label: 'Word', values: [...word], windows: from !== undefined && to !== undefined ? [{ from, to }] : [] },
          { kind: 'tree', label: 'Trie of all words (✓ ends a word)', root: '', nodes: nodes.map((n) => ({ ...n, children: [...n.children], badge: ends.has(n.id) ? '✓' : undefined, tone: path.includes(n.id) ? tone : 'idle' })) },
          { kind: 'array', label: 'Containers', values: [...result], hideIndex: true },
        ],
        ...extra,
      });
    };

    for (const word of words) {
      let id = '';
      for (const ch of word) {
        const next = id + ch;
        if (!byId.has(next)) {
          const made = { id: next, value: ch, children: [] as string[] };
          nodes.push(made);
          byId.set(next, made);
          byId.get(id)!.children.push(next);
        }
        id = next;
      }
      ends.add(id);
      show(word, `Insert "${word}"`, 'Words that start the same way share a path. The last node is marked as a word.', { ts: 'const root = buildTrie(words);', py: 'root = build_trie(words)' }, [id], 'done');
    }

    for (const word of words) {
      let found = false;
      for (let start = 0; start < word.length && !found; start++) {
        let id = '';
        const path = [''];
        let end = start;
        for (; end < word.length; end++) {
          const next = id + word[end];
          if (!byId.has(next)) break;
          id = next;
          path.push(id);
          if (ends.has(id) && end - start + 1 < word.length) {
            found = true;
            break;
          }
        }
        if (found) {
          result.push(word);
          show(word, `"${id}" sits inside "${word}"`, 'The walk reached a marked node, and the piece is shorter than the word. One hit is enough, so stop.', { ts: 'if (node.isWord && end - start + 1 < word.length) return true;', py: 'return True' }, path, 'done', start, end);
        } else {
          const whole = ends.has(id) && end - start === word.length && start === 0;
          show(
            word,
            whole ? `Only "${word}" itself` : `Start ${start} of "${word}": dead end`,
            whole ? 'A word always finds itself. The same length is not a proper substring, so it does not count.' : path.length > 1 ? 'The path ran out before reaching a shorter word. Move the start one letter right.' : 'No word begins with this letter. Move the start one letter right.',
            whole ? { ts: 'if (node.isWord && end - start + 1 < word.length) return true;', py: 'if "$" in node and end - start + 1 < len(word):' } : { ts: 'if (!node) break;', py: 'break' },
            path,
            'bad',
            start,
            Math.max(start, Math.min(end, word.length - 1))
          );
        }
      }
    }
    show(words[words.length - 1], result.length ? `Containers: ${result.join(', ')}` : 'No containers', 'Words are reported in input order.', { ts: 'return result;', py: 'return result' }, [], 'idle', undefined, undefined, { result: [...result] });
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'ai-coding/problem-breakdowns/word-container',
  title: 'Word Container',
  entryFnName: 'findContainers',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'trie.py',
        content: `def build_trie(words):
    """Nested dicts. The key "$" marks the end of a word."""
    root = {}
    for word in words:
        node = root
        for ch in word:
            node = node.setdefault(ch, {})
        node["$"] = True
    return root
`,
      },
      {
        path: 'solution.py',
        content: `from trie import build_trie


def find_containers(words: list[str]) -> list[str]:
    """Words that contain a shorter word from the list, in input order."""
    root = build_trie(words)
    result = []
    for word in words:
        if contains_shorter(root, word):
            result.append(word)
    return result


def contains_shorter(root, word):
    for start in range(len(word)):
        node = root
        for end in range(start, len(word)):
            node = node.get(word[end])
            if node is None:
                break
            if "$" in node and end - start + 1 < len(word):
                return True
    return False
`,
      },
    ],
    typescript: [
      {
        path: 'trie.ts',
        content: `export interface TrieNode {
  next: Map<string, TrieNode>;
  isWord: boolean;
}

const emptyNode = (): TrieNode => ({ next: new Map(), isWord: false });

export function buildTrie(words: string[]): TrieNode {
  const root = emptyNode();
  for (const word of words) {
    let node = root;
    for (const ch of word) {
      if (!node.next.has(ch)) node.next.set(ch, emptyNode());
      node = node.next.get(ch)!;
    }
    node.isWord = true;
  }
  return root;
}
`,
      },
      {
        path: 'solution.ts',
        content: `import { buildTrie, type TrieNode } from './trie';

export function findContainers(words: string[]): string[] {
  const root = buildTrie(words);
  const result = words.filter((word) => containsShorter(root, word));
  return result;
}

function containsShorter(root: TrieNode, word: string): boolean {
  for (let start = 0; start < word.length; start++) {
    let node: TrieNode | undefined = root;
    for (let end = start; end < word.length; end++) {
      node = node.next.get(word[end]);
      if (!node) break;
      if (node.isWord && end - start + 1 < word.length) return true;
    }
  }
  return false;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'prefix', name: 'Prefix and suffix', inputDisplay: '["sun","sunset","set","moon"]', args: [['sun', 'sunset', 'set', 'moon']], expected: ['sunset'] },
    { id: 'middle', name: 'Hidden in the middle', inputDisplay: '["at","bath","cat","dog"]', args: [['at', 'bath', 'cat', 'dog']], expected: ['bath', 'cat'] },
    { id: 'order', name: 'Input order kept', inputDisplay: '["hers","she","he"]', args: [['hers', 'she', 'he']], expected: ['hers', 'she'] },
    { id: 'dupes', name: 'Duplicates are not proper', inputDisplay: '["on","on","onion"]', args: [['on', 'on', 'onion']], expected: ['onion'] },
    { id: 'repeat', name: 'Repeated container', inputDisplay: '["a","aa","aa"]', args: [['a', 'aa', 'aa']], expected: ['aa', 'aa'] },
    { id: 'none', name: 'Nothing nested', inputDisplay: '["red","green","blue"]', args: [['red', 'green', 'blue']], expected: [] },
    { id: 'empty', name: 'Empty list', inputDisplay: '[]', args: [[]], expected: [] },
  ],
  complexity: { bruteForce: 'O(n² · L²) time for n words of length L', optimal: 'O(n · L²) time, O(total letters) space' },
  trace,
};

export default spec;
