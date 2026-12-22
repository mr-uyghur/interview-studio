import type { TraceGenerator, TraceStep } from '../types';

export interface ValidTriangleInput {
  nums: number[];
}

function parseNumberArray(raw: string): number[] {
  const trimmed = raw.trim();
  if (!trimmed) throw new Error('Enter integer side lengths, e.g. {"nums":[2,2,3,4]}.');
  if (trimmed.startsWith('{')) {
    const obj = JSON.parse(trimmed) as { nums?: unknown };
    if (!Array.isArray(obj.nums)) throw new Error('JSON must contain numeric "nums" array.');
    return obj.nums.map(Number);
  }
  if (trimmed.startsWith('[')) {
    const arr = JSON.parse(trimmed) as unknown;
    if (!Array.isArray(arr)) throw new Error('Expected a JSON array.');
    return arr.map(Number);
  }
  return trimmed
    .split(/[\s,]+/)
    .filter(Boolean)
    .map(Number);
}

export const validTriangleTrace: TraceGenerator<ValidTriangleInput> = {
  id: 'valid-triangle-number',
  validateInput(raw: string) {
    try {
      const nums = parseNumberArray(raw);
      if (nums.length > 18) {
        return { ok: false, error: 'Use at most 18 side lengths for step-by-step clarity.' };
      }
      if (nums.some((n) => !Number.isInteger(n) || n < 0)) {
        return { ok: false, error: 'Side lengths must be non-negative integers.' };
      }
      return { ok: true, parsed: { nums } };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Invalid array input.',
      };
    }
  },

  generate({ nums }: ValidTriangleInput): TraceStep[] {
    const steps: TraceStep[] = [];
    const sorted = [...nums].sort((a, b) => a - b);
    let count = 0;
    let opCount = 0;

    steps.push({
      stepIndex: 0,
      title: 'Sort side lengths ascending',
      invariant: 'Once sorted (a <= b <= c), triangle inequality simplifies to a + b > c.',
      tsLine: 2,
      pyLine: 6,
      array: [...sorted],
      pointers: [],
      highlights: sorted.map((_, idx) => ({ index: idx, tone: 'neutral' })),
      auxMetrics: { count: 0 },
      opCount,
    });

    if (sorted.length < 3) {
      steps.push({
        stepIndex: steps.length,
        title: 'Fewer than 3 sides — return 0',
        invariant: 'Need at least 3 sides to form a triangle.',
        tsLine: 19,
        pyLine: 18,
        array: [...sorted],
        pointers: [],
        auxMetrics: { count: 0, result: 0 },
        opCount,
      });
      return steps;
    }

    for (let k = sorted.length - 1; k >= 2; k--) {
      let l = 0;
      let r = k - 1;

      steps.push({
        stepIndex: steps.length,
        title: `Fix longest side k=${k} (c = ${sorted[k]})`,
        invariant: `Count pairs (L, R) in [0..${r}] with nums[L] + nums[R] > ${sorted[k]}.`,
        tsLine: 5,
        pyLine: 9,
        array: [...sorted],
        pointers: [
          { name: 'L', index: l, color: 'cyan' },
          { name: 'R', index: r, color: 'amber' },
          { name: 'k', index: k, color: 'emerald' },
        ],
        highlights: sorted.map((_, idx) => ({
          index: idx,
          tone: idx === l || idx === r || idx === k ? 'active' : idx > k ? 'eliminated' : 'neutral',
        })),
        auxMetrics: { longestSide: sorted[k], count },
        opCount,
      });

      while (l < r) {
        opCount++;
        const pairSum = sorted[l] + sorted[r];
        if (pairSum > sorted[k]) {
          const added = r - l;
          count += added;
          steps.push({
            stepIndex: steps.length,
            title: `${sorted[l]} + ${sorted[r]} > ${sorted[k]}: +${added} triangles`,
            invariant: `All ${added} pairs (${l}..${r - 1}, ${r}) satisfy a + b > ${sorted[k]}. Advance count → ${count} and retreat R → ${r - 1}.`,
            tsLine: 11,
            pyLine: 13,
            array: [...sorted],
            pointers: [
              { name: 'L', index: l, color: 'cyan' },
              { name: 'R', index: r, color: 'amber' },
              { name: 'k', index: k, color: 'emerald' },
            ],
            highlights: sorted.map((_, idx) => {
              if (idx >= l && idx <= r) return { index: idx, tone: 'match' };
              if (idx === k) return { index: idx, tone: 'active' };
              return { index: idx, tone: 'eliminated' };
            }),
            auxMetrics: {
              pairSum,
              longestSide: sorted[k],
              added,
              count,
            },
            opCount,
          });
          r--;
        } else {
          steps.push({
            stepIndex: steps.length,
            title: `${sorted[l]} + ${sorted[r]} <= ${sorted[k]}: advance L → ${l + 1}`,
            invariant: `Pair sum ${pairSum} <= ${sorted[k]}; nums[${l}] cannot pair with any side <= nums[${r}], so advance L.`,
            tsLine: 14,
            pyLine: 16,
            array: [...sorted],
            pointers: [
              { name: 'L', index: l, color: 'rose' },
              { name: 'R', index: r, color: 'amber' },
              { name: 'k', index: k, color: 'emerald' },
            ],
            highlights: sorted.map((_, idx) => ({
              index: idx,
              tone: idx === l ? 'eliminated' : idx === r || idx === k ? 'active' : 'neutral',
            })),
            auxMetrics: {
              pairSum,
              longestSide: sorted[k],
              count,
            },
            opCount,
          });
          l++;
        }
      }
    }

    steps.push({
      stepIndex: steps.length,
      title: `Complete: ${count} valid triangle${count === 1 ? '' : 's'}`,
      invariant: `O(N^2) batch counting in ${opCount} pointer comparisons.`,
      tsLine: 19,
      pyLine: 18,
      array: [...sorted],
      pointers: [],
      highlights: sorted.map((_, idx) => ({ index: idx, tone: 'neutral' })),
      auxMetrics: { count, result: count },
      opCount,
    });

    return steps;
  },
};
