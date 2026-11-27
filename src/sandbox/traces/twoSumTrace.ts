import type { TraceGenerator } from '../types';
import {
  twoSumSortedTrace,
  type TwoSumSortedInput,
} from './twoSumSortedTrace';

/**
 * Trace generator for `code/two-pointers/two-sum` ("Two Sum (Sorted)").
 * Reuses the converging two-pointer trace with Pair Matrix elimination.
 */
export const twoSumTrace: TraceGenerator<TwoSumSortedInput> = {
  id: 'two-sum',
  validateInput: twoSumSortedTrace.validateInput,
  generate(input: TwoSumSortedInput) {
    const steps = twoSumSortedTrace.generate(input);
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
