import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

type Item = [string, number, number];

interface Input {
  items: Item[];
  maxWeight: number;
  maxSize: number;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Small items first', input: { items: [['tape', 2, 1], ['pens', 2, 1], ['glue', 2, 1], ['drill', 8, 3], ['saw', 8, 4], ['vise', 8, 2]], maxWeight: 10, maxSize: 10 } },
    { label: 'Greedy is one bin over', input: { items: [['a', 5, 1], ['b', 4, 1], ['c', 3, 1], ['d', 3, 1], ['e', 3, 1], ['f', 2, 1]], maxWeight: 10, maxSize: 10 } },
    { label: 'Bulky and oversized', input: { items: [['foam', 1, 8], ['lead', 9, 1], ['tent', 3, 6], ['safe', 40, 5], ['cord', 1, 2]], maxWeight: 10, maxSize: 10 } },
  ],
  validate: ({ items, maxWeight, maxSize }) => {
    if (!Number.isInteger(maxWeight) || !Number.isInteger(maxSize) || maxWeight < 1 || maxSize < 1) return 'Both caps must be positive whole numbers.';
    if (!Array.isArray(items) || items.length < 1 || items.length > 8) return 'Use 1 to 8 items.';
    if (items.some((i) => !Array.isArray(i) || !/^[a-z]{1,8}$/.test(i[0]) || !(i[1] >= 0 && i[2] >= 0 && Number.isInteger(i[1]) && Number.isInteger(i[2])))) return 'Each item is [name, weight, size].';
    return new Set(items.map((i) => i[0])).size === items.length ? null : 'Names must be unique.';
  },
  frames: ({ items, maxWeight, maxSize }) => {
    const frames: Frame[] = [];
    const bulk = ([, w, s]: Item) => Math.max(w * maxSize, s * maxWeight);
    const order = [...items].sort((a, b) => bulk(b) - bulk(a) || (a[0] < b[0] ? -1 : 1));
    const bins: { weight: number; size: number; names: string[] }[] = [];
    const where: Record<string, number> = {};

    const show = (title: string, note: string, code: Frame['code'], at: number, bin: number, tone: Tone, done = false) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            label: 'Items, hardest to place first',
            values: order.map(([n, w, s]) => `${n} ${w}/${s}`),
            tones: Object.fromEntries(order.map((item, i) => [i, i === at ? 'active' : item[0] in where ? 'done' : 'idle'])),
            hideIndex: true,
          },
          {
            kind: 'grid',
            label: `Bins: caps are weight ${maxWeight}, size ${maxSize}`,
            cells: bins.length ? bins.map((b) => [b.weight, b.size, b.names.join(' ')]) : [['', '', '']],
            colLabels: ['weight', 'size', 'items'],
            rowLabels: bins.length ? bins.map((_, i) => `bin ${i}`) : ['none'],
            tones: bin >= 0 ? { [`${bin},0`]: tone, [`${bin},1`]: tone, [`${bin},2`]: tone } : {},
          },
        ],
        vars: { bins: bins.length },
        ...(done ? { result: { ...where } } : {}),
      });
    };

    show('Sort by the tighter share', 'An item is as hard to place as its larger share of either cap. Ties go by name.', { ts: 'const order = [...items].sort((a, b) => bulk(b) - bulk(a) || (a[0] < b[0] ? -1 : 1));', py: 'order = sorted(items, key=lambda item: (-bulk(item), item[0]))' }, -1, -1, 'idle');
    order.forEach(([name, w, s], at) => {
      if (w > maxWeight || s > maxSize) {
        where[name] = -1;
        show(`${name} fits no bin`, 'It breaks a cap even alone. Mark it -1 and do not open a bin for it.', { ts: 'placed[name] = -1;', py: 'placed[name] = -1' }, at, -1, 'bad');
        return;
      }
      let i = 0;
      for (; i < bins.length; i++) {
        const b = bins[i];
        const heavy = b.weight + w > maxWeight;
        const big = b.size + s > maxSize;
        if (!heavy && !big) break;
        show(`${name} does not fit bin ${i}`, `It would break the ${heavy && big ? 'weight and size caps' : heavy ? 'weight cap' : 'size cap'}. Try the next bin.`, { ts: 'let i = bins.findIndex((bin) => bin.fits(weight, size));', py: 'i = next((i for i, bin in enumerate(bins) if bin.fits(weight, size)), len(bins))' }, at, i, 'bad');
      }
      const opened = i === bins.length;
      if (opened) bins.push({ weight: 0, size: 0, names: [] });
      bins[i].weight += w;
      bins[i].size += s;
      bins[i].names.push(name);
      where[name] = i;
      show(
        opened ? `Open bin ${i} for ${name}` : `${name} goes into bin ${i}`,
        opened ? 'No open bin has room under both caps.' : 'The first bin with room on both counts. It is never moved again.',
        { ts: 'bins[i].add(weight, size);', py: 'bins[i].add(weight, size)' },
        at,
        i,
        'active'
      );
    });
    show(`${bins.length} bins used`, 'First fit decreasing is fast and usually close. It does not promise the fewest bins.', { ts: 'return placed;', py: 'return placed' }, -1, -1, 'idle', true);
    return frames;
  },
};

const binPy = `class Bin:
    """One container with a weight cap and a size cap."""

    def __init__(self, max_weight: int, max_size: int):
        self.weight_left = max_weight
        self.size_left = max_size

    def fits(self, weight: int, size: int) -> bool:
        return weight <= self.weight_left and size <= self.size_left

    def add(self, weight: int, size: int) -> None:
        self.weight_left -= weight
        self.size_left -= size
`;

const binTs = `/** One container with a weight cap and a size cap. */
export class Bin {
  constructor(private weightLeft: number, private sizeLeft: number) {}

  fits(weight: number, size: number): boolean {
    return weight <= this.weightLeft && size <= this.sizeLeft;
  }

  add(weight: number, size: number): void {
    this.weightLeft -= weight;
    this.sizeLeft -= size;
  }
}
`;

const t = (id: string, name: string, items: Item[], maxWeight: number, maxSize: number, expected: Record<string, number>) => ({
  id,
  name,
  inputDisplay: `${JSON.stringify(items)}, caps ${maxWeight}/${maxSize}`,
  args: [items, maxWeight, maxSize],
  expected,
});

const spec: CodingSpec = {
  id: 'ai-coding/problem-breakdowns/inventory-packer',
  title: 'Two-cap inventory packer',
  entryFnName: 'packItems',
  defaultLang: 'python',
  starterFiles: {
    python: [
      { path: 'bins.py', content: binPy },
      {
        path: 'solution.py',
        content: `from bins import Bin

def pack_items(items: list, max_weight: int, max_size: int) -> dict:
    """Map each item name to a bin number, or -1 if it fits no bin."""

    def bulk(item):
        _, weight, size = item
        # the larger of weight/max_weight and size/max_size, without fractions
        return max(weight * max_size, size * max_weight)

    order = sorted(items, key=lambda item: (-bulk(item), item[0]))
    bins: list[Bin] = []
    placed = {}
    for name, weight, size in order:
        if weight > max_weight or size > max_size:
            placed[name] = -1
            continue
        i = next((i for i, bin in enumerate(bins) if bin.fits(weight, size)), len(bins))
        if i == len(bins):
            bins.append(Bin(max_weight, max_size))
        bins[i].add(weight, size)
        placed[name] = i
    return placed
`,
      },
    ],
    typescript: [
      { path: 'bins.ts', content: binTs },
      {
        path: 'solution.ts',
        content: `import { Bin } from './bins';

type Item = [string, number, number];

export function packItems(items: Item[], maxWeight: number, maxSize: number): Record<string, number> {
  // the larger of weight/maxWeight and size/maxSize, without fractions
  const bulk = ([, weight, size]: Item) => Math.max(weight * maxSize, size * maxWeight);

  const order = [...items].sort((a, b) => bulk(b) - bulk(a) || (a[0] < b[0] ? -1 : 1));
  const bins: Bin[] = [];
  const placed: Record<string, number> = {};
  for (const [name, weight, size] of order) {
    if (weight > maxWeight || size > maxSize) {
      placed[name] = -1;
      continue;
    }
    let i = bins.findIndex((bin) => bin.fits(weight, size));
    if (i < 0) i = bins.push(new Bin(maxWeight, maxSize)) - 1;
    bins[i].add(weight, size);
    placed[name] = i;
  }
  return placed;
}
`,
      },
    ],
  },
  testCases: [
    t('small-first', 'Small items listed first', [['tape', 2, 1], ['pens', 2, 1], ['glue', 2, 1], ['drill', 8, 3], ['saw', 8, 4], ['vise', 8, 2]], 10, 10, { drill: 0, saw: 1, vise: 2, glue: 0, pens: 1, tape: 2 }),
    t('size', 'Size cap decides', [['foam', 1, 8], ['tent', 1, 6], ['cord', 1, 2]], 10, 10, { foam: 0, tent: 1, cord: 0 }),
    t('weight', 'Weight cap decides', [['lead', 9, 1], ['iron', 9, 1]], 10, 10, { iron: 0, lead: 1 }),
    t('oversize', 'An item that fits nowhere', [['safe', 40, 5], ['cup', 1, 1]], 10, 10, { safe: -1, cup: 0 }),
    t('exact', 'Exact fill', [['x', 5, 5], ['y', 5, 5]], 10, 10, { x: 0, y: 0 }),
    t('empty', 'No items', [], 10, 10, {}),
    t('uneven', 'Caps of different scales', [['box', 60, 1], ['rod', 10, 4], ['bag', 40, 3]], 100, 5, { rod: 0, bag: 1, box: 0 }),
  ],
  complexity: { bruteForce: 'Exponential: try every assignment', optimal: 'O(n log n + n × bins) time, O(n) space (heuristic)' },
  trace,
};

export default spec;
