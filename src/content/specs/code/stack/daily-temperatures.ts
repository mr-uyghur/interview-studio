import type { CodingSpec } from '@/content/specs/types';
import { toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  temps: number[];
}

const trace: AlgoTrace<Input> = {
  presets: [
    { label: "A cold snap", input: {"temps": [64, 61, 58, 66, 63, 70, 68]} },
    { label: "Cooling all week", input: {"temps": [80, 75, 71, 69]} },
    { label: "Repeated values", input: {"temps": [55, 55, 55, 56]} },
  ],
  validate: ({ temps }) =>
    !Array.isArray(temps) || temps.length < 1 || temps.length > 10 || temps.some((t) => !Number.isInteger(t) || t < -99 || t > 150)
      ? 'Use 1 to 10 whole temperatures.'
      : null,
  frames: ({ temps }) => {
    const frames: Frame[] = [];
    const wait: number[] = temps.map(() => 0);
    const stack: number[] = [];

    const show = (title: string, note: string, code: Frame['code'], at: number, solved: number | null = null, done = false) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'array',
            as: 'bars',
            label: 'temps',
            values: temps,
            tones: done ? {} : toneMap(stack, 'alt', solved === null ? [] : [solved], 'done', at >= 0 ? [at] : [], 'active'),
            windows: solved === null ? [] : [{ from: solved, to: at, label: `${at - solved} day${at - solved === 1 ? '' : 's'}`, tone: 'done' }],
          },
          { kind: 'stack', label: 'waiting for warmth (day: temp)', items: stack.map((d) => ({ value: `${d}: ${temps[d]}°`, id: `d${d}`, tone: 'alt' })) },
          { kind: 'array', label: 'wait', values: [...wait], tones: toneMap(solved === null ? [] : [solved], 'done') },
        ],
        ...(done ? { result: [...wait] } : {}),
      });
    };

    show('Assume no day ever warms up', 'Fill the answer with 0. Days that never find a warmer one need no more work.', { ts: 'const wait: number[] = temps.map(() => 0);', py: 'wait = [0] * len(temps)' }, -1);
    temps.forEach((temp, i) => {
      while (stack.length && temp > temps[stack[stack.length - 1]]) {
        const day = stack.pop()!;
        wait[day] = i - day;
        show(`${temp}° beats ${temps[day]}°: day ${day} waited ${i - day}`, 'Today is the first warmer day for it. The stack stored the index, so the distance is a subtraction.', { ts: 'wait[day] = i - day;', py: 'wait[day] = i - day' }, i, day);
      }
      stack.push(i);
      show(`Day ${i} (${temp}°) starts waiting`, stack.length > 1 ? 'It is no warmer than the day below it, so it cannot solve that day or any older one.' : 'It is the only day waiting.', { ts: 'stack.push(i);', py: 'stack.append(i)' }, i);
    });
    show('The rest keep 0', 'Whatever is still on the stack never saw a warmer day.', { ts: 'return wait;', py: 'return wait' }, -1, null, true);
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/stack/daily-temperatures',
  title: 'Daily Temperatures',
  entryFnName: 'dailyTemperatures',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def daily_temperatures(temps: list[int]) -> list[int]:
    """Days until a warmer temperature, or 0 if there is none."""
    wait = [0] * len(temps)
    stack = []  # days with no warmer day yet

    for i, temp in enumerate(temps):
        while stack and temp > temps[stack[-1]]:
            day = stack.pop()
            wait[day] = i - day
        stack.append(i)

    return wait
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function dailyTemperatures(temps: number[]): number[] {
  const wait: number[] = temps.map(() => 0);
  const stack: number[] = []; // days with no warmer day yet

  for (let i = 0; i < temps.length; i++) {
    while (stack.length > 0 && temps[i] > temps[stack[stack.length - 1]]) {
      const day = stack.pop()!;
      wait[day] = i - day;
    }
    stack.push(i);
  }

  return wait;
}
`,
      },
    ],
  },
  testCases: [
    { id: "snap", name: "A cold snap", inputDisplay: "[64,61,58,66,63,70,68]", args: [[64, 61, 58, 66, 63, 70, 68]], expected: [3, 2, 1, 2, 1, 0, 0] },
    { id: "cool", name: "Cooling all week", inputDisplay: "[80,75,71,69]", args: [[80, 75, 71, 69]], expected: [0, 0, 0, 0] },
    { id: "same", name: "Equal is not warmer", inputDisplay: "[55,55,55,56]", args: [[55, 55, 55, 56]], expected: [3, 2, 1, 0] },
    { id: "one", name: "One day", inputDisplay: "[42]", args: [[42]], expected: [0] },
    { id: "up", name: "Warming daily", inputDisplay: "[1,2,3]", args: [[1, 2, 3]], expected: [1, 1, 0] },
    { id: "neg", name: "Below zero", inputDisplay: "[-5,-9,-2]", args: [[-5, -9, -2]], expected: [2, 1, 0] },
  ],
  complexity: { bruteForce: 'O(n²) time, O(1) extra space', optimal: 'O(n) time, O(n) space' },
  trace,
};

export default spec;
