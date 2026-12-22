import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  s: string;
  k: number;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'One repaint', input: { s: 'GGRGBBBRB', k: 1 } },
    { label: 'No repaints', input: { s: 'AABBBCA', k: 0 } },
    { label: 'Enough to repaint all', input: { s: 'XYZ', k: 2 } },
  ],
  validate: ({ s, k }) =>
    typeof s !== 'string' || !/^[A-Z]{1,14}$/.test(s)
      ? 'Use 1 to 14 capital letters.'
      : !Number.isInteger(k) || k < 0 || k > 14
        ? 'k must be a whole number from 0 to 14.'
        : null,
  frames: ({ s, k }) => {
    const frames: Frame[] = [];
    const chars = s.split('');
    const counts = new Map<string, number>();
    let left = 0;
    let top = 0;
    let best = 0;
    let bestFrom = 0;
    const show = (title: string, note: string, code: Frame['code'], right: number, extra: Record<string, 'bad' | 'active'> = {}, done = false) => {
      const from = done ? bestFrom : left;
      const to = done ? bestFrom + best - 1 : right;
      const length = to - from + 1;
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
            windows: to >= from ? [{ from, to, label: done ? `length ${length}` : `length ${length} - top ${top} = ${length - top}`, tone: !done && length - top > k ? 'bad' as const : 'active' as const }] : [],
          },
          { kind: 'map', label: 'Counts in the window', entries: [...counts].map(([key, value]) => ({ key, value })) },
        ],
        vars: { k, top, best },
        ...(done ? { result: best } : {}),
      });
    };

    show('Empty window', `A window can be made one letter if its length minus its most common count is at most ${k}.`, { ts: 'let top = 0;', py: 'top = 0' }, -1);
    for (let right = 0; right < s.length; right++) {
      const ch = s[right];
      counts.set(ch, (counts.get(ch) ?? 0) + 1);
      const raised = counts.get(ch)! > top;
      top = Math.max(top, counts.get(ch)!);
      const length = right - left + 1;
      show(
        `"${ch}" enters${raised ? `, top rises to ${top}` : ''}`,
        length - top > k ? `${length - top} letters would need repainting, but only ${k} allowed.` : `${length - top} letters to repaint. That is within the limit.`,
        { ts: 'top = Math.max(top, counts.get(s[right])!);', py: 'top = max(top, counts[ch])' },
        right,
        { [right]: 'active' }
      );
      if (right - left + 1 - top > k) {
        const out = s[left];
        counts.set(out, counts.get(out)! - 1);
        left++;
        show(
          `Slide: drop "${out}"`,
          `The window moves along at length ${right - left + 1}. top may now be too high, but only a higher top could ever give a longer answer.`,
          { ts: 'left++;', py: 'left += 1' },
          right,
          { [left - 1]: 'bad' }
        );
      }
      const size = right - left + 1;
      const record = size > best;
      if (record) {
        best = size;
        bestFrom = left;
      }
      show(
        record ? `New longest: ${best}` : `Best stays ${best}`,
        record ? 'This window really is repaintable within the limit.' : 'No longer window yet.',
        { ts: 'best = Math.max(best, right - left + 1);', py: 'best = max(best, right - left + 1)' },
        right
      );
    }
    show('End of the string', `The longest block you can make uniform has ${best} letters.`, { ts: 'return best;', py: 'return best' }, s.length - 1, {}, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/sliding-window/longest-repeating-character-replacement',
  title: 'Longest Repeating Character Replacement',
  entryFnName: 'longestAfterReplace',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def longest_after_replace(s: str, k: int) -> int:
    """Longest run of one letter after changing at most k characters."""
    counts = {}
    left = 0
    top = 0
    best = 0

    for right, ch in enumerate(s):
        counts[ch] = counts.get(ch, 0) + 1
        top = max(top, counts[ch])

        if right - left + 1 - top > k:
            counts[s[left]] -= 1
            left += 1

        best = max(best, right - left + 1)

    return best
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function longestAfterReplace(s: string, k: number): number {
  const counts = new Map<string, number>();
  let left = 0;
  let top = 0;
  let best = 0;

  for (let right = 0; right < s.length; right++) {
    counts.set(s[right], (counts.get(s[right]) || 0) + 1);
    top = Math.max(top, counts.get(s[right])!);

    if (right - left + 1 - top > k) {
      counts.set(s[left], counts.get(s[left])! - 1);
      left++;
    }

    best = Math.max(best, right - left + 1);
  }

  return best;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'one', name: 'One repaint', inputDisplay: '"GGRGBBBRB", 1', args: ['GGRGBBBRB', 1], expected: 5 },
    { id: 'empty', name: 'Empty string', inputDisplay: '"", 2', args: ['', 2], expected: 0 },
    { id: 'single', name: 'One letter', inputDisplay: '"Q", 0', args: ['Q', 0], expected: 1 },
    { id: 'zero', name: 'No repaints', inputDisplay: '"AABBBCA", 0', args: ['AABBBCA', 0], expected: 3 },
    { id: 'all', name: 'Enough to repaint all', inputDisplay: '"XYZ", 2', args: ['XYZ', 2], expected: 3 },
    { id: 'big', name: 'k larger than needed', inputDisplay: '"AB", 9', args: ['AB', 9], expected: 2 },
    { id: 'alternate', name: 'Alternating', inputDisplay: '"ABABABA", 2', args: ['ABABABA', 2], expected: 5 },
    { id: 'late', name: 'Best letter changes late', inputDisplay: '"AABCCCC", 1', args: ['AABCCCC', 1], expected: 5 },
  ],
  complexity: { bruteForce: 'O(n²) time, O(1) space', optimal: 'O(n) time, O(1) space for a fixed alphabet' },
  trace,
};

export default spec;
