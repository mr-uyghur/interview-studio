import type { CodingSpec } from '@/content/specs/types';
import { range } from '@/visuals/algo/build';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  query: string;
  words: Record<string, number>;
}

const MAX = 2;

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'A missing letter', input: { query: 'helo', words: { hello: 50, help: 80, hero: 20, world: 90, hi: 70 } } },
    { label: 'Swapped letters', input: { query: 'teh', words: { the: 900, ten: 120, toast: 8, apple: 30 } } },
  ],
  validate: ({ query, words }) => {
    if (typeof query !== 'string' || query.length < 1 || query.length > 7) return 'Query: 1 to 7 letters.';
    const entries = Object.entries(words ?? {});
    return entries.length < 1 || entries.length > 6 || entries.some(([w, f]) => w.length > 8 || typeof f !== 'number')
      ? 'Use 1 to 6 words of up to 8 letters, each with a number as frequency.'
      : null;
  },
  args: ({ query, words }) => [['SpellChecker', 'suggest'], [[words], [query]]],
  frames: ({ query, words }) => {
    const frames: Frame[] = [];
    const matches: [number, number, string][] = [];
    const show = (word: string, table: (number | string)[][], title: string, note: string, code: Frame['code'], row: number | null, done = false, result?: unknown) => {
      const tones: Record<string, Tone> = {};
      if (row !== null) for (const j of range(0, word.length)) tones[`${row},${j}`] = 'active';
      if (done) tones[`${query.length},${word.length}`] = 'done';
      frames.push({
        title,
        note,
        code,
        panels: [
          { kind: 'grid', label: `Edits from "${query}" (rows) to "${word}" (columns)`, cells: table, tones, rowLabels: ['·', ...query], colLabels: ['·', ...word] },
          { kind: 'map', label: `Matches within ${MAX} (edits, frequency)`, entries: [...matches].sort((a, b) => a[0] - b[0] || b[1] - a[1] || a[2].localeCompare(b[2])).map(([d, f, w]) => ({ key: w, value: `${d} edit${d === 1 ? '' : 's'}, ${f}`, tone: 'done' as const })) },
        ],
        ...(result !== undefined ? { result } : {}),
      });
    };

    const list = Object.entries(words);
    let first = true;
    let lastWord = list[0][0];
    let lastTable: (number | string)[][] = [];
    for (const [word, freq] of list) {
      const blank = () => range(0, query.length).map(() => range(0, word.length).map((): number | string => ''));
      const table = blank();
      if (Math.abs(word.length - query.length) > MAX) {
        show(word, table, `Skip "${word}" on length alone`, `Its length differs by more than ${MAX}, so it needs more than ${MAX} insertions or deletions. No table is built.`, { ts: 'for (let length = query.length - d; length <= query.length + d; length++) {', py: 'for length in range(len(query) - limit, len(query) + limit + 1):' }, null);
        continue;
      }
      let previous = range(0, word.length);
      table[0] = [...previous];
      if (first) show(word, table.map((r) => [...r]), 'Row 0: build from nothing', 'Turning an empty string into the first j letters takes j insertions.', { ts: 'let previous = Array.from({ length: b.length + 1 }, (_, j) => j);', py: 'previous = list(range(len(b) + 1))' }, 0);
      let dropped = false;
      for (let i = 1; i <= query.length && !dropped; i++) {
        const current = [i];
        for (let j = 1; j <= word.length; j++) {
          const swap = previous[j - 1] + (query[i - 1] === word[j - 1] ? 0 : 1);
          current.push(Math.min(swap, previous[j] + 1, current[j - 1] + 1));
        }
        table[i] = [...current];
        previous = current;
        dropped = Math.min(...current) > MAX;
        if (dropped) show(word, table.map((r) => [...r]), `Give up on "${word}"`, `Every value in this row is above ${MAX}. Later rows can never drop below it.`, { ts: 'if (Math.min(...current) > limit) return limit + 1;', py: 'return limit + 1' }, i);
        else if (first) show(word, table.map((r) => [...r]), `Row ${i}: after "${query.slice(0, i)}"`, 'Each cell is the cheapest of three: diagonal (keep or substitute), above plus one (delete), left plus one (insert).', { ts: 'current.push(Math.min(swap, previous[j] + 1, current[j - 1] + 1));', py: 'current.append(min(swap, previous[j] + 1, current[j - 1] + 1))' }, i);
      }
      first = false;
      lastWord = word;
      lastTable = table.map((r) => [...r]);
      if (dropped) continue;
      const distance = previous[word.length];
      if (distance <= MAX) matches.push([distance, freq, word]);
      show(word, lastTable, `"${word}" is ${distance} edit${distance === 1 ? '' : 's'} away`, distance <= MAX ? 'The bottom-right cell is the distance. It is within budget, so keep the word.' : 'The bottom-right cell is over budget, so leave the word out.', { ts: 'if (distance <= d) matches.push([distance, -freq, word]);', py: 'matches.append((distance, -freq, word))' }, null, true);
    }
    matches.sort((a, b) => a[0] - b[0] || b[1] - a[1] || (a[2] < b[2] ? -1 : 1));
    const best = matches.slice(0, 5).map((m) => m[2]);
    show(lastWord, lastTable.length ? lastTable : [['']], best.length ? `Suggest: ${best.join(', ')}` : 'No suggestions', 'Sort by fewest edits, then most frequent, then alphabetical.', { ts: 'matches.sort(byRank);', py: 'matches.sort()' }, null, false, [null, best]);
    return frames;
  },
};

const WORDS = { hello: 50, help: 80, hero: 20, world: 90, hi: 70, he: 100, held: 10 };
const NET = JSON.stringify(WORDS);

const spec: CodingSpec = {
  id: 'ai-coding/problem-breakdowns/spell-checker',
  title: 'Spell Checker',
  entryFnName: 'SpellChecker',
  defaultLang: 'python',
  io: { className: 'SpellChecker' },
  starterFiles: {
    python: [
      {
        path: 'index.py',
        content: `def bucket_by_length(frequencies):
    """word -> count becomes length -> [(word, count)]."""
    buckets = {}
    for word, count in frequencies.items():
        buckets.setdefault(len(word), []).append((word, count))
    return buckets
`,
      },
      {
        path: 'solution.py',
        content: `from index import bucket_by_length


class SpellChecker:
    """Suggests dictionary words close to a possibly misspelled query."""

    def __init__(self, frequencies, max_distance=2):
        self.buckets = bucket_by_length(frequencies)
        self.max_distance = max_distance

    def suggest(self, query, max_suggestions=5):
        """Fewest edits first, then most frequent, then alphabetical."""
        limit = self.max_distance
        matches = []
        for length in range(len(query) - limit, len(query) + limit + 1):
            for word, freq in self.buckets.get(length, []):
                distance = self._distance(query, word)
                if distance <= limit:
                    matches.append((distance, -freq, word))
        matches.sort()
        return [word for _, _, word in matches[:max_suggestions]]

    def _distance(self, a, b):
        """Levenshtein distance, or max_distance + 1 once it is out of reach."""
        limit = self.max_distance
        previous = list(range(len(b) + 1))
        for i, ch in enumerate(a, 1):
            current = [i]
            for j, other in enumerate(b, 1):
                swap = previous[j - 1] + (ch != other)
                current.append(min(swap, previous[j] + 1, current[j - 1] + 1))
            if min(current) > limit:
                return limit + 1
            previous = current
        return min(previous[-1], limit + 1)
`,
      },
    ],
    typescript: [
      {
        path: 'index.ts',
        content: `export type Entry = [word: string, count: number];

export function bucketByLength(frequencies: Record<string, number>): Map<number, Entry[]> {
  const buckets = new Map<number, Entry[]>();
  for (const [word, count] of Object.entries(frequencies)) {
    if (!buckets.has(word.length)) buckets.set(word.length, []);
    buckets.get(word.length)!.push([word, count]);
  }
  return buckets;
}
`,
      },
      {
        path: 'solution.ts',
        content: `import { bucketByLength, type Entry } from './index';

type Match = [distance: number, negatedCount: number, word: string];

const byRank = (a: Match, b: Match) => a[0] - b[0] || a[1] - b[1] || (a[2] < b[2] ? -1 : 1);

export class SpellChecker {
  private buckets: Map<number, Entry[]>;
  private maxDistance: number;

  constructor(frequencies: Record<string, number>, maxDistance = 2) {
    this.buckets = bucketByLength(frequencies);
    this.maxDistance = maxDistance;
  }

  suggest(query: string, maxSuggestions = 5): string[] {
    const d = this.maxDistance;
    const matches: Match[] = [];
    for (let length = query.length - d; length <= query.length + d; length++) {
      for (const [word, freq] of this.buckets.get(length) ?? []) {
        const distance = this.distance(query, word);
        if (distance <= d) matches.push([distance, -freq, word]);
      }
    }
    matches.sort(byRank);
    return matches.slice(0, maxSuggestions).map((m) => m[2]);
  }

  private distance(a: string, b: string): number {
    const limit = this.maxDistance;
    let previous = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const current = [i];
      for (let j = 1; j <= b.length; j++) {
        const swap = previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1);
        current.push(Math.min(swap, previous[j] + 1, current[j - 1] + 1));
      }
      if (Math.min(...current) > limit) return limit + 1;
      previous = current;
    }
    return Math.min(previous[b.length], limit + 1);
  }
}
`,
      },
    ],
  },
  testCases: [
    { id: 'missing', name: 'Missing letter', inputDisplay: `SpellChecker(${NET}).suggest("helo")`, args: [['SpellChecker', 'suggest'], [[WORDS], ['helo']]], expected: [null, ['help', 'hello', 'hero', 'held', 'he']] },
    { id: 'limit', name: 'Only the top two', inputDisplay: 'suggest("helo", 2)', args: [['SpellChecker', 'suggest'], [[WORDS], ['helo', 2]]], expected: [null, ['help', 'hello']] },
    { id: 'exact', name: 'Exact word ranks first', inputDisplay: 'suggest("world")', args: [['SpellChecker', 'suggest'], [[WORDS], ['world']]], expected: [null, ['world']] },
    { id: 'budget', name: 'Budget of one', inputDisplay: 'max_distance 1, suggest("hxllo")', args: [['SpellChecker', 'suggest'], [[WORDS, 1], ['hxllo']]], expected: [null, ['hello']] },
    { id: 'ties', name: 'Equal edits and counts', inputDisplay: '{"cot":5,"cab":5}, suggest("cat")', args: [['SpellChecker', 'suggest'], [[{ cot: 5, cab: 5 }], ['cat']]], expected: [null, ['cab', 'cot']] },
    { id: 'none', name: 'Nothing close', inputDisplay: 'suggest("zzzzzz")', args: [['SpellChecker', 'suggest'], [[WORDS], ['zzzzzz']]], expected: [null, []] },
    { id: 'empty', name: 'Empty query', inputDisplay: 'suggest("")', args: [['SpellChecker', 'suggest'], [[WORDS], ['']]], expected: [null, ['he', 'hi']] },
  ],
  complexity: { bruteForce: 'O(W · m · n) time over every word', optimal: 'O(C · m · n) over C words of a close length, with early exit' },
  trace,
};

export default spec;
