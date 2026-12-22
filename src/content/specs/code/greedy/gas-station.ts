import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  gas: number[];
  cost: number[];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Two false starts', input: { gas: [4, 1, 2, 6, 3, 5], cost: [3, 4, 5, 2, 4, 2] } },
    { label: 'Not enough fuel', input: { gas: [2, 3, 1], cost: [3, 3, 2] } },
    { label: 'Start at the last pump', input: { gas: [1, 2, 7], cost: [3, 4, 2] } },
  ],
  validate: ({ gas, cost }) =>
    !Array.isArray(gas) || !Array.isArray(cost) || gas.length < 1 || gas.length > 12 || gas.length !== cost.length
      ? 'gas and cost need the same length, from 1 to 12.'
      : [...gas, ...cost].some((n) => !Number.isInteger(n) || n < 0 || n > 99)
        ? 'Values must be whole numbers from 0 to 99.'
        : null,
  frames: ({ gas, cost }) => {
    const frames: Frame[] = [];
    const net = gas.map((g, i) => g - cost[i]);
    const total = net.reduce((a, b) => a + b, 0);
    let start = 0;
    let tank = 0;

    const show = (title: string, note: string, code: Frame['code'], i: number | null, bad = false, result?: number) => {
      const done = result !== undefined;
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            label: 'Fuel gained minus fuel burned on each leg',
            values: net,
            tones: done
              ? toneMap(range(0, net.length - 1), 'mute', result >= 0 ? [result] : [], 'done')
              : toneMap(range(0, start - 1), 'mute', i === null ? [] : range(start, i), bad ? 'bad' : 'compare'),
            pointers: done
              ? result >= 0 ? [{ name: 'answer', index: result, tone: 'done' }] : []
              : [
                  ...(start < net.length ? [{ name: 'start', index: start, tone: 'done' as const }] : []),
                  ...(i === null ? [] : [{ name: 'i', index: i }]),
                ],
          },
        ],
        vars: { total, tank },
        ...(done ? { result } : {}),
      });
    };

    show(
      total >= 0 ? `The whole loop gains ${total}` : `The whole loop loses ${-total}`,
      total >= 0 ? 'There is enough fuel overall, so some start works. Find it.' : 'All stations together give less than the trip burns. No start can fix that.',
      { ts: 'if (total < 0) return -1;', py: 'if sum(gas) < sum(cost):' },
      null
    );
    if (total < 0) {
      show('Simulating cannot help', `Every lap drives all the legs, so every lap ends ${-total} short, wherever it begins.`, { ts: 'if (total < 0) return -1;', py: 'if sum(gas) < sum(cost):' }, null);
      show('No start exists', 'Return -1.', { ts: 'if (total < 0) return -1;', py: 'return -1' }, null, true, -1);
      return frames;
    }
    for (let i = 0; i < net.length; i++) {
      tank += net[i];
      const dry = tank < 0;
      show(
        dry ? `Ran dry after station ${i}` : `Leg ${i} done, ${tank} left`,
        dry
          ? `The tank is ${tank}. Starting anywhere from ${start} to ${i} fails at or before this same leg.`
          : `Driving from station ${start}, the tank has not gone below zero.`,
        { ts: 'tank += gas[i] - cost[i];', py: 'tank += gas[i] - cost[i]' },
        i,
        dry
      );
      if (dry) {
        start = i + 1;
        tank = 0;
        show(
          `Restart at station ${start}`,
          'Skip the whole failed stretch at once and begin again with an empty tank.',
          { ts: 'start = i + 1;', py: 'start = i + 1' },
          null
        );
      }
    }
    show(`Start at station ${start}`, 'This stretch never ran dry, and the total is not negative, so the fuel saved covers the skipped stations too.', { ts: 'return start;', py: 'return start' }, null, false, start);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/greedy/gas-station',
  title: 'Gas Station',
  entryFnName: 'canCompleteCircuit',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def can_complete_circuit(gas: list[int], cost: list[int]) -> int:
    """Station from which a full lap is possible, or -1."""
    if sum(gas) < sum(cost):
        return -1

    start = 0
    tank = 0

    for i in range(len(gas)):
        tank += gas[i] - cost[i]
        if tank < 0:
            start = i + 1
            tank = 0

    return start
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function canCompleteCircuit(gas: number[], cost: number[]): number {
  const total = gas.reduce((sum, g, i) => sum + g - cost[i], 0);
  if (total < 0) return -1;

  let start = 0;
  let tank = 0;

  for (let i = 0; i < gas.length; i++) {
    tank += gas[i] - cost[i];
    if (tank < 0) {
      start = i + 1;
      tank = 0;
    }
  }

  return start;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'two', name: 'Two false starts', inputDisplay: 'gas [4,1,2,6,3,5], cost [3,4,5,2,4,2]', args: [[4, 1, 2, 6, 3, 5], [3, 4, 5, 2, 4, 2]], expected: 3 },
    { id: 'short', name: 'Not enough fuel', inputDisplay: 'gas [2,3,1], cost [3,3,2]', args: [[2, 3, 1], [3, 3, 2]], expected: -1 },
    { id: 'last', name: 'Start at the last pump', inputDisplay: 'gas [1,2,7], cost [3,4,2]', args: [[1, 2, 7], [3, 4, 2]], expected: 2 },
    { id: 'one', name: 'One station, just enough', inputDisplay: 'gas [3], cost [3]', args: [[3], [3]], expected: 0 },
    { id: 'one-short', name: 'One station, too little', inputDisplay: 'gas [1], cost [2]', args: [[1], [2]], expected: -1 },
    { id: 'exact', name: 'Total exactly zero', inputDisplay: 'gas [1,4,2], cost [3,2,2]', args: [[1, 4, 2], [3, 2, 2]], expected: 1 },
  ],
  complexity: { bruteForce: 'O(n²) time, O(1) space', optimal: 'O(n) time, O(1) space' },
  trace,
};

export default spec;
