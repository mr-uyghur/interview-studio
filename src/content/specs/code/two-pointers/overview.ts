import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  text: string;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'With spaces', input: { text: 'Step on no pets!' } },
    { label: 'Not a mirror', input: { text: 'stack, bats' } },
    { label: 'Only punctuation', input: { text: '?!.' } },
  ],
  validate: ({ text }) =>
    typeof text !== 'string' || text.length < 1 || text.length > 18 ? 'Use 1 to 18 characters.' : null,
  frames: ({ text }) => {
    const frames: Frame[] = [];
    const chars = [...text];
    const matched: number[] = [];
    const skipped: number[] = [];
    let left = 0;
    let right = chars.length - 1;
    const alnum = (c: string) => /[a-z0-9]/i.test(c);

    const show = (title: string, note: string, code: Frame['code'], bad = false, result?: boolean) => {
      const live = result === undefined && left < right;
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            label: 'text',
            values: chars.map((c) => (c === ' ' ? '␣' : c)),
            tones: toneMap(matched, 'done', skipped, 'mute', live || bad ? [left, right] : [], bad ? 'bad' : 'active'),
            pointers: live || bad ? [{ name: 'left', index: left }, { name: 'right', index: right, tone: 'compare' }] : [],
          },
        ],
        vars: { pairsMatched: matched.length / 2 },
        ...(result === undefined ? {} : { result }),
      });
    };

    show('One pointer at each end', 'A palindrome reads the same both ways, so the outermost letters must match first.', { ts: 'let left = 0;', py: 'left, right = 0, len(text) - 1' });
    while (left < right) {
      const a = chars[left];
      const b = chars[right];
      if (!alnum(a)) {
        show(`Skip "${a}" on the left`, 'Punctuation and spaces do not count. Only the left pointer moves.', { ts: 'if (!isLetterOrDigit(text[left])) {', py: 'if not text[left].isalnum():' });
        skipped.push(left);
        left++;
      } else if (!alnum(b)) {
        show(`Skip "${b}" on the right`, 'Same rule on the other side. The left letter is still waiting for its partner.', { ts: '} else if (!isLetterOrDigit(text[right])) {', py: 'elif not text[right].isalnum():' });
        skipped.push(right);
        right--;
      } else if (a.toLowerCase() !== b.toLowerCase()) {
        show(`"${a}" and "${b}" differ: stop`, 'One mismatched pair is enough. Nothing further in can repair it.', { ts: 'return false;', py: 'return False' }, true, false);
        return frames;
      } else {
        show(`"${a}" matches "${b}"`, 'This pair is settled for good, so step both pointers inward.', { ts: '} else if (text[left].toLowerCase() !== text[right].toLowerCase()) {', py: 'elif text[left].lower() != text[right].lower():' });
        matched.push(left, right);
        left++;
        right--;
      }
    }
    if (left === right && !skipped.includes(left)) matched.push(...range(left, left));
    show('The pointers met: it is a palindrome', 'Every pair that had to match did. A lone middle character needs no partner.', { ts: 'return true;', py: 'return True' }, false, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/two-pointers/overview',
  title: 'Two Pointers: Mirror Check',
  entryFnName: 'isPalindrome',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def is_palindrome(text: str) -> bool:
    """Does text read the same both ways, ignoring case and punctuation?"""
    left, right = 0, len(text) - 1

    while left < right:
        if not text[left].isalnum():
            left += 1
        elif not text[right].isalnum():
            right -= 1
        elif text[left].lower() != text[right].lower():
            return False
        else:
            left += 1
            right -= 1

    return True
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function isPalindrome(text: string): boolean {
  const isLetterOrDigit = (c: string) => /[a-z0-9]/i.test(c);
  let left = 0;
  let right = text.length - 1;

  while (left < right) {
    if (!isLetterOrDigit(text[left])) {
      left++;
    } else if (!isLetterOrDigit(text[right])) {
      right--;
    } else if (text[left].toLowerCase() !== text[right].toLowerCase()) {
      return false;
    } else {
      left++;
      right--;
    }
  }

  return true;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'spaces', name: 'Spaces and capitals', inputDisplay: '"Step on no pets!"', args: ['Step on no pets!'], expected: true },
    { id: 'no', name: 'Not a mirror', inputDisplay: '"stack, bats"', args: ['stack, bats'], expected: false },
    { id: 'empty', name: 'Empty string', inputDisplay: '""', args: [''], expected: true },
    { id: 'punct', name: 'Only punctuation', inputDisplay: '"?!."', args: ['?!.'], expected: true },
    { id: 'digit', name: 'Digit against letter', inputDisplay: '"1a"', args: ['1a'], expected: false },
    { id: 'odd', name: 'Odd length', inputDisplay: '"Level"', args: ['Level'], expected: true },
  ],
  complexity: { bruteForce: 'O(n) time, O(n) space (clean, reverse, compare)', optimal: 'O(n) time, O(1) space' },
  trace,
};

export default spec;
