import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  s1: string;
  s2: string;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'A shorter window shows up later', input: { s1: 'axbycabzc', s2: 'abc' } },
    { label: 'Repeated letter', input: { s1: 'abcaada', s2: 'aa' } },
    { label: 'Wrong order', input: { s1: 'hello', s2: 'oh' } },
  ],
  validate: ({ s1, s2 }) =>
    typeof s1 !== 'string' || !/^[a-z]{1,12}$/.test(s1)
      ? 'Use 1 to 12 lowercase letters for s1.'
      : typeof s2 !== 'string' || !/^[a-z]{1,5}$/.test(s2)
        ? 'Use 1 to 5 lowercase letters for s2.'
        : null,
  frames: ({ s1, s2 }) => {
    const frames: Frame[] = [];
    const m = s2.length;
    const table: (number | string | null)[][] = range(0, m - 1).map(() => new Array<string | null>(s1.length).fill(null));
    const start = new Array<number>(m).fill(-1);
    let bestStart = 0;
    let bestLen = Infinity;

    const push = (title: string, note: string, code: Frame['code'], i: number | null) => {
      const tones: Record<string, 'active' | 'compare' | 'done'> = {};
      const arrows: { from: [number, number]; to: [number, number]; tone: 'compare' | 'done' }[] = [];
      if (i !== null) {
        for (let j = 0; j < m; j++) {
          const match = s1[i] === s2[j];
          tones[`${j},${i}`] = match ? 'done' : 'active';
          if (i === 0) continue;
          if (match && j > 0) {
            arrows.push({ from: [j - 1, i - 1], to: [j, i], tone: 'done' });
          } else if (!match && table[j][i] !== '–') {
            arrows.push({ from: [j, i - 1], to: [j, i], tone: 'compare' });
          }
        }
      }
      const found = Number.isFinite(bestLen);
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            label: 's1, with the best window so far',
            values: s1.split(''),
            tones: i === null ? {} : toneMap([i], 'active'),
            windows: found ? [{ from: bestStart, to: bestStart + bestLen - 1, label: `best: ${s1.slice(bestStart, bestStart + bestLen)}` }] : [],
          },
          {
            kind: 'grid',
            label: 'Latest index where a match of this prefix of s2 can start',
            colLabels: s1.split(''),
            rowLabels: range(1, m).map((len) => s2.slice(0, len)),
            cells: table.map((line) => [...line]),
            tones,
            arrows,
          },
        ],
        vars: { bestLen: found ? bestLen : '∞' },
      });
    };

    push('Read s1 one letter at a time', `Each row tracks one prefix of "${s2}": where is the latest start that still lets it appear by now?`, { ts: 'const start = new Array<number>(s2.length).fill(-1);', py: 'start = [-1] * len(s2)' }, null);
    for (let i = 0; i < s1.length; i++) {
      const ch = s1[i];
      for (let j = m - 1; j >= 0; j--) {
        if (ch === s2[j]) start[j] = j === 0 ? i : start[j - 1];
      }
      for (let j = 0; j < m; j++) table[j][i] = start[j] < 0 ? '–' : start[j];
      let improved = false;
      if (start[m - 1] >= 0 && i - start[m - 1] + 1 < bestLen) {
        bestStart = start[m - 1];
        bestLen = i - start[m - 1] + 1;
        improved = true;
      }
      const hit = s2.includes(ch);
      push(
        improved
          ? `"${ch}" completes a shorter window: ${s1.slice(bestStart, i + 1)}`
          : hit
            ? `"${ch}" is in s2: the rows that want it update`
            : `"${ch}" is not in s2: every row keeps its value`,
        improved
          ? `The full pattern can start at ${bestStart} and ends at ${i}, length ${bestLen}. That beats everything seen.`
          : hit
            ? `A matching row copies the start of the one-letter-shorter prefix as it was before this letter. The first row starts right here, at ${i}.`
            : 'A letter that is not in the pattern cannot start or extend anything.',
        improved
          ? { ts: '[bestStart, bestLen] = [start[last], i - start[last] + 1];', py: 'best_start, best_len = start[-1], i - start[-1] + 1' }
          : hit
            ? { ts: 'if (s1[i] === s2[j]) start[j] = j === 0 ? i : start[j - 1];', py: 'start[j] = i if j == 0 else start[j - 1]' }
            : { ts: 'for (let j = last; j >= 0; j--) {', py: 'for j in range(len(s2) - 1, -1, -1):' },
        i
      );
    }
    const answer = Number.isFinite(bestLen) ? s1.slice(bestStart, bestStart + bestLen) : '';
    push(answer ? `Answer: ${answer}` : 'The last row never filled: empty string', answer ? 'Only strictly shorter windows replaced the best, so ties keep the leftmost one.' : 'The letters of s2 never appeared in order.', { ts: 'return bestLen === Infinity ? "" : s1.slice(bestStart, bestStart + bestLen);', py: 'return "" if best_len == math.inf else s1[best_start:best_start + best_len]' }, null);
    frames[frames.length - 1].result = answer;
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/dynamic-programming/minimum-window-subsequence',
  title: 'Minimum Window Subsequence',
  entryFnName: 'minWindow',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def min_window(s1: str, s2: str) -> str:
    """Shortest piece of s1 that spells s2 in order, gaps allowed."""
    start = [-1] * len(s2)
    best_start, best_len = 0, math.inf

    for i, ch in enumerate(s1):
        for j in range(len(s2) - 1, -1, -1):
            if ch == s2[j]:
                start[j] = i if j == 0 else start[j - 1]
        if start[-1] >= 0 and i - start[-1] + 1 < best_len:
            best_start, best_len = start[-1], i - start[-1] + 1

    return "" if best_len == math.inf else s1[best_start:best_start + best_len]
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function minWindow(s1: string, s2: string): string {
  const start = new Array<number>(s2.length).fill(-1);
  const last = s2.length - 1;
  let bestStart = 0;
  let bestLen = Infinity;

  for (let i = 0; i < s1.length; i++) {
    for (let j = last; j >= 0; j--) {
      if (s1[i] === s2[j]) start[j] = j === 0 ? i : start[j - 1];
    }
    if (start[last] >= 0 && i - start[last] + 1 < bestLen) {
      [bestStart, bestLen] = [start[last], i - start[last] + 1];
    }
  }

  return bestLen === Infinity ? "" : s1.slice(bestStart, bestStart + bestLen);
}
`,
      },
    ],
  },
  testCases: [
    { id: 'later', name: 'Shorter window later', inputDisplay: '"axbycabzc", "abc"', args: ['axbycabzc', 'abc'], expected: 'abzc' },
    { id: 'one', name: 'Single letter', inputDisplay: '"a", "a"', args: ['a', 'a'], expected: 'a' },
    { id: 'none', name: 'Letter missing', inputDisplay: '"abcde", "f"', args: ['abcde', 'f'], expected: '' },
    { id: 'order', name: 'Wrong order', inputDisplay: '"cba", "abc"', args: ['cba', 'abc'], expected: '' },
    { id: 'tie', name: 'Tie keeps leftmost', inputDisplay: '"axbayb", "ab"', args: ['axbayb', 'ab'], expected: 'axb' },
    { id: 'repeat', name: 'Repeated letter', inputDisplay: '"abcaada", "aa"', args: ['abcaada', 'aa'], expected: 'aa' },
    { id: 'reuse', name: 'One letter cannot serve twice', inputDisplay: '"ab", "aa"', args: ['ab', 'aa'], expected: '' },
    { id: 'late-start', name: 'Later start wins', inputDisplay: '"aabc", "abc"', args: ['aabc', 'abc'], expected: 'abc' },
  ],
  complexity: { bruteForce: 'O(n²) time, O(1) space', optimal: 'O(n × m) time, O(m) space' },
  trace,
};

export default spec;
