import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  s: string;
  k: number;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Window of 3', input: { s: 'planetarium', k: 3 } },
    { label: 'No vowels', input: { s: 'rhythm', k: 2 } },
    { label: 'Window is the whole string', input: { s: 'audio', k: 5 } },
  ],
  validate: ({ s, k }) =>
    typeof s !== 'string' || !/^[a-z]{1,14}$/.test(s)
      ? 'Use 1 to 14 lowercase letters.'
      : !Number.isInteger(k) || k < 1 || k > s.length
        ? 'k must be a whole number from 1 to the string length.'
        : null,
  frames: ({ s, k }) => {
    const frames: Frame[] = [];
    const vowels = 'aeiou';
    let count = 0;
    let best = 0;
    const show = (title: string, note: string, code: Frame['code'], right: number, extra: Record<string, 'bad' | 'active'> = {}, done = false) => {
      const left = Math.max(0, right - k + 1);
      const inside = done ? [] : range(left, right);
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            label: 'Letters',
            values: s.split(''),
            tones: { ...toneMap(inside.filter((i) => vowels.includes(s[i])), 'done', inside.filter((i) => !vowels.includes(s[i])), 'compare'), ...extra },
            windows: inside.length ? [{ from: left, to: right, label: `${inside.length} of ${k}` }] : [],
          },
        ],
        vars: { count, best },
        ...(done ? { result: best } : {}),
      });
    };

    show('Start with an empty window', `The window will hold ${k} letters. We only keep how many of them are vowels.`, { ts: 'let count = 0;', py: 'count = 0' }, -1);
    for (let right = 0; right < s.length; right++) {
      const isVowel = vowels.includes(s[right]);
      if (isVowel) count++;
      show(
        `"${s[right]}" enters`,
        isVowel ? 'It is a vowel, so the count goes up by one.' : 'Not a vowel. The count stays.',
        isVowel ? { ts: 'count++;', py: 'count += 1' } : { ts: 'if (vowels.has(s[right])) {', py: 'if ch in vowels:' },
        right - (right >= k ? 1 : 0),
        { [right]: 'active' }
      );
      if (right >= k) {
        const out = s[right - k];
        const was = vowels.includes(out);
        if (was) count--;
        show(
          `"${out}" leaves`,
          was ? 'The letter that fell off was a vowel, so take it back out of the count.' : 'The letter that fell off was not counted, so nothing changes.',
          was ? { ts: 'count--;', py: 'count -= 1' } : { ts: 'if (right >= k && vowels.has(s[right - k])) {', py: 'if right >= k and s[right - k] in vowels:' },
          right,
          { [right - k]: 'bad' }
        );
      }
      if (right >= k - 1) {
        const record = count > best;
        best = Math.max(best, count);
        show(
          record ? `New best: ${best}` : `${count} does not beat ${best}`,
          `The window is exactly ${k} long, so its count is a real candidate.`,
          { ts: 'best = Math.max(best, count);', py: 'best = max(best, count)' },
          right
        );
      }
    }
    show('Every window has been read', `Each letter entered once and left at most once. The answer is ${best}.`, { ts: 'return best;', py: 'return best' }, s.length - 1, {}, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/sliding-window/fixed-length',
  title: 'Most Vowels in a Window',
  entryFnName: 'maxVowels',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def max_vowels(s: str, k: int) -> int:
    """Most vowels in any substring of length k."""
    vowels = set("aeiou")
    count = 0
    best = 0

    for right, ch in enumerate(s):
        # enter
        if ch in vowels:
            count += 1
        # leave
        if right >= k and s[right - k] in vowels:
            count -= 1
        # read
        if right >= k - 1:
            best = max(best, count)

    return best
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function maxVowels(s: string, k: number): number {
  const vowels = new Set('aeiou');
  let count = 0;
  let best = 0;

  for (let right = 0; right < s.length; right++) {
    // enter
    if (vowels.has(s[right])) {
      count++;
    }
    // leave
    if (right >= k && vowels.has(s[right - k])) {
      count--;
    }
    // read
    if (right >= k - 1) {
      best = Math.max(best, count);
    }
  }

  return best;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'planet', name: 'Mixed letters', inputDisplay: '"planetarium", 3', args: ['planetarium', 3], expected: 2 },
    { id: 'one', name: 'One letter', inputDisplay: '"a", 1', args: ['a', 1], expected: 1 },
    { id: 'none', name: 'No vowels', inputDisplay: '"rhythm", 2', args: ['rhythm', 2], expected: 0 },
    { id: 'whole', name: 'Window is the whole string', inputDisplay: '"audio", 5', args: ['audio', 5], expected: 4 },
    { id: 'end', name: 'Best window is last', inputDisplay: '"bcdfaei", 3', args: ['bcdfaei', 3], expected: 3 },
    { id: 'start', name: 'Best window is first', inputDisplay: '"oozzzz", 2', args: ['oozzzz', 2], expected: 2 },
  ],
  complexity: { bruteForce: 'O(nk) time, O(1) space', optimal: 'O(n) time, O(1) space' },
  trace,
};

export default spec;
