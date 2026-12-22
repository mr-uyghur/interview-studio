import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  weights: number[];
  limit: number;
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Eight people', input: { weights: [90, 40, 30, 70, 60, 80, 20, 50], limit: 100 } },
    { label: 'Nobody can share', input: { weights: [60, 70, 80], limit: 100 } },
    { label: 'Everyone pairs up', input: { weights: [20, 80, 50, 50, 70, 30], limit: 100 } },
  ],
  validate: ({ weights, limit }) =>
    !Number.isInteger(limit) || limit < 1 || limit > 999
      ? 'The limit must be a whole number from 1 to 999.'
      : !Array.isArray(weights) || weights.length < 1 || weights.length > 12
        ? 'Use 1 to 12 weights.'
        : weights.some((w) => !Number.isInteger(w) || w < 1 || w > limit)
          ? 'Each weight must be a whole number from 1 up to the limit.'
          : null,
  frames: ({ weights, limit }) => {
    const frames: Frame[] = [];
    const sorted = [...weights].sort((a, b) => a - b);
    const boarded: number[] = [];
    const loads: string[] = [];
    let light = 0;
    let heavy = sorted.length - 1;
    let rafts = 0;

    const show = (title: string, note: string, code: Frame['code'], values: number[], done = false) => {
      const live = !done && light <= heavy;
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            as: 'bars',
            label: 'People by weight',
            values: [...values],
            tones: toneMap(boarded, 'done', live && values === sorted ? [light] : [], 'compare', live && values === sorted ? [heavy] : [], 'active'),
            pointers: live && values === sorted ? [{ name: 'light', index: light, tone: 'compare' }, { name: 'heavy', index: heavy }] : [],
          },
          { kind: 'stack', label: 'Rafts launched', items: loads.map((value, i) => ({ value, tone: 'done' as const, id: String(i) })) },
        ],
        vars: { limit, rafts },
        ...(done ? { result: rafts } : {}),
      });
    };

    show('People arrive in any order', `Each raft takes at most two people and at most ${limit} in weight. We want the fewest rafts.`, { ts: 'let rafts = 0;', py: 'rafts = 0' }, weights);
    show('Sort by weight', 'Now the hardest person to seat is on the right, and the easiest partner is on the left.', { ts: 'const sorted = [...weights].sort((a, b) => a - b);', py: 'ordered = sorted(weights)' }, sorted);
    while (light <= heavy) {
      const h = sorted[heavy];
      const l = sorted[light];
      const share = light < heavy && l + h <= limit;
      rafts++;
      boarded.push(heavy);
      if (share) {
        boarded.push(light);
        loads.push(`${h} + ${l}`);
        light++;
      } else {
        loads.push(`${h}`);
      }
      heavy--;
      show(
        share ? `${h} and ${l} share a raft` : `${h} goes alone`,
        share
          ? `${l} + ${h} = ${l + h} fits. Giving the lightest person to the heaviest never costs a raft.`
          : boarded.length === sorted.length && l === h && light > heavy
            ? 'Only one person is left.'
            : `Even the lightest, ${l}, makes ${l + h}. Nobody can join, so this raft has one seat empty for certain.`,
        share ? { ts: 'light++;', py: 'light += 1' } : { ts: 'heavy--;', py: 'heavy -= 1' },
        sorted
      );
    }
    show(`${rafts} rafts`, 'Every launch was forced or could be swapped into a best plan, so no plan uses fewer.', { ts: 'return rafts;', py: 'return rafts' }, sorted, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/greedy/overview',
  title: 'Rescue Rafts',
  entryFnName: 'minRafts',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def min_rafts(weights: list[int], limit: int) -> int:
    """Fewest rafts when each holds at most two people and limit weight."""
    ordered = sorted(weights)
    light, heavy = 0, len(ordered) - 1
    rafts = 0

    while light <= heavy:
        if light < heavy and ordered[light] + ordered[heavy] <= limit:
            light += 1
        heavy -= 1
        rafts += 1

    return rafts
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function minRafts(weights: number[], limit: number): number {
  const sorted = [...weights].sort((a, b) => a - b);
  let light = 0;
  let heavy = sorted.length - 1;
  let rafts = 0;

  while (light <= heavy) {
    if (light < heavy && sorted[light] + sorted[heavy] <= limit) {
      light++;
    }
    heavy--;
    rafts++;
  }

  return rafts;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'eight', name: 'Eight people', inputDisplay: '[90,40,30,70,60,80,20,50], limit 100', args: [[90, 40, 30, 70, 60, 80, 20, 50], 100], expected: 5 },
    { id: 'one', name: 'One person', inputDisplay: '[40], limit 50', args: [[40], 50], expected: 1 },
    { id: 'none', name: 'Nobody can share', inputDisplay: '[60,70,80], limit 100', args: [[60, 70, 80], 100], expected: 3 },
    { id: 'all', name: 'Everyone pairs up', inputDisplay: '[20,80,50,50,70,30], limit 100', args: [[20, 80, 50, 50, 70, 30], 100], expected: 3 },
    { id: 'two-seats', name: 'Only two seats', inputDisplay: '[10,10,10,10,10], limit 100', args: [[10, 10, 10, 10, 10], 100], expected: 3 },
    { id: 'equal', name: 'Exactly at the limit', inputDisplay: '[50,50], limit 100', args: [[50, 50], 100], expected: 1 },
  ],
  complexity: { bruteForce: 'exponential: try every way to pair people', optimal: 'O(n log n) time, O(n) space' },
  trace,
};

export default spec;
