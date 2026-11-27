import type { TraceGenerator, TraceHighlight, TraceStep } from '../types';

export interface RainWaterInput {
  height: number[];
}

export const RAIN_WATER_CODE = {
  typescript: [
    'function trap(height: number[]): number {',
    '  if (height.length < 3) return 0;',
    '  let l = 0, r = height.length - 1;',
    '  let leftMax = height[l], rightMax = height[r], water = 0;',
    '  while (l < r) {',
    '    if (leftMax <= rightMax) {',
    '      l++;',
    '      leftMax = Math.max(leftMax, height[l]);',
    '      water += leftMax - height[l];',
    '    } else {',
    '      r--;',
    '      rightMax = Math.max(rightMax, height[r]);',
    '      water += rightMax - height[r];',
    '    }',
    '  }',
    '  return water;',
    '}',
  ],
  python: [
    'def trap(height: list[int]) -> int:',
    '    if len(height) < 3: return 0',
    '    l, r = 0, len(height) - 1',
    '    left_max, right_max, water = height[l], height[r], 0',
    '    while l < r:',
    '        if left_max <= right_max:',
    '            l += 1',
    '            left_max = max(left_max, height[l])',
    '            water += left_max - height[l]',
    '        else:',
    '            r -= 1',
    '            right_max = max(right_max, height[r])',
    '            water += right_max - height[r]',
    '    return water',
  ],
};

function parseHeightArray(raw: string): number[] {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error('Enter non-negative heights, e.g. [0,1,0,2,1,0,1,3,2,1,2,1].');
  }
  if (trimmed.startsWith('{')) {
    const obj = JSON.parse(trimmed) as { height?: unknown; nums?: unknown };
    const arr = obj.height ?? obj.nums;
    if (!Array.isArray(arr)) throw new Error('JSON must contain numeric "height" array.');
    return arr.map(Number);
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

export const rainWaterTrace: TraceGenerator<RainWaterInput> = {
  id: 'trapping-rain-water',
  validateInput(raw: string) {
    try {
      const height = parseHeightArray(raw);
      if (height.length > 24) {
        return { ok: false, error: 'Use at most 24 elevation bars for visualization.' };
      }
      if (height.some((h) => !Number.isInteger(h) || h < 0 || h > 20)) {
        return { ok: false, error: 'Heights must be integers between 0 and 20.' };
      }
      return { ok: true, parsed: { height } };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Invalid elevation array.',
      };
    }
  },

  generate({ height }: RainWaterInput): TraceStep[] {
    const steps: TraceStep[] = [];
    const n = height.length;
    const waterHeights = Array<number>(n).fill(0);
    const leftMaxArr = Array<number>(n).fill(0);
    const rightMaxArr = Array<number>(n).fill(0);

    if (n < 3) {
      steps.push({
        stepIndex: 0,
        title: `Array length ${n} < 3: 0 water trapped`,
        invariant: 'At least 3 columns are required to form a basin.',
        tsLine: 2,
        pyLine: 2,
        array: [...height],
        pointers: n > 0 ? [{ name: 'L', index: 0, color: 'cyan' }] : [],
        waterHeights: [...waterHeights],
        leftMax: [...leftMaxArr],
        rightMax: [...rightMaxArr],
        auxMetrics: { leftMax: height[0] ?? 0, rightMax: height[n - 1] ?? 0, totalWater: 0 },
        opCount: 0,
      });
      return steps;
    }

    let l = 0;
    let r = n - 1;
    let leftMax = height[l];
    let rightMax = height[r];
    leftMaxArr[l] = leftMax;
    rightMaxArr[r] = rightMax;
    let totalWater = 0;
    let opCount = 0;

    steps.push({
      stepIndex: 0,
      title: 'Initialize outer boundary walls',
      invariant: `leftMax = height[0] (${leftMax}), rightMax = height[${r}] (${rightMax}). Outer edges trap 0 water.`,
      tsLine: 4,
      pyLine: 4,
      array: [...height],
      pointers: [
        { name: 'L', index: l, color: 'cyan' },
        { name: 'R', index: r, color: 'amber' },
      ],
      highlights: [
        { index: l, tone: 'active' },
        { index: r, tone: 'active' },
      ],
      waterHeights: [...waterHeights],
      leftMax: [...leftMaxArr],
      rightMax: [...rightMaxArr],
      auxMetrics: { leftMax, rightMax, totalWater },
      opCount,
    });

    while (l < r) {
      opCount++;
      if (leftMax <= rightMax) {
        l++;
        leftMax = Math.max(leftMax, height[l]);
        leftMaxArr[l] = leftMax;
        const trapped = leftMax - height[l];
        waterHeights[l] = trapped;
        totalWater += trapped;

        const highlights: TraceHighlight[] = height.map((_, idx) => {
          if (idx === l) return { index: idx, tone: trapped > 0 ? 'water' : 'active' };
          if (idx === r) return { index: idx, tone: 'active' };
          if (waterHeights[idx] > 0) return { index: idx, tone: 'water' };
          return { index: idx, tone: 'neutral' };
        });

        steps.push({
          stepIndex: steps.length,
          title: `leftMax <= rightMax: advance L → ${l} (+${trapped} water)`,
          invariant: `Since leftMax (${leftMax}) <= rightMax (${rightMax}) <= true suffixMax(${l}), the water ceiling at col ${l} is strictly bounded by leftMax: ${leftMax} - ${height[l]} = ${trapped}.`,
          tsLine: trapped > 0 ? 9 : 8,
          pyLine: trapped > 0 ? 9 : 8,
          array: [...height],
          pointers: [
            { name: 'L', index: l, color: 'cyan' },
            { name: 'R', index: r, color: 'amber' },
          ],
          highlights,
          waterHeights: [...waterHeights],
          leftMax: [...leftMaxArr],
          rightMax: [...rightMaxArr],
          auxMetrics: { leftMax, rightMax, trappedHere: trapped, totalWater },
          opCount,
        });
      } else {
        r--;
        rightMax = Math.max(rightMax, height[r]);
        rightMaxArr[r] = rightMax;
        const trapped = rightMax - height[r];
        waterHeights[r] = trapped;
        totalWater += trapped;

        const highlights: TraceHighlight[] = height.map((_, idx) => {
          if (idx === r) return { index: idx, tone: trapped > 0 ? 'water' : 'active' };
          if (idx === l) return { index: idx, tone: 'active' };
          if (waterHeights[idx] > 0) return { index: idx, tone: 'water' };
          return { index: idx, tone: 'neutral' };
        });

        steps.push({
          stepIndex: steps.length,
          title: `rightMax < leftMax: retreat R → ${r} (+${trapped} water)`,
          invariant: `Since rightMax (${rightMax}) < leftMax (${leftMax}) <= true prefixMax(${r}), the water ceiling at col ${r} is strictly bounded by rightMax: ${rightMax} - ${height[r]} = ${trapped}.`,
          tsLine: trapped > 0 ? 13 : 12,
          pyLine: trapped > 0 ? 13 : 12,
          array: [...height],
          pointers: [
            { name: 'L', index: l, color: 'cyan' },
            { name: 'R', index: r, color: 'amber' },
          ],
          highlights,
          waterHeights: [...waterHeights],
          leftMax: [...leftMaxArr],
          rightMax: [...rightMaxArr],
          auxMetrics: { leftMax, rightMax, trappedHere: trapped, totalWater },
          opCount,
        });
      }
    }

    steps.push({
      stepIndex: steps.length,
      title: `Finished: ${totalWater} total units trapped`,
      invariant: `Single-pass O(N) time and O(1) auxiliary space across ${n} bars.`,
      tsLine: 16,
      pyLine: 14,
      array: [...height],
      pointers: [
        { name: 'L', index: l, color: 'emerald' },
        { name: 'R', index: r, color: 'emerald' },
      ],
      highlights: height.map((_, idx) => ({
        index: idx,
        tone: waterHeights[idx] > 0 ? 'water' : 'neutral',
      })),
      waterHeights: [...waterHeights],
      leftMax: [...leftMaxArr],
      rightMax: [...rightMaxArr],
      auxMetrics: { leftMax, rightMax, totalWater },
      opCount,
    });

    return steps;
  },
};
