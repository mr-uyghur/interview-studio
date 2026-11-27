import type { TraceGenerator, TraceStep } from '../types';

export interface SortColorsInput {
  nums: number[];
}

function parseColorArray(raw: string): number[] {
  const trimmed = raw.trim();
  if (!trimmed) throw new Error('Enter values in {0,1,2}, e.g. {"nums":[2,0,2,1,1,0]}.');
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

export const sortColorsTrace: TraceGenerator<SortColorsInput> = {
  id: 'sort-colors',
  validateInput(raw: string) {
    try {
      const nums = parseColorArray(raw);
      if (nums.length > 20) {
        return { ok: false, error: 'Use at most 20 elements for visualization.' };
      }
      if (nums.some((n) => n !== 0 && n !== 1 && n !== 2)) {
        return { ok: false, error: 'Sort Colors only allows values 0, 1, or 2.' };
      }
      return { ok: true, parsed: { nums } };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Invalid array input.',
      };
    }
  },

  generate({ nums }: SortColorsInput): TraceStep[] {
    const steps: TraceStep[] = [];
    const arr = [...nums];
    let low = 0;
    let mid = 0;
    let high = arr.length - 1;
    let opCount = 0;

    steps.push({
      stepIndex: 0,
      title: 'Initialize Dutch National Flag partitions',
      invariant: '[0..low-1]=0s, [low..mid-1]=1s, [mid..high]=unclassified, [high+1..n-1]=2s.',
      tsLine: 2,
      pyLine: 2,
      array: [...arr],
      pointers:
        arr.length > 0
          ? [
              { name: 'low', index: low, color: 'rose' },
              { name: 'mid', index: mid, color: 'cyan' },
              { name: 'high', index: high, color: 'amber' },
            ]
          : [],
      highlights: arr.map((_, idx) => ({ index: idx, tone: 'neutral' })),
      auxMetrics: { low, mid, high },
      opCount,
    });

    while (mid <= high) {
      opCount++;
      const val = arr[mid];
      if (val === 0) {
        [arr[low], arr[mid]] = [arr[mid], arr[low]];
        low++;
        mid++;
        steps.push({
          stepIndex: steps.length,
          title: `Saw 0: swap into low=${low - 1}, advance low → ${low}, mid → ${mid}`,
          invariant: 'Swapped value from low is guaranteed to be 1 (or mid===low), so both low and mid advance.',
          tsLine: 6,
          pyLine: 6,
          array: [...arr],
          pointers: [
            { name: 'low', index: Math.min(low, arr.length - 1), color: 'rose' },
            { name: 'mid', index: Math.min(mid, arr.length - 1), color: 'cyan' },
            { name: 'high', index: Math.max(0, high), color: 'amber' },
          ],
          highlights: arr.map((_, idx) => ({
            index: idx,
            tone: idx < low ? 'match' : idx < mid ? 'active' : idx > high ? 'eliminated' : 'neutral',
          })),
          auxMetrics: { low, mid, high, saw: 0 },
          opCount,
        });
      } else if (val === 1) {
        mid++;
        steps.push({
          stepIndex: steps.length,
          title: `Saw 1: already in middle zone, advance mid → ${mid}`,
          invariant: '1 belongs in [low..mid-1], so simply advance mid.',
          tsLine: 9,
          pyLine: 9,
          array: [...arr],
          pointers: [
            { name: 'low', index: Math.min(low, arr.length - 1), color: 'rose' },
            { name: 'mid', index: Math.min(mid, arr.length - 1), color: 'cyan' },
            { name: 'high', index: Math.max(0, high), color: 'amber' },
          ],
          highlights: arr.map((_, idx) => ({
            index: idx,
            tone: idx < low ? 'match' : idx < mid ? 'active' : idx > high ? 'eliminated' : 'neutral',
          })),
          auxMetrics: { low, mid, high, saw: 1 },
          opCount,
        });
      } else {
        [arr[mid], arr[high]] = [arr[high], arr[mid]];
        high--;
        steps.push({
          stepIndex: steps.length,
          title: `Saw 2: swap into high=${high + 1}, retreat high → ${high} (keep mid=${mid})`,
          invariant: 'Element swapped from high is unclassified — do NOT increment mid until inspected!',
          tsLine: 12,
          pyLine: 12,
          array: [...arr],
          pointers: [
            { name: 'low', index: Math.min(low, arr.length - 1), color: 'rose' },
            { name: 'mid', index: Math.min(mid, arr.length - 1), color: 'cyan' },
            { name: 'high', index: Math.max(0, high), color: 'amber' },
          ],
          highlights: arr.map((_, idx) => ({
            index: idx,
            tone: idx < low ? 'match' : idx < mid ? 'active' : idx > high ? 'eliminated' : 'neutral',
          })),
          auxMetrics: { low, mid, high, saw: 2 },
          opCount,
        });
      }
    }

    steps.push({
      stepIndex: steps.length,
      title: 'Single-pass 3-way partition complete',
      invariant: `Sorted in ${opCount} steps with O(1) extra space.`,
      tsLine: 14,
      pyLine: 13,
      array: [...arr],
      pointers: [],
      highlights: arr.map((_, idx) => ({ index: idx, tone: 'match' })),
      auxMetrics: { result: JSON.stringify(arr) },
      opCount,
    });

    return steps;
  },
};
