import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  s: string;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'notebooks', input: { s: 'notebooks' } },
    { label: 'Old repeat: "abba"', input: { s: 'abba' } },
    { label: 'One letter only', input: { s: 'zzzz' } },
  ],
  validate: ({ s }) =>
    typeof s !== 'string' || s.length < 1 || s.length > 14 ? 'Use 1 to 14 characters.' : null,
  frames: ({ s }) => {
    const frames: Frame[] = [];
    const chars = s.split('');
    const lastSeen = new Map<string, number>();
    let left = 0;
    let best = 0;
    let bestFrom = 0;
    const show = (title: string, note: string, code: Frame['code'], right: number, extra: Record<string, 'bad' | 'active' | 'alt'> = {}, done = false) => {
      const from = done ? bestFrom : left;
      const to = done ? bestFrom + best - 1 : right;
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            label: 's',
            values: chars,
            tones: { ...toneMap(range(from, to), done ? 'done' : 'compare'), ...extra },
            pointers: done ? [] : [{ name: 'left', index: left }, ...(right >= 0 ? [{ name: 'right', index: right, tone: 'compare' as const }] : [])],
            windows: to >= from ? [{ from, to, label: `length ${to - from + 1}` }] : [],
          },
          { kind: 'map', label: 'Last seen at', entries: [...lastSeen].map(([key, value]) => ({ key, value, tone: value >= left ? 'active' as const : 'mute' as const })) },
        ],
        vars: { left, best },
        ...(done ? { result: best } : {}),
      });
    };

    show('Nothing read yet', 'For each letter we will remember the last index where it appeared.', { ts: 'let left = 0;', py: 'left = 0' }, -1);
    for (let right = 0; right < s.length; right++) {
      const ch = s[right];
      const prev = lastSeen.get(ch);
      if (prev !== undefined && prev >= left) {
        left = prev + 1;
        show(
          `"${ch}" repeats: jump left to ${left}`,
          `The earlier "${ch}" sits inside the window at index ${prev}. No window keeping it can include this one, so start just after it.`,
          { ts: 'left = lastSeen.get(ch)! + 1;', py: 'left = last_seen[ch] + 1' },
          right,
          { [prev]: 'bad', [right]: 'active' }
        );
      } else if (prev !== undefined) {
        show(
          `Old "${ch}": left stays`,
          `"${ch}" was last seen at ${prev}, before the window. It is not a repeat, and jumping there would move left backwards.`,
          { ts: 'if (lastSeen.has(ch) && lastSeen.get(ch)! >= left) {', py: 'if ch in last_seen and last_seen[ch] >= left:' },
          right,
          { [prev]: 'alt', [right]: 'active' }
        );
      }
      lastSeen.set(ch, right);
      const length = right - left + 1;
      const record = length > best;
      if (record) {
        best = length;
        bestFrom = left;
      }
      show(
        record ? `New longest: ${best}` : `Length ${length} does not beat ${best}`,
        `Every letter from index ${left} to ${right} is different.`,
        { ts: 'best = Math.max(best, right - left + 1);', py: 'best = max(best, right - left + 1)' },
        right,
        { [right]: 'active' }
      );
    }
    show('End of the string', `The longest stretch with no repeat has ${best} characters.`, { ts: 'return best;', py: 'return best' }, s.length - 1, {}, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/sliding-window/longest-substring-without-repeating-characters',
  title: 'Longest Substring Without Repeating Characters',
  entryFnName: 'longestUnique',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def longest_unique(s: str) -> int:
    """Length of the longest substring with all characters different."""
    last_seen = {}
    left = 0
    best = 0

    for right, ch in enumerate(s):
        if ch in last_seen and last_seen[ch] >= left:
            left = last_seen[ch] + 1
        last_seen[ch] = right
        best = max(best, right - left + 1)

    return best
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function longestUnique(s: string): number {
  const lastSeen = new Map<string, number>();
  let left = 0;
  let best = 0;

  for (let right = 0; right < s.length; right++) {
    const ch = s[right];
    if (lastSeen.has(ch) && lastSeen.get(ch)! >= left) {
      left = lastSeen.get(ch)! + 1;
    }
    lastSeen.set(ch, right);
    best = Math.max(best, right - left + 1);
  }

  return best;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'notebooks', name: 'notebooks', inputDisplay: '"notebooks"', args: ['notebooks'], expected: 5 },
    { id: 'empty', name: 'Empty string', inputDisplay: '""', args: [''], expected: 0 },
    { id: 'same', name: 'One letter repeated', inputDisplay: '"zzzz"', args: ['zzzz'], expected: 1 },
    { id: 'abba', name: 'Old repeat', inputDisplay: '"abba"', args: ['abba'], expected: 2 },
    { id: 'all', name: 'All different', inputDisplay: '"world"', args: ['world'], expected: 5 },
    { id: 'spaces', name: 'Spaces and case count', inputDisplay: '"a A a"', args: ['a A a'], expected: 3 },
    { id: 'middle', name: 'Best is in the middle', inputDisplay: '"xxabcdxx"', args: ['xxabcdxx'], expected: 5 },
  ],
  complexity: { bruteForce: 'O(n²) time, O(n) space', optimal: 'O(n) time, O(min(n, alphabet)) space' },
  trace,
};

export default spec;
