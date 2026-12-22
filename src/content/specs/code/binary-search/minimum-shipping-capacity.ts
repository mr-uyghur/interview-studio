import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  quantities: number[];
  weights: number[];
  maxBoxes: number;
  maxWeightPerBox: number;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Three products', input: { quantities: [9, 14, 6], weights: [4, 2, 5], maxBoxes: 8, maxWeightPerBox: 20 } },
    { label: 'Too few boxes', input: { quantities: [9, 14, 6], weights: [4, 2, 5], maxBoxes: 5, maxWeightPerBox: 20 } },
    { label: 'Item too heavy', input: { quantities: [4, 3], weights: [2, 30], maxBoxes: 10, maxWeightPerBox: 20 } },
  ],
  validate: ({ quantities, weights, maxBoxes, maxWeightPerBox }) => {
    const ok = (list: number[], top: number) => Array.isArray(list) && list.length >= 1 && list.length <= 5 && list.every((v) => Number.isInteger(v) && v >= 1 && v <= top);
    if (!ok(quantities, 16)) return 'Use 1 to 5 quantities from 1 to 16.';
    if (!ok(weights, 99) || weights.length !== quantities.length) return 'Give one weight from 1 to 99 per product.';
    return Number.isInteger(maxBoxes) && maxBoxes >= 1 && Number.isInteger(maxWeightPerBox) && maxWeightPerBox >= 1
      ? null
      : 'Box count and weight limit must be positive whole numbers.';
  },
  frames: ({ quantities, weights, maxBoxes, maxWeightPerBox }) => {
    const frames: Frame[] = [];
    const byWeight = weights.map((w) => Math.floor(maxWeightPerBox / w));
    const max = Math.max(...quantities);
    let left = 1;
    let right = max;
    const boxesFor = (capacity: number) =>
      quantities.map((q, i) => Math.ceil(q / Math.min(capacity, byWeight[i])));

    const show = (title: string, note: string, code: Frame['code'], mid: number | null, result?: number) => {
      const usable = mid !== null && !byWeight.includes(0);
      const boxes = usable ? boxesFor(mid) : null;
      const answer = result !== undefined && result > 0 ? [result - 1] : [];
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            label: 'Box capacity in items',
            values: range(1, max),
            hideIndex: true,
            tones:
              result !== undefined
                ? toneMap(range(0, max - 1), 'mute', answer, 'done')
                : toneMap(range(0, left - 2), 'bad', range(right, max - 1), 'mute', [right - 1], 'alt', mid === null ? [] : [mid - 1], 'compare'),
            pointers: result !== undefined ? [] : [{ name: 'left', index: left - 1 }, { name: 'right', index: right - 1 }],
          },
          {
            kind: 'grid',
            label: mid === null ? 'Products' : `Products at capacity ${mid}`,
            colLabels: ['items', 'kg each', 'weight allows', 'per box', 'boxes'],
            cells: quantities.map((q, i) => [q, weights[i], byWeight[i], boxes ? Math.min(mid as number, byWeight[i]) : '·', boxes ? boxes[i] : '·']),
          },
        ],
        vars: { left, right, ...(boxes ? { boxes: boxes.reduce((s, x) => s + x, 0), limit: maxBoxes } : {}) },
        ...(result !== undefined ? { result } : {}),
      });
    };

    show('Weight caps each product first', `A box takes at most ${maxWeightPerBox} kg, so each product has its own item limit, whatever the capacity.`, { ts: 'const byWeight = weights.map((w) => Math.floor(maxWeightPerBox / w));', py: 'by_weight = [max_weight_per_box // w for w in weights]' }, null);
    if (byWeight.includes(0)) {
      show('A weight limit of 0 appears', 'Zero items of that product fit in a box. Check for this before dividing by it.', { ts: 'if (byWeight.includes(0)) return -1;', py: 'if 0 in by_weight:' }, null);
      show('One item is too heavy for any box', 'No capacity can ship it. Return -1.', { ts: 'if (byWeight.includes(0)) return -1;', py: 'return -1' }, null, -1);
      return frames;
    }
    const best = boxesFor(max).reduce((s, x) => s + x, 0);
    show(`Test the largest capacity, ${max}, first`, 'At this size only weight limits a box. If even this needs too many boxes, nothing works.', { ts: 'if (boxesNeeded(right) > maxBoxes) return -1;', py: 'if boxes_needed(right) > max_boxes:' }, max);
    if (best > maxBoxes) {
      show(`${best} boxes, but only ${maxBoxes} allowed`, 'Weight alone forces too many boxes. Return -1.', { ts: 'if (boxesNeeded(right) > maxBoxes) return -1;', py: 'return -1@@2' }, max, -1);
      return frames;
    }
    while (left < right) {
      const mid = Math.floor((left + right) / 2);
      const total = boxesFor(mid).reduce((s, x) => s + x, 0);
      show(`Try capacity ${mid}`, 'Each product packs separately, so round each one up before adding.', { ts: 'total += Math.ceil(quantities[i] / Math.min(capacity, byWeight[i]));', py: 'total += (quantity + per_box - 1) // per_box' }, mid);
      if (total > maxBoxes) {
        left = mid + 1;
        show(`${total} boxes is over the limit of ${maxBoxes}`, `Smaller boxes never help, so every capacity up to ${mid} is out.`, { ts: 'left = mid + 1;', py: 'left = mid + 1' }, mid);
      } else {
        right = mid;
        show(`${total} boxes fits`, `Keep ${mid} as a candidate and look for something smaller.`, { ts: 'right = mid;', py: 'right = mid' }, mid);
      }
    }
    show(`Smallest capacity that works: ${left}`, 'Every smaller capacity was shown to need too many boxes.', { ts: 'return left;', py: 'return left' }, left, left);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/binary-search/minimum-shipping-capacity',
  title: 'Minimum Shipping Capacity',
  entryFnName: 'minBoxCapacity',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def min_box_capacity(quantities: list[int], weights: list[int], max_boxes: int, max_weight_per_box: int) -> int:
    """Smallest items-per-box limit that ships everything, or -1."""
    by_weight = [max_weight_per_box // w for w in weights]
    if 0 in by_weight:
        return -1

    def boxes_needed(capacity: int) -> int:
        total = 0
        for quantity, limit in zip(quantities, by_weight):
            per_box = min(capacity, limit)
            total += (quantity + per_box - 1) // per_box
        return total

    left, right = 1, max(quantities)
    if boxes_needed(right) > max_boxes:
        return -1

    while left < right:
        mid = (left + right) // 2
        if boxes_needed(mid) > max_boxes:
            left = mid + 1
        else:
            right = mid

    return left
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function minBoxCapacity(
  quantities: number[],
  weights: number[],
  maxBoxes: number,
  maxWeightPerBox: number
): number {
  const byWeight = weights.map((w) => Math.floor(maxWeightPerBox / w));
  if (byWeight.includes(0)) return -1;

  const boxesNeeded = (capacity: number): number => {
    let total = 0;
    for (let i = 0; i < quantities.length; i++) {
      total += Math.ceil(quantities[i] / Math.min(capacity, byWeight[i]));
    }
    return total;
  };

  let left = 1;
  let right = Math.max(...quantities);
  if (boxesNeeded(right) > maxBoxes) return -1;

  while (left < right) {
    const mid = Math.floor((left + right) / 2);
    if (boxesNeeded(mid) > maxBoxes) {
      left = mid + 1;
    } else {
      right = mid;
    }
  }

  return left;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'three', name: 'Three products', inputDisplay: '[9,14,6], [4,2,5], 8, 20', args: [[9, 14, 6], [4, 2, 5], 8, 20], expected: 5 },
    { id: 'few', name: 'Too few boxes', inputDisplay: '[9,14,6], [4,2,5], 5, 20', args: [[9, 14, 6], [4, 2, 5], 5, 20], expected: -1 },
    { id: 'heavy', name: 'Item too heavy', inputDisplay: '[4,3], [2,30], 10, 20', args: [[4, 3], [2, 30], 10, 20], expected: -1 },
    { id: 'one', name: 'Single item', inputDisplay: '[1], [1], 1, 1', args: [[1], [1], 1, 1], expected: 1 },
    { id: 'roomy', name: 'Boxes to spare', inputDisplay: '[3,2], [1,1], 100, 50', args: [[3, 2], [1, 1], 100, 50], expected: 1 },
    { id: 'exact', name: 'One box per product', inputDisplay: '[7,12], [1,1], 2, 40', args: [[7, 12], [1, 1], 2, 40], expected: 12 },
  ],
  complexity: { bruteForce: 'O(n · m) time, O(n) space, m = largest quantity', optimal: 'O(n log m) time, O(n) space' },
  trace,
};

export default spec;
