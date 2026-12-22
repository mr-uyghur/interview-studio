import type { TraceGenerator, TraceStep } from '../types';

export interface MoveZeroesInput {
  nums: number[];
}

function parseNumberArray(raw: string): number[] {
  const trimmed = raw.trim();
  if (!trimmed) throw new Error('Enter an integer array, e.g. {"nums":[0,1,0,3,12]}.');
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

export const moveZeroesTrace: TraceGenerator<MoveZeroesInput> = {
  id: 'move-zeroes',
  validateInput(raw: string) {
    try {
      const nums = parseNumberArray(raw);
      if (nums.length > 20) {
        return { ok: false, error: 'Use at most 20 elements for visualization.' };
      }
      if (nums.some((n) => !Number.isInteger(n))) {
        return { ok: false, error: 'All elements must be integers.' };
      }
      return { ok: true, parsed: { nums } };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Invalid array input.',
      };
    }
  },

  generate({ nums }: MoveZeroesInput): TraceStep[] {
    const steps: TraceStep[] = [];
    const arr = [...nums];
    let slow = 0;
    let opCount = 0;

    steps.push({
      stepIndex: 0,
      title: 'Initialize write boundary slow = 0',
      invariant: 'Invariant: [0 .. slow - 1] contains only non-zero elements in original relative order.',
      tsLine: 2,
      pyLine: 6,
      array: [...arr],
      pointers: arr.length > 0 ? [{ name: 'slow', index: 0, color: 'emerald' }] : [],
      highlights: arr.map((_, idx) => ({ index: idx, tone: 'neutral' })),
      auxMetrics: { slow: 0, fast: 0 },
      opCount,
    });

    for (let fast = 0; fast < arr.length; fast++) {
      opCount++;
      if (arr[fast] !== 0) {
        const swappedWith = slow;
        if (slow !== fast) {
          [arr[slow], arr[fast]] = [arr[fast], arr[slow]];
        }
        slow++;

        steps.push({
          stepIndex: steps.length,
          title:
            swappedWith === fast
              ? `Keep non-zero ${arr[swappedWith]} at ${swappedWith}; slow → ${slow}`
              : `Swap non-zero ${arr[swappedWith]} into slow=${swappedWith}; slow → ${slow}`,
          invariant: `Prefix [0..${slow - 1}] holds all non-zeroes seen so far; [slow..fast] holds zeroes.`,
          tsLine: swappedWith === fast ? 9 : 7,
          pyLine: swappedWith === fast ? 11 : 10,
          array: [...arr],
          pointers: [
            { name: 'slow', index: Math.min(slow, arr.length - 1), color: 'emerald' },
            { name: 'fast', index: fast, color: 'cyan' },
          ],
          highlights: arr.map((v, idx) => {
            if (idx === swappedWith) return { index: idx, tone: 'match' };
            if (idx < slow) return { index: idx, tone: 'active' };
            if (idx <= fast && v === 0) return { index: idx, tone: 'eliminated' };
            return { index: idx, tone: 'neutral' };
          }),
          auxMetrics: { slow, fast, nonZeroes: slow },
          opCount,
        });
      } else {
        steps.push({
          stepIndex: steps.length,
          title: `Zero at fast=${fast}: skip (slow stays ${slow})`,
          invariant: `arr[${fast}] === 0 stays in the trailing zero zone [slow..fast].`,
          tsLine: 5,
          pyLine: 8,
          array: [...arr],
          pointers: [
            { name: 'slow', index: slow, color: 'emerald' },
            { name: 'fast', index: fast, color: 'cyan' },
          ],
          highlights: arr.map((_, idx) => {
            if (idx < slow) return { index: idx, tone: 'active' };
            if (idx <= fast) return { index: idx, tone: 'eliminated' };
            return { index: idx, tone: 'neutral' };
          }),
          auxMetrics: { slow, fast, nonZeroes: slow },
          opCount,
        });
      }
    }

    steps.push({
      stepIndex: steps.length,
      title: 'In-place compaction complete',
      invariant: `All ${arr.length - slow} zeroes shifted right in O(N) time and O(1) extra space.`,
      tsLine: 4,
      pyLine: 7,
      array: [...arr],
      pointers: [],
      highlights: arr.map((v) => ({
        index: arr.indexOf(v),
        tone: v === 0 ? 'eliminated' : 'match',
      })).map((_, idx) => ({
        index: idx,
        tone: arr[idx] === 0 ? 'eliminated' : 'match',
      })),
      auxMetrics: {
        nonZeroes: slow,
        result: JSON.stringify(arr),
      },
      opCount,
    });

    return steps;
  },
};
