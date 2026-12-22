import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  words: string[];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Longest word is a trap', input: { words: ['planet', 'plumb', 'antic', 'or', 'noon', 'dot'] } },
    { label: 'No clashes', input: { words: ['fig', 'jam', 'kelp', 'born'] } },
    { label: 'Only one usable', input: { words: ['noon', 'ab'] } },
  ],
  validate: ({ words }) =>
    !Array.isArray(words) || words.length > 6
      ? 'Use at most 6 words.'
      : words.some((w) => !/^[a-z]{1,8}$/.test(w))
        ? 'Words are 1 to 8 lowercase letters.'
        : null,
  frames: ({ words }) => {
    const frames: Frame[] = [];
    const usable = words.filter((w) => new Set(w).size === w.length).sort((a, b) => b.length - a.length);
    const dropped = words.filter((w) => new Set(w).size !== w.length);
    const chosen: number[] = [];
    let best = 0;

    const union = (list: string[]) => new Set(list.join(''));

    const show = (title: string, note: string, code: Frame['code'], i: number, done = false) => {
      const used = chosen.map((j) => usable[j]).join('');
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            label: 'Usable words, longest first',
            values: usable.length ? [...usable] : ['(none)'],
            tones: toneMap(range(0, i - 1), 'mute', chosen, 'done', i >= 0 && i < usable.length ? [i] : [], 'active'),
            hideIndex: true,
          },
          { kind: 'text', label: 'Letters taken', value: used || '(none)', tone: used ? 'done' : 'mute' },
        ],
        vars: { count: used.length, best },
        ...(done ? { result: best } : {}),
      });
    };

    show(
      'Turn words into letter sets',
      dropped.length ? `${dropped.join(', ')} repeats a letter, so it can never be picked. Drop it now.` : 'Every word has distinct letters. Each one becomes a 26-bit number.',
      { ts: 'const masks = words.map(toMask).filter((m) => m !== 0);', py: 'masks = [m for m in map(to_mask, words) if m]' },
      -1
    );

    const search = (i: number, used: Set<string>) => {
      if (used.size > best) {
        best = used.size;
        show(`New best: ${best}`, `The words taken so far cover ${best} letters with no clash.`, { ts: 'best = Math.max(best, popCount(used));', py: 'best = max(best, bit_count(used))' }, i);
      }
      if (i === usable.length) return;
      const ceiling = new Set([...used, ...union(usable.slice(i))]).size;
      if (ceiling <= best) {
        show(`Cut: at most ${ceiling} from here`, `Even taking every remaining letter would not beat ${best}.`, { ts: 'if (popCount(used | rest[i]) <= best) return;', py: 'if bit_count(used | rest[i]) <= best:' }, i);
        return;
      }
      if ([...usable[i]].every((ch) => !used.has(ch))) {
        chosen.push(i);
        show(`Take ${usable[i]}`, 'It shares no letter with the words already taken.', { ts: 'if ((used & masks[i]) === 0) search(i + 1, used | masks[i]);', py: 'search(i + 1, used | masks[i])' }, i);
        search(i + 1, new Set([...used, ...usable[i]]));
        chosen.pop();
        show(`Now without ${usable[i]}`, 'Undo the choice and try the other branch.', { ts: 'search(i + 1, used);', py: 'search(i + 1, used)' }, i);
      } else {
        show(`${usable[i]} clashes, skip it`, `It repeats ${[...usable[i]].filter((ch) => used.has(ch)).join(', ')}.`, { ts: 'search(i + 1, used);', py: 'search(i + 1, used)' }, i);
      }
      search(i + 1, used);
    };

    search(0, new Set());
    show(`Best is ${best}`, 'Every choice was tried or ruled out by its ceiling.', { ts: 'return best;', py: 'return best' }, -1, true);
    return frames;
  },
};

const masksPy = `def to_mask(word: str) -> int:
    """One bit per letter a-z, or 0 if the word repeats a letter."""
    mask = 0
    for ch in word:
        bit = 1 << (ord(ch) - ord("a"))
        if mask & bit:
            return 0
        mask |= bit
    return mask

def bit_count(mask: int) -> int:
    return bin(mask).count("1")
`;

const masksTs = `/** One bit per letter a-z, or 0 if the word repeats a letter. */
export function toMask(word: string): number {
  let mask = 0;
  for (const ch of word) {
    const bit = 1 << (ch.charCodeAt(0) - 97);
    if (mask & bit) return 0;
    mask |= bit;
  }
  return mask;
}

export function popCount(mask: number): number {
  let count = 0;
  for (; mask; mask &= mask - 1) count++;
  return count;
}
`;

const t = (id: string, name: string, words: string[], expected: number) => ({
  id,
  name,
  inputDisplay: JSON.stringify(words),
  args: [words],
  expected,
});

const spec: CodingSpec = {
  id: 'ai-coding/problem-breakdowns/maximize-unique-chars',
  title: 'Most unique letters from a word list',
  entryFnName: 'maxUniqueChars',
  defaultLang: 'python',
  starterFiles: {
    python: [
      { path: 'masks.py', content: masksPy },
      {
        path: 'solution.py',
        content: `from masks import to_mask, bit_count

def max_unique_chars(words: list[str]) -> int:
    """Most letters covered by words that share no letter."""
    masks = [m for m in map(to_mask, words) if m]
    masks.sort(key=bit_count, reverse=True)

    # rest[i] = every letter that words i and later could still add
    rest = [0] * (len(masks) + 1)
    for i in range(len(masks) - 1, -1, -1):
        rest[i] = rest[i + 1] | masks[i]

    best = 0

    def search(i: int, used: int) -> None:
        nonlocal best
        best = max(best, bit_count(used))
        if i == len(masks):
            return
        if bit_count(used | rest[i]) <= best:
            return
        if not used & masks[i]:
            search(i + 1, used | masks[i])
        search(i + 1, used)

    search(0, 0)
    return best
`,
      },
    ],
    typescript: [
      { path: 'masks.ts', content: masksTs },
      {
        path: 'solution.ts',
        content: `import { toMask, popCount } from './masks';

export function maxUniqueChars(words: string[]): number {
  const masks = words.map(toMask).filter((m) => m !== 0);
  masks.sort((a, b) => popCount(b) - popCount(a));

  // rest[i] = every letter that words i and later could still add
  const rest: number[] = new Array(masks.length + 1).fill(0);
  for (let i = masks.length - 1; i >= 0; i--) rest[i] = rest[i + 1] | masks[i];

  let best = 0;
  const search = (i: number, used: number): void => {
    best = Math.max(best, popCount(used));
    if (i === masks.length) return;
    if (popCount(used | rest[i]) <= best) return;
    if ((used & masks[i]) === 0) search(i + 1, used | masks[i]);
    search(i + 1, used);
  };

  search(0, 0);
  return best;
}
`,
      },
    ],
  },
  testCases: [
    t('trap', 'Longest word is not part of the answer', ['planet', 'plumb', 'antic', 'or', 'noon', 'dot'], 12),
    t('empty', 'No words', [], 0),
    t('repeat', 'Every word repeats a letter', ['aa', 'bb'], 0),
    t('contain', 'One word contains the others', ['ab', 'cd', 'abcd'], 4),
    t('chain', 'Neighbours overlap', ['abc', 'cde', 'fg'], 5),
    t('all', 'Tie between one long word and two short', ['abcdef', 'abc', 'def'], 6),
    t('mixed', 'Several groups', ['fig', 'jam', 'kelp', 'dusty', 'born', 'wax'], 19),
  ],
  complexity: { bruteForce: 'O(2ⁿ × L) for n words of length L', optimal: 'O(2ⁿ) worst case, O(n) space, often far less with the bound' },
  trace,
};

export default spec;
