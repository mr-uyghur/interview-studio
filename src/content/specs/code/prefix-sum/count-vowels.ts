import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  word: string;
  queries: number[][];
}

const isVowel = (c: string) => 'aeiou'.includes(c);

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'algorithm', input: { word: 'algorithm', queries: [[0, 3], [4, 8], [5, 5]] } },
    { label: 'No vowels', input: { word: 'rhythm', queries: [[0, 5], [2, 3]] } },
    { label: 'All vowels', input: { word: 'audio', queries: [[0, 1], [0, 4]] } },
  ],
  validate: ({ word, queries }) => {
    if (typeof word !== 'string' || !/^[a-z]{1,12}$/.test(word)) return 'Use 1 to 12 lowercase letters.';
    if (!Array.isArray(queries) || queries.length < 1 || queries.length > 6) return 'Give 1 to 6 queries.';
    return queries.every((q) => Array.isArray(q) && q.length === 2 && Number.isInteger(q[0]) && Number.isInteger(q[1]) && q[0] >= 0 && q[0] <= q[1] && q[1] < word.length)
      ? null
      : 'Each query is [left, right] with 0 <= left <= right < length.';
  },
  frames: ({ word, queries }) => {
    const frames: Frame[] = [];
    const prefix: number[] = [0];
    const result: number[] = [];

    const show = (title: string, note: string, code: Frame['code'], opts: { i?: number; q?: number; done?: boolean } = {}) => {
      const { i, q, done } = opts;
      const pair = q === undefined ? undefined : queries[q];
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            label: 'word',
            values: word.split(''),
            tones: pair ? toneMap(range(pair[0], pair[1]), 'active') : toneMap(i === undefined ? [] : [i], 'compare'),
            windows: pair ? [{ from: pair[0], to: pair[1], label: 'query' }] : [],
          },
          {
            kind: 'array',
            label: 'prefix: vowels before each position',
            values: range(0, word.length).map((j) => (j < prefix.length ? prefix[j] : '·')),
            tones: pair ? toneMap([pair[0]], 'bad', [pair[1] + 1], 'done') : toneMap(i === undefined ? [] : [i + 1], 'active'),
          },
          { kind: 'array', label: 'answers', values: queries.map((_, j) => (j < result.length ? result[j] : '·')), tones: toneMap(q === undefined ? [] : [q], 'done'), hideIndex: true },
        ],
        ...(done ? { result: [...result] } : {}),
      });
    };

    show('Zero vowels before the first letter', 'This extra 0 lets a query that starts at index 0 use the same formula.', { ts: 'const prefix = [0];', py: 'prefix = [0]' });
    for (let i = 0; i < word.length; i++) {
      const vowel = isVowel(word[i]);
      prefix.push(prefix[i] + (vowel ? 1 : 0));
      show(
        vowel ? `"${word[i]}" is a vowel: ${prefix[i + 1]}` : `"${word[i]}" is not: stays ${prefix[i + 1]}`,
        'Each entry is the one before it, plus 1 for a vowel.',
        { ts: "prefix.push(prefix[prefix.length - 1] + ('aeiou'.includes(letter) ? 1 : 0));", py: 'prefix.append(prefix[-1] + (letter in "aeiou"))' },
        { i }
      );
    }
    queries.forEach(([l, r], q) => {
      const value = prefix[r + 1] - prefix[l];
      result.push(value);
      show(`Letters ${l} to ${r}: ${prefix[r + 1]} - ${prefix[l]} = ${value}`, `Vowels before index ${r + 1}, minus vowels before index ${l}. No letters are read again.`, { ts: 'return queries.map(([left, right]) => prefix[right + 1] - prefix[left]);', py: 'return [prefix[right + 1] - prefix[left] for left, right in queries]' }, { q });
    });
    show('All queries answered', 'One pass to build, then one subtraction each.', { ts: 'return queries.map(([left, right]) => prefix[right + 1] - prefix[left]);', py: 'return [prefix[right + 1] - prefix[left] for left, right in queries]' }, { done: true });
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/prefix-sum/count-vowels',
  title: 'Count Vowels in Substrings',
  entryFnName: 'countVowels',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def count_vowels(word: str, queries: list[list[int]]) -> list[int]:
    """Vowel count of word[left..right] (inclusive) for every query."""
    prefix = [0]
    for letter in word:
        prefix.append(prefix[-1] + (letter in "aeiou"))

    return [prefix[right + 1] - prefix[left] for left, right in queries]
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function countVowels(word: string, queries: number[][]): number[] {
  const prefix = [0];
  for (const letter of word) {
    prefix.push(prefix[prefix.length - 1] + ('aeiou'.includes(letter) ? 1 : 0));
  }

  return queries.map(([left, right]) => prefix[right + 1] - prefix[left]);
}
`,
      },
    ],
  },
  testCases: [
    { id: 'algo', name: 'algorithm', inputDisplay: '"algorithm", [[0,3],[4,8],[5,5]]', args: ['algorithm', [[0, 3], [4, 8], [5, 5]]], expected: [2, 1, 1] },
    { id: 'none', name: 'No vowels', inputDisplay: '"rhythm", [[0,5],[2,3]]', args: ['rhythm', [[0, 5], [2, 3]]], expected: [0, 0] },
    { id: 'all', name: 'All vowels', inputDisplay: '"audio", [[0,1],[0,4]]', args: ['audio', [[0, 1], [0, 4]]], expected: [2, 4] },
    { id: 'one', name: 'One letter', inputDisplay: '"e", [[0,0]]', args: ['e', [[0, 0]]], expected: [1] },
    { id: 'repeat', name: 'Repeated query', inputDisplay: '"banana", [[1,3],[1,3]]', args: ['banana', [[1, 3], [1, 3]]], expected: [2, 2] },
    { id: 'empty', name: 'No queries', inputDisplay: '"abc", []', args: ['abc', []], expected: [] },
  ],
  complexity: { bruteForce: 'O(n · q) time, O(1) extra space', optimal: 'O(n + q) time, O(n) extra space' },
  trace,
};

export default spec;
