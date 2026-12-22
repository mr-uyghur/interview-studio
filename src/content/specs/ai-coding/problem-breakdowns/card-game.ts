import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  cards: number[];
  target: number;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Greedy gets stuck', input: { cards: [6, 8, 5, 2, 6, 9, 3, 4, 2], target: 15 } },
    { label: 'All fives', input: { cards: [5, 5, 5, 5, 5, 5], target: 15 } },
    { label: 'Nothing adds up', input: { cards: [9, 9, 9, 9], target: 15 } },
  ],
  validate: ({ cards, target }) =>
    !Array.isArray(cards) || cards.length < 1 || cards.length > 12
      ? 'Use 1 to 12 cards.'
      : cards.some((c) => !Number.isInteger(c) || c < 1 || c > 12)
        ? 'Card values must be whole numbers from 1 to 12.'
        : !Number.isInteger(target) || target < 3 || target > 36
          ? 'Use a target from 3 to 36.'
          : null,
  frames: ({ cards, target }) => {
    const frames: Frame[] = [];
    const top = Math.max(...cards);
    const count: number[] = new Array(top + 1).fill(0);
    for (const card of cards) count[card]++;
    const taken: string[] = [];
    let best = 0;

    const show = (title: string, note: string, code: Frame['code'], made: number, done = false) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'map',
            label: 'Value → copies left',
            entries: count.map((n, v) => ({ key: v, value: n, tone: n ? ('idle' as const) : ('mute' as const) })).filter((e) => cards.includes(e.key)),
          },
          { kind: 'stack', label: 'Triples on this path', items: taken.map((value) => ({ value, tone: 'done' as const })) },
        ],
        vars: { made, best },
        ...(done ? { result: best } : {}),
      });
    };

    const search = (left: number, made: number) => {
      if (made > best) {
        best = made;
        show(`New best: ${best}`, `This path has cleared ${best} ${best === 1 ? 'triple' : 'triples'}. Remember it before looking further.`, { ts: 'best = Math.max(best, made);', py: 'best = max(best, made)' }, made);
      }
      if (made + Math.floor(left / 3) <= best) {
        if (left >= 3) show('Prune this branch', `${left} cards allow at most ${Math.floor(left / 3)} more, which cannot beat ${best}.`, { ts: 'if (made + Math.floor(left / 3) <= best) return;', py: 'if made + left // 3 <= best:' }, made);
        return;
      }
      let v = 0;
      while (count[v] === 0) v++;
      for (let b = v; b <= top; b++) {
        const c = target - v - b;
        if (c < b) break;
        if (c > top) continue;
        count[v]--;
        count[b]--;
        count[c]--;
        if (Math.min(count[v], count[b], count[c]) >= 0) {
          taken.push(`${v} + ${b} + ${c}`);
          show(`Take ${v} + ${b} + ${c}`, `${v} is the smallest value left, so try each triple that uses it.`, { ts: 'if (Math.min(count[v], count[b], count[c]) >= 0) search(left - 3, made + 1);', py: 'search(left - 3, made + 1)' }, made + 1);
          search(left - 3, made + 1);
          taken.pop();
        }
        count[v]++;
        count[b]++;
        count[c]++;
      }
      count[v]--;
      show(`Set one ${v} aside`, `The other choice for this ${v}: it is never used. Without this branch the search can miss the best answer.`, { ts: 'search(left - 1, made);', py: 'search(left - 1, made)' }, made);
      search(left - 1, made);
      count[v]++;
    };

    show('Count the values', 'Which card you pick does not matter, only its value. So the state is a count per value.', { ts: 'let best = 0;', py: 'best = 0' }, 0);
    search(cards.length, 0);
    show(`Best is ${best}`, 'Every choice was either explored or shown to be unable to win.', { ts: 'return best;', py: 'return best' }, best, true);
    return frames;
  },
};

const cardsPy = `def histogram(cards: list) -> list:
    """count[v] is the number of cards with value v."""
    count = [0] * (max(cards, default=0) + 1)
    for card in cards:
        count[card] += 1
    return count
`;

const cardsTs = `/** count[v] is the number of cards with value v. */
export function histogram(cards: number[]): number[] {
  const count: number[] = new Array(Math.max(0, ...cards) + 1).fill(0);
  for (const card of cards) count[card]++;
  return count;
}
`;

const t = (id: string, name: string, cards: number[], target: number, expected: number) => ({
  id,
  name,
  inputDisplay: `${JSON.stringify(cards)}, target ${target}`,
  args: [cards, target],
  expected,
});

const spec: CodingSpec = {
  id: 'ai-coding/problem-breakdowns/card-game',
  title: 'Most triples that hit the target',
  entryFnName: 'maxTriples',
  defaultLang: 'python',
  starterFiles: {
    python: [
      { path: 'cards.py', content: cardsPy },
      {
        path: 'solution.py',
        content: `from cards import histogram

def max_triples(cards: list[int], target: int) -> int:
    """Most disjoint groups of three cards that each add up to target."""
    count = histogram(cards)
    top = len(count) - 1
    best = 0

    def search(left: int, made: int) -> None:
        nonlocal best
        best = max(best, made)
        if made + left // 3 <= best:
            return

        v = next(i for i in range(top + 1) if count[i])
        for b in range(v, top + 1):
            c = target - v - b
            if c < b:
                break
            if c > top:
                continue
            count[v] -= 1
            count[b] -= 1
            count[c] -= 1
            if min(count[v], count[b], count[c]) >= 0:
                search(left - 3, made + 1)
            count[v] += 1
            count[b] += 1
            count[c] += 1

        count[v] -= 1
        search(left - 1, made)
        count[v] += 1

    search(len(cards), 0)
    return best
`,
      },
    ],
    typescript: [
      { path: 'cards.ts', content: cardsTs },
      {
        path: 'solution.ts',
        content: `import { histogram } from './cards';

export function maxTriples(cards: number[], target: number): number {
  const count = histogram(cards);
  const top = count.length - 1;
  let best = 0;

  const search = (left: number, made: number): void => {
    best = Math.max(best, made);
    if (made + Math.floor(left / 3) <= best) return;

    let v = 0;
    while (count[v] === 0) v++;
    for (let b = v; b <= top; b++) {
      const c = target - v - b;
      if (c < b) break;
      if (c > top) continue;
      count[v]--;
      count[b]--;
      count[c]--;
      if (Math.min(count[v], count[b], count[c]) >= 0) search(left - 3, made + 1);
      count[v]++;
      count[b]++;
      count[c]++;
    }

    count[v]--;
    search(left - 1, made);
    count[v]++;
  };

  search(cards.length, 0);
  return best;
}
`,
      },
    ],
  },
  testCases: [
    t('stuck', 'Greedy would stop at one', [6, 8, 5, 2, 6, 9, 3, 4, 2], 15, 3),
    t('fives', 'Six equal cards', [5, 5, 5, 5, 5, 5], 15, 2),
    t('short', 'Fewer than three cards', [1, 2], 15, 0),
    t('none', 'Nothing adds up', [9, 9, 9, 9], 15, 0),
    t('copies', 'Only as many as the copies allow', [1, 1, 1, 2, 2, 2], 5, 1),
    t('one-of', 'One triple, one spare', [3, 3, 3, 3], 9, 1),
    t('mixed', 'Nine mixed cards', [4, 5, 6, 1, 5, 9, 2, 4, 9], 15, 3),
  ],
  complexity: { bruteForce: 'Exponential over card positions', optimal: 'Exponential worst case over value counts, fast for small boards' },
  trace,
};

export default spec;
