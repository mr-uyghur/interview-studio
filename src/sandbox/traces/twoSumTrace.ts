import type { TraceGenerator } from '../types';
import {
  generateTwoSumSteps,
  twoSumSortedTrace,
  type TwoSumLineMap,
  type TwoSumSortedInput,
} from './twoSumSortedTrace';

/** Lines in specs/code/two-pointers/two-sum.ts, which has no helper import or sortedness check. */
const TWO_SUM_LINES: TwoSumLineMap = {
  init: { ts: 2, py: 7 },
  match: { ts: 8, py: 12 },
  advanceLeft: { ts: 11, py: 14 },
  retreatRight: { ts: 13, py: 16 },
  noPair: { ts: 17, py: 18 },
};

/**
 * Trace generator for `code/two-pointers/two-sum` ("Two Sum (Sorted)").
 * Reuses the converging two-pointer trace with Pair Matrix elimination.
 */
export const twoSumTrace: TraceGenerator<TwoSumSortedInput> = {
  id: 'two-sum',
  validateInput: twoSumSortedTrace.validateInput,
  generate(input: TwoSumSortedInput) {
    const steps = generateTwoSumSteps(input, TWO_SUM_LINES);
    return steps.map((step) => ({
      ...step,
      auxMetrics: {
        ...step.auxMetrics,
        found:
          step.auxMetrics?.result && step.auxMetrics.result !== '[]'
            ? 'true'
            : step.auxMetrics?.result === '[]'
              ? 'false'
              : 'pending',
      },
    }));
  },
};
