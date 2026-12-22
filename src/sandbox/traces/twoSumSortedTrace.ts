import type { TraceGenerator, TraceHighlight, TraceStep } from '../types';

export interface TwoSumSortedInput {
  nums: number[];
  target: number;
}

function parseInputRaw(raw: string): TwoSumSortedInput {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error('Enter JSON like {"nums":[2,7,11,15],"target":9} or "[2,7,11,15], 9".');
  }

  if (trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed) as { nums?: unknown; target?: unknown };
    if (!Array.isArray(parsed.nums) || typeof parsed.target !== 'number') {
      throw new Error('JSON must contain numeric "nums" array and numeric "target".');
    }
    return { nums: parsed.nums.map(Number), target: Number(parsed.target) };
  }

  const pipeOrBracket = trimmed.match(/^(\[[^\]]*\])\s*[,;|]\s*(-?\d+(?:\.\d+)?)$/);
  if (pipeOrBracket) {
    const nums = JSON.parse(pipeOrBracket[1]) as unknown[];
    const target = Number(pipeOrBracket[2]);
    return { nums: nums.map(Number), target };
  }

  throw new Error('Use format "[2, 7, 11, 15], 9" or {"nums":[2,7,11,15],"target":9}.');
}

interface SourceLine {
  ts: number;
  py: number;
}

/** 1-based lines in a spec's `solution` starter file to highlight for each kind of step. */
export type TwoSumLineMap = Record<
  'init' | 'match' | 'advanceLeft' | 'retreatRight' | 'noPair',
  SourceLine
>;

/** Lines in specs/code/two-pointers/overview.ts. */
const OVERVIEW_LINES: TwoSumLineMap = {
  init: { ts: 8, py: 11 },
  match: { ts: 14, py: 16 },
  advanceLeft: { ts: 17, py: 18 },
  retreatRight: { ts: 19, py: 20 },
  noPair: { ts: 23, py: 22 },
};

export function generateTwoSumSteps(
  { nums, target }: TwoSumSortedInput,
  lines: TwoSumLineMap
): TraceStep[] {
  const steps: TraceStep[] = [];
  const n = nums.length;
  const totalPairs = (n * (n - 1)) / 2;
  const eliminated = new Set<string>();
  const eliminatedCells: Array<{ r: number; c: number }> = [];

  const eliminatePair = (r: number, c: number) => {
    if (r >= c) return;
    const key = `${r},${c}`;
    if (!eliminated.has(key)) {
      eliminated.add(key);
      eliminatedCells.push({ r, c });
    }
  };

  let left = 0;
  let right = n - 1;
  let opCount = 0;

  steps.push({
    stepIndex: 0,
    title: 'Initialize converging pointers',
    invariant: `Search space covers all ${totalPairs} pairs (L=0, R=${right}).`,
    tsLine: lines.init.ts,
    pyLine: lines.init.py,
    array: [...nums],
    pointers: [
      { name: 'L', index: left, color: 'cyan' },
      { name: 'R', index: right, color: 'amber' },
    ],
    highlights: [
      { index: left, tone: 'active' },
      { index: right, tone: 'active' },
    ],
    eliminatedCells: [],
    auxMetrics: {
      target,
      sum: nums[left] + nums[right],
      eliminatedPairs: `0/${totalPairs}`,
    },
    opCount,
  });

  while (left < right) {
    const sum = nums[left] + nums[right];
    opCount++;

    if (sum === target) {
      const highlights: TraceHighlight[] = nums.map((_, idx) => {
        if (idx === left || idx === right) return { index: idx, tone: 'match' };
        if (idx < left || idx > right) return { index: idx, tone: 'eliminated' };
        return { index: idx, tone: 'neutral' };
      });

      steps.push({
        stepIndex: steps.length,
        title: `Match found at [${left}, ${right}]`,
        invariant: `${nums[left]} + ${nums[right]} = ${target}. Converging invariant yields exact pair.`,
        tsLine: lines.match.ts,
        pyLine: lines.match.py,
        array: [...nums],
        pointers: [
          { name: 'L', index: left, color: 'emerald' },
          { name: 'R', index: right, color: 'emerald' },
        ],
        highlights,
        eliminatedCells: [...eliminatedCells],
        auxMetrics: {
          target,
          sum,
          result: `[${left}, ${right}]`,
          eliminatedPairs: `${eliminated.size}/${totalPairs}`,
        },
        opCount,
      });
      return steps;
    }

    if (sum < target) {
      const prevLeft = left;
      const newlyRuledOut = right - left;
      for (let k = left + 1; k <= right; k++) {
        eliminatePair(left, k);
      }
      left++;

      const highlights: TraceHighlight[] = nums.map((_, idx) => {
        if (idx < left || idx > right) return { index: idx, tone: 'eliminated' };
        if (idx === left || idx === right) return { index: idx, tone: 'active' };
        return { index: idx, tone: 'neutral' };
      });

      steps.push({
        stepIndex: steps.length,
        title: `Sum ${sum} < ${target}: advance L → ${left}`,
        invariant: `Since nums[${prevLeft}]=${nums[prevLeft]} paired with max remaining nums[${right}]=${nums[right]} is still < ${target}, all ${newlyRuledOut} pairs (${prevLeft}, k) are eliminated.`,
        tsLine: lines.advanceLeft.ts,
        pyLine: lines.advanceLeft.py,
        array: [...nums],
        pointers: [
          { name: 'L', index: left, color: 'cyan' },
          { name: 'R', index: right, color: 'amber' },
        ],
        highlights,
        eliminatedCells: [...eliminatedCells],
        auxMetrics: {
          target,
          sum,
          eliminatedPairs: `${eliminated.size}/${totalPairs}`,
        },
        opCount,
      });
    } else {
      const prevRight = right;
      const newlyRuledOut = right - left;
      for (let k = left; k < right; k++) {
        eliminatePair(k, right);
      }
      right--;

      const highlights: TraceHighlight[] = nums.map((_, idx) => {
        if (idx < left || idx > right) return { index: idx, tone: 'eliminated' };
        if (idx === left || idx === right) return { index: idx, tone: 'active' };
        return { index: idx, tone: 'neutral' };
      });

      steps.push({
        stepIndex: steps.length,
        title: `Sum ${sum} > ${target}: retreat R → ${right}`,
        invariant: `Since min remaining nums[${left}]=${nums[left]} paired with nums[${prevRight}]=${nums[prevRight]} exceeds ${target}, all ${newlyRuledOut} pairs (k, ${prevRight}) are eliminated.`,
        tsLine: lines.retreatRight.ts,
        pyLine: lines.retreatRight.py,
        array: [...nums],
        pointers: [
          { name: 'L', index: left, color: 'cyan' },
          { name: 'R', index: right, color: 'amber' },
        ],
        highlights,
        eliminatedCells: [...eliminatedCells],
        auxMetrics: {
          target,
          sum,
          eliminatedPairs: `${eliminated.size}/${totalPairs}`,
        },
        opCount,
      });
    }
  }

  steps.push({
    stepIndex: steps.length,
    title: 'Pointers met — no pair sums to target',
    invariant: `All ${totalPairs} pairs eliminated in ${opCount} comparisons (O(N)).`,
    tsLine: lines.noPair.ts,
    pyLine: lines.noPair.py,
    array: [...nums],
    pointers: [
      { name: 'L', index: left, color: 'rose' },
      { name: 'R', index: right, color: 'rose' },
    ],
    highlights: nums.map((_, idx) => ({ index: idx, tone: 'eliminated' })),
    eliminatedCells: [...eliminatedCells],
    auxMetrics: {
      target,
      result: '[]',
      eliminatedPairs: `${eliminated.size}/${totalPairs}`,
    },
    opCount,
  });

  return steps;
}

export const twoSumSortedTrace: TraceGenerator<TwoSumSortedInput> = {
  id: 'two-sum-sorted',
  validateInput(raw: string) {
    try {
      const { nums, target } = parseInputRaw(raw);
      if (nums.length < 2 || nums.length > 20) {
        return { ok: false, error: 'Array length must be between 2 and 20 elements.' };
      }
      if (nums.some((n) => !Number.isFinite(n)) || !Number.isFinite(target)) {
        return { ok: false, error: 'All array values and target must be finite numbers.' };
      }
      for (let i = 1; i < nums.length; i++) {
        if (nums[i] < nums[i - 1]) {
          return {
            ok: false,
            error: 'Array must be sorted ascending so monotonic pointer elimination holds.',
          };
        }
      }
      return { ok: true, parsed: { nums, target } };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Invalid Two Sum input.',
      };
    }
  },

  generate: (input) => generateTwoSumSteps(input, OVERVIEW_LINES),
};
