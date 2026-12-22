import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  s: string;
  words: string[];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Longest-word trap', input: { s: 'cartonart', words: ['cart', 'car', 'ton', 'art'] } },
    { label: 'One letter left over', input: { s: 'sunflowers', words: ['sun', 'flow', 'flower'] } },
    { label: 'Reused word', input: { s: 'gogogo', words: ['go'] } },
  ],
  validate: ({ s, words }) =>
    typeof s !== 'string' || !/^[a-z]{1,12}$/.test(s)
      ? 'Use 1 to 12 lowercase letters for s.'
      : !Array.isArray(words) || words.length < 1 || words.length > 6 || words.some((w) => !/^[a-z]{1,8}$/.test(w))
        ? 'Use 1 to 6 lowercase words of up to 8 letters.'
        : null,
  frames: ({ s, words }) => {
    const frames: Frame[] = [];
    const n = s.length;
    const ok: (string | null)[] = new Array(n + 1).fill(null);
    const used: (string | null)[] = new Array(n + 1).fill(null);
    const reachable = new Array<boolean>(n + 1).fill(false);
    reachable[0] = true;
    ok[0] = '✓';

    const push = (title: string, note: string, code: Frame['code'], end: number | null, from: number | null) => {
      const good = range(0, n).filter((i) => ok[i] === '✓').map((i) => `0,${i}`);
      const bad = range(0, n).filter((i) => ok[i] === '✗').map((i) => `0,${i}`);
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'grid',
            label: `Can the text be cut after this letter? Words: ${words.join(', ')}`,
            rowLabels: ['cut here', 'last word'],
            colLabels: ['start', ...s.split('')],
            cells: [[...ok], [...used]],
            tones: {
              ...toneMap(good, 'done', bad, 'mute'),
              ...(from === null ? {} : toneMap([`0,${from}`], 'compare')),
              ...(end === null ? {} : toneMap([`0,${end}`, `1,${end}`], 'active')),
            },
            arrows: end !== null && from !== null ? [{ from: [0, from], to: [1, end], tone: 'compare' }] : [],
          },
        ],
        vars: end === null ? {} : { prefix: s.slice(0, end) },
      });
    };

    push('The empty prefix is already fine', 'Nothing needs to be cut, so position 0 is a legal place to start a word.', { ts: 'reachable[0] = true;', py: 'reachable[0] = True' }, null, null);
    for (let end = 1; end <= n; end++) {
      let found: string | null = null;
      for (const word of words) {
        const start = end - word.length;
        if (start >= 0 && reachable[start] && s.startsWith(word, start)) {
          found = word;
          break;
        }
      }
      if (found) {
        reachable[end] = true;
        ok[end] = '✓';
        used[end] = found;
        push(`"${found}" lands on a good cut`, `The text before "${found}" can be split and "${found}" matches the letters after it, so "${s.slice(0, end)}" can be split too.`, { ts: 'reachable[end] = true;', py: 'reachable[end] = True' }, end, end - found.length);
      } else {
        ok[end] = '✗';
        push(`No way to end a word after "${s.slice(0, end)}"`, 'No word both matches the letters ending here and starts at a good cut.', { ts: 'for (const word of wordDict) {', py: 'for word in word_dict:' }, end, null);
      }
    }
    push(
      reachable[n] ? 'The last cut is good: true' : 'The last cut is not good: false',
      reachable[n] ? 'Follow the last words backwards to read one full split.' : 'Earlier cuts succeeded, but none of them reaches the end of the text.',
      { ts: 'return reachable[s.length];', py: 'return reachable[len(s)]' },
      null,
      null
    );
    frames[frames.length - 1].result = reachable[n];
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/dynamic-programming/word-break',
  title: 'Word Break',
  entryFnName: 'wordBreak',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def word_break(s: str, word_dict: list[str]) -> bool:
    """Can s be cut into words from the dictionary?"""
    reachable = [False] * (len(s) + 1)
    reachable[0] = True

    for end in range(1, len(s) + 1):
        for word in word_dict:
            start = end - len(word)
            if start >= 0 and reachable[start] and s.startswith(word, start):
                reachable[end] = True
                break

    return reachable[len(s)]
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function wordBreak(s: string, wordDict: string[]): boolean {
  const reachable = new Array<boolean>(s.length + 1).fill(false);
  reachable[0] = true;

  for (let end = 1; end <= s.length; end++) {
    for (const word of wordDict) {
      const start = end - word.length;
      if (start >= 0 && reachable[start] && s.startsWith(word, start)) {
        reachable[end] = true;
        break;
      }
    }
  }

  return reachable[s.length];
}
`,
      },
    ],
  },
  testCases: [
    { id: 'trap', name: 'Longest word first fails', inputDisplay: '"cartonart"', args: ['cartonart', ['cart', 'car', 'ton', 'art']], expected: true },
    { id: 'left-over', name: 'One letter left over', inputDisplay: '"sunflowers"', args: ['sunflowers', ['sun', 'flow', 'flower']], expected: false },
    { id: 'reuse', name: 'Reused word', inputDisplay: '"gogogo"', args: ['gogogo', ['go']], expected: true },
    { id: 'one', name: 'Single letter', inputDisplay: '"a"', args: ['a', ['a']], expected: true },
    { id: 'miss', name: 'Word longer than text', inputDisplay: '"ab"', args: ['ab', ['abc']], expected: false },
    { id: 'overlap', name: 'Overlapping words', inputDisplay: '"aaaaab"', args: ['aaaaab', ['a', 'aa', 'aaa']], expected: false },
    { id: 'short', name: 'Needs the shorter word', inputDisplay: '"goalspecial"', args: ['goalspecial', ['go', 'goal', 'goals', 'special']], expected: true },
  ],
  complexity: { bruteForce: 'O(2ⁿ) splits, O(n) space', optimal: 'O(n × w × L) time, O(n) space' },
  trace,
};

export default spec;
