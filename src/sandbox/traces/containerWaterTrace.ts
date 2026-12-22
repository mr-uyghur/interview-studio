import type { TraceGenerator, TraceHighlight, TraceStep } from '../types';

export interface ContainerWaterInput {
  height: number[];
}

function parseHeightArray(raw: string): number[] {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error('Enter non-negative heights, e.g. {"height":[1,8,6,2,5,4,8,3,7]}.');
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

export const containerWaterTrace: TraceGenerator<ContainerWaterInput> = {
  id: 'container-with-most-water',
  validateInput(raw: string) {
    try {
      const height = parseHeightArray(raw);
      if (height.length < 2 || height.length > 24) {
        return { ok: false, error: 'Provide between 2 and 24 wall heights.' };
      }
      if (height.some((h) => !Number.isInteger(h) || h < 0 || h > 50)) {
        return { ok: false, error: 'Heights must be integers between 0 and 50.' };
      }
      return { ok: true, parsed: { height } };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Invalid height array.',
      };
    }
  },

  generate({ height }: ContainerWaterInput): TraceStep[] {
    const steps: TraceStep[] = [];
    const n = height.length;
    let l = 0;
    let r = n - 1;
    let bestArea = 0;
    let bestPair: [number, number] = [l, r];
    let opCount = 0;

    steps.push({
      stepIndex: 0,
      title: 'Initialize widest container [0, n - 1]',
      invariant: `Start at maximum width (${r}). Only moving the shorter wall inward can ever increase area.`,
      tsLine: 2,
      pyLine: 5,
      array: [...height],
      pointers: [
        { name: 'L', index: l, color: 'cyan' },
        { name: 'R', index: r, color: 'amber' },
      ],
      highlights: [
        { index: l, tone: 'active' },
        { index: r, tone: 'active' },
      ],
      auxMetrics: { width: r - l, area: 0, bestArea: 0 },
      opCount,
    });

    while (l < r) {
      opCount++;
      const width = r - l;
      const minH = Math.min(height[l], height[r]);
      const area = width * minH;
      const improved = area > bestArea;
      if (improved) {
        bestArea = area;
        bestPair = [l, r];
      }

      const highlights: TraceHighlight[] = height.map((_, idx) => {
        if (idx === l || idx === r) return { index: idx, tone: improved ? 'match' : 'active' };
        if (idx > l && idx < r) return { index: idx, tone: 'water' };
        return { index: idx, tone: 'eliminated' };
      });

      const moveLeft = height[l] <= height[r];
      steps.push({
        stepIndex: steps.length,
        title: `Area(${l}, ${r}) = ${width} × min(${height[l]}, ${height[r]}) = ${area}`,
        invariant: moveLeft
          ? `height[${l}]=${height[l]} <= height[${r}]=${height[r]}; left wall caps area, so advance L → ${l + 1}.`
          : `height[${r}]=${height[r]} < height[${l}]=${height[l]}; right wall caps area, so retreat R → ${r - 1}.`,
        tsLine: moveLeft ? 9 : 12,
        pyLine: moveLeft ? 11 : 14,
        array: [...height],
        pointers: [
          { name: 'L', index: l, color: 'cyan' },
          { name: 'R', index: r, color: 'amber' },
        ],
        highlights,
        auxMetrics: {
          width,
          minHeight: minH,
          area,
          bestArea,
          bestPair: `[${bestPair[0]}, ${bestPair[1]}]`,
        },
        opCount,
      });

      if (moveLeft) {
        l++;
      } else {
        r--;
      }
    }

    steps.push({
      stepIndex: steps.length,
      title: `Finished: max water area = ${bestArea}`,
      invariant: `Best container [${bestPair[0]}, ${bestPair[1]}] found in ${opCount} steps (O(N) time, O(1) space).`,
      tsLine: 17,
      pyLine: 17,
      array: [...height],
      pointers: [
        { name: 'L', index: bestPair[0], color: 'emerald' },
        { name: 'R', index: bestPair[1], color: 'emerald' },
      ],
      highlights: height.map((_, idx) => {
        if (idx === bestPair[0] || idx === bestPair[1]) return { index: idx, tone: 'match' };
        if (idx > bestPair[0] && idx < bestPair[1]) return { index: idx, tone: 'water' };
        return { index: idx, tone: 'neutral' };
      }),
      auxMetrics: {
        bestArea,
        bestPair: `[${bestPair[0]}, ${bestPair[1]}]`,
        result: bestArea,
      },
      opCount,
    });

    return steps;
  },
};
