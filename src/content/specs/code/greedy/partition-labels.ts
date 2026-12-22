import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  s: string;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Several pieces', input: { s: 'mnmonopqprs' } },
    { label: 'No cut possible', input: { s: 'kayak' } },
    { label: 'All different', input: { s: 'cut' } },
  ],
  validate: ({ s }) => (typeof s !== 'string' || !/^[a-z]{1,16}$/.test(s) ? 'Use 1 to 16 lowercase letters.' : null),
  frames: ({ s }) => {
    const frames: Frame[] = [];
    const chars = [...s];
    const last: Record<string, number> = {};
    const sizes: number[] = [];
    let start = 0;
    let end = 0;

    const show = (title: string, note: string, code: Frame['code'], i: number | null, done = false) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            label: 's',
            values: chars,
            tones: toneMap(range(0, start - 1), 'done', i === null ? [] : [end], 'compare', i === null ? [] : [i], 'active'),
            pointers: i === null ? [] : [{ name: 'i', index: i }],
            windows: i === null ? [] : [{ from: start, to: end, label: 'open piece' }],
          },
          {
            kind: 'map',
            label: 'Last position of each letter',
            entries: Object.entries(last).map(([key, value]) => ({ key, value, tone: i !== null && key === chars[i] ? ('active' as const) : undefined })),
          },
          { kind: 'text', label: 'Piece sizes', value: `[${sizes.join(', ')}]` },
        ],
        vars: { start, end },
        ...(done ? { result: [...sizes] } : {}),
      });
    };

    chars.forEach((c, i) => {
      last[c] = i;
    });
    show('Note where each letter ends', 'One pass records the last position of every letter. A piece holding a letter must stretch at least that far.', { ts: 'chars.forEach((c, i) => last.set(c, i));', py: 'last = {c: i for i, c in enumerate(s)}' }, null);
    for (let i = 0; i < chars.length; i++) {
      const c = chars[i];
      const before = end;
      end = Math.max(end, last[c]);
      show(
        end > before ? `"${c}" pushes the end to ${end}` : `"${c}" fits inside`,
        end > before
          ? `"${c}" appears again at ${last[c]}, so the open piece cannot close before there.`
          : `The last "${c}" is at ${last[c]}, no further than the current end ${end}.`,
        { ts: 'end = Math.max(end, last.get(s[i])!);', py: 'end = max(end, last[c])' },
        i
      );
      if (i === end) {
        sizes.push(end - start + 1);
        show(
          `Cut after position ${i}`,
          'No letter in this piece appears again, so cutting here is legal. Taking it now loses no later cut.',
          { ts: 'sizes.push(end - start + 1);', py: 'sizes.append(end - start + 1)' },
          i
        );
        start = i + 1;
      }
    }
    show(`${sizes.length} piece${sizes.length > 1 ? 's' : ''}`, 'We cut at every legal position, so no split has more pieces.', { ts: 'return sizes;', py: 'return sizes' }, null, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/greedy/partition-labels',
  title: 'Partition Labels',
  entryFnName: 'partitionLabels',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def partition_labels(s: str) -> list[int]:
    """Sizes of the most pieces such that no letter is in two pieces."""
    last = {c: i for i, c in enumerate(s)}
    sizes = []
    start = end = 0

    for i, c in enumerate(s):
        end = max(end, last[c])
        if i == end:
            sizes.append(end - start + 1)
            start = i + 1

    return sizes
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function partitionLabels(s: string): number[] {
  const last = new Map<string, number>();
  const chars = [...s];
  chars.forEach((c, i) => last.set(c, i));

  const sizes: number[] = [];
  let start = 0;
  let end = 0;

  for (let i = 0; i < s.length; i++) {
    end = Math.max(end, last.get(s[i])!);
    if (i === end) {
      sizes.push(end - start + 1);
      start = i + 1;
    }
  }

  return sizes;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'several', name: 'Several pieces', inputDisplay: '"mnmonopqprs"', args: ['mnmonopqprs'], expected: [6, 3, 1, 1] },
    { id: 'one', name: 'A single letter', inputDisplay: '"a"', args: ['a'], expected: [1] },
    { id: 'whole', name: 'No cut possible', inputDisplay: '"kayak"', args: ['kayak'], expected: [5] },
    { id: 'distinct', name: 'All different', inputDisplay: '"cut"', args: ['cut'], expected: [1, 1, 1] },
    { id: 'repeat', name: 'Runs of one letter', inputDisplay: '"aaabbc"', args: ['aaabbc'], expected: [3, 2, 1] },
    { id: 'chain', name: 'Chain of overlaps', inputDisplay: '"abacbc"', args: ['abacbc'], expected: [6] },
  ],
  complexity: { bruteForce: 'O(n²) time, O(1) space', optimal: 'O(n) time, O(1) space' },
  trace,
};

export default spec;
