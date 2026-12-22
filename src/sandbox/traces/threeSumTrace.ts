import type { TraceGenerator, TraceHighlight, TraceStep } from '../types';

export interface ThreeSumInput {
  nums: number[];
}

function parseNumberArray(raw: string): number[] {
  const trimmed = raw.trim();
  if (!trimmed) throw new Error('Enter an integer array, e.g. [-1, 0, 1, 2, -1, -4].');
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

export const threeSumTrace: TraceGenerator<ThreeSumInput> = {
  id: '3-sum',
  validateInput(raw: string) {
    try {
      const nums = parseNumberArray(raw);
      if (nums.length > 16) {
        return { ok: false, error: 'Use at most 16 elements for step-by-step clarity.' };
      }
      if (nums.some((n) => !Number.isInteger(n))) {
        return { ok: false, error: 'All elements must be integers.' };
      }
      return { ok: true, parsed: { nums } };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Invalid array syntax.',
      };
    }
  },

  generate({ nums }: ThreeSumInput): TraceStep[] {
    const steps: TraceStep[] = [];
    const sorted = [...nums].sort((a, b) => a - b);
    const triplets: number[][] = [];
    let opCount = 0;

    steps.push({
      stepIndex: 0,
      title: 'Unsorted input array',
      invariant: 'Sorting first unlocks monotonic two-pointer sweeping and O(1) duplicate skipping.',
      tsLine: 1,
      pyLine: 1,
      array: [...nums],
      pointers: [],
      highlights: nums.map((_, idx) => ({ index: idx, tone: 'neutral' })),
      foundTriplets: [],
      auxMetrics: { phase: 'input', triplets: 0 },
      opCount,
    });

    if (nums.length < 3) {
      steps.push({
        stepIndex: steps.length,
        title: 'Fewer than 3 elements — return []',
        invariant: 'A triplet requires at least 3 elements.',
        tsLine: 29,
        pyLine: 33,
        array: [...sorted],
        pointers: [],
        foundTriplets: [],
        auxMetrics: { phase: 'done', triplets: 0 },
        opCount,
      });
      return steps;
    }

    opCount += Math.max(1, Math.round(sorted.length * Math.log2(sorted.length)));
    steps.push({
      stepIndex: steps.length,
      title: 'Sort array ascending',
      invariant: 'Sorted order ensures nums[i] <= nums[L] <= nums[R] for every anchor i.',
      tsLine: 2,
      pyLine: 5,
      array: [...sorted],
      pointers: [],
      highlights: sorted.map((_, idx) => ({ index: idx, tone: 'neutral' })),
      foundTriplets: [],
      auxMetrics: { phase: 'sorted', triplets: 0 },
      opCount,
    });

    for (let i = 0; i < sorted.length - 2; i++) {
      opCount++;
      if (sorted[i] > 0) {
        steps.push({
          stepIndex: steps.length,
          title: `Early break at anchor i=${i} (${sorted[i]} > 0)`,
          invariant: `Smallest remaining value nums[${i}]=${sorted[i]} > 0, so no triplet can sum to 0.`,
          tsLine: 7,
          pyLine: 12,
          array: [...sorted],
          pointers: [{ name: 'i', index: i, color: 'rose' }],
          highlights: sorted.map((_, idx) => ({
            index: idx,
            tone: idx >= i ? 'eliminated' : 'neutral',
          })),
          foundTriplets: triplets.map((t) => [...t]),
          auxMetrics: { anchor: sorted[i], target: -sorted[i], triplets: triplets.length },
          opCount,
        });
        break;
      }

      if (i > 0 && sorted[i] === sorted[i - 1]) {
        steps.push({
          stepIndex: steps.length,
          title: `Skip duplicate anchor i=${i} (value ${sorted[i]})`,
          invariant: `nums[${i}] === nums[${i - 1}] (${sorted[i]}). Every valid triplet starting with ${sorted[i]} was already explored at i=${i - 1}.`,
          tsLine: 8,
          pyLine: 15,
          array: [...sorted],
          pointers: [{ name: 'i', index: i, color: 'rose' }],
          highlights: sorted.map((_, idx) => ({
            index: idx,
            tone: idx === i ? 'eliminated' : 'neutral',
          })),
          foundTriplets: triplets.map((t) => [...t]),
          auxMetrics: { anchor: sorted[i], skip: 'duplicate anchor', triplets: triplets.length },
          opCount,
        });
        continue;
      }

      let l = i + 1;
      let r = sorted.length - 1;

      steps.push({
        stepIndex: steps.length,
        title: `Fix anchor i=${i} (${sorted[i]}), sweep L=${l}, R=${r}`,
        invariant: `Reduced to Two Sum Sorted: find pairs in [${l}..${r}] summing to ${-sorted[i]}.`,
        tsLine: 10,
        pyLine: 17,
        array: [...sorted],
        pointers: [
          { name: 'i', index: i, color: 'emerald' },
          { name: 'L', index: l, color: 'cyan' },
          { name: 'R', index: r, color: 'amber' },
        ],
        highlights: sorted.map((_, idx) => {
          if (idx === i || idx === l || idx === r) return { index: idx, tone: 'active' };
          if (idx < i) return { index: idx, tone: 'eliminated' };
          return { index: idx, tone: 'neutral' };
        }),
        foundTriplets: triplets.map((t) => [...t]),
        auxMetrics: {
          anchor: sorted[i],
          needPairSum: -sorted[i],
          triplets: triplets.length,
        },
        opCount,
      });

      while (l < r) {
        const sum = sorted[i] + sorted[l] + sorted[r];
        opCount++;

        if (sum === 0) {
          const found = [sorted[i], sorted[l], sorted[r]];
          triplets.push(found);

          const highlights: TraceHighlight[] = sorted.map((_, idx) => {
            if (idx === i || idx === l || idx === r) return { index: idx, tone: 'match' };
            if (idx < i) return { index: idx, tone: 'eliminated' };
            return { index: idx, tone: 'neutral' };
          });

          steps.push({
            stepIndex: steps.length,
            title: `Found triplet [${found.join(', ')}]`,
            invariant: `${sorted[i]} + ${sorted[l]} + ${sorted[r]} = 0. Record triplet and skip inner duplicates.`,
            tsLine: 16,
            pyLine: 21,
            array: [...sorted],
            pointers: [
              { name: 'i', index: i, color: 'emerald' },
              { name: 'L', index: l, color: 'emerald' },
              { name: 'R', index: r, color: 'emerald' },
            ],
            highlights,
            foundTriplets: triplets.map((t) => [...t]),
            auxMetrics: {
              anchor: sorted[i],
              sum: 0,
              triplets: triplets.length,
            },
            opCount,
          });

          while (l < r && sorted[l] === sorted[l + 1]) {
            l++;
            opCount++;
            steps.push({
              stepIndex: steps.length,
              title: `Skip duplicate L → ${l} (value ${sorted[l]})`,
              invariant: `nums[${l}] === nums[${l - 1}] would recreate [${found.join(', ')}].`,
              tsLine: 17,
              pyLine: 23,
              array: [...sorted],
              pointers: [
                { name: 'i', index: i, color: 'emerald' },
                { name: 'L', index: l, color: 'rose' },
                { name: 'R', index: r, color: 'amber' },
              ],
              highlights: sorted.map((_, idx) => ({
                index: idx,
                tone: idx === l ? 'eliminated' : idx === i ? 'active' : 'neutral',
              })),
              foundTriplets: triplets.map((t) => [...t]),
              auxMetrics: { anchor: sorted[i], skip: 'duplicate L', triplets: triplets.length },
              opCount,
            });
          }

          while (l < r && sorted[r] === sorted[r - 1]) {
            r--;
            opCount++;
            steps.push({
              stepIndex: steps.length,
              title: `Skip duplicate R → ${r} (value ${sorted[r]})`,
              invariant: `nums[${r}] === nums[${r + 1}] would recreate [${found.join(', ')}].`,
              tsLine: 18,
              pyLine: 25,
              array: [...sorted],
              pointers: [
                { name: 'i', index: i, color: 'emerald' },
                { name: 'L', index: l, color: 'cyan' },
                { name: 'R', index: r, color: 'rose' },
              ],
              highlights: sorted.map((_, idx) => ({
                index: idx,
                tone: idx === r ? 'eliminated' : idx === i ? 'active' : 'neutral',
              })),
              foundTriplets: triplets.map((t) => [...t]),
              auxMetrics: { anchor: sorted[i], skip: 'duplicate R', triplets: triplets.length },
              opCount,
            });
          }

          l++;
          r--;
        } else if (sum < 0) {
          steps.push({
            stepIndex: steps.length,
            title: `Sum ${sum} < 0: advance L → ${l + 1}`,
            invariant: `${sorted[i]} + ${sorted[l]} + ${sorted[r]} = ${sum} < 0; increase smaller addend via L++.`,
            tsLine: 22,
            pyLine: 29,
            array: [...sorted],
            pointers: [
              { name: 'i', index: i, color: 'emerald' },
              { name: 'L', index: l, color: 'cyan' },
              { name: 'R', index: r, color: 'amber' },
            ],
            highlights: sorted.map((_, idx) => ({
              index: idx,
              tone:
                idx === i || idx === l || idx === r
                  ? 'active'
                  : idx < i
                    ? 'eliminated'
                    : 'neutral',
            })),
            foundTriplets: triplets.map((t) => [...t]),
            auxMetrics: { anchor: sorted[i], sum, triplets: triplets.length },
            opCount,
          });
          l++;
        } else {
          steps.push({
            stepIndex: steps.length,
            title: `Sum ${sum} > 0: retreat R → ${r - 1}`,
            invariant: `${sorted[i]} + ${sorted[l]} + ${sorted[r]} = ${sum} > 0; decrease larger addend via R--.`,
            tsLine: 24,
            pyLine: 31,
            array: [...sorted],
            pointers: [
              { name: 'i', index: i, color: 'emerald' },
              { name: 'L', index: l, color: 'cyan' },
              { name: 'R', index: r, color: 'amber' },
            ],
            highlights: sorted.map((_, idx) => ({
              index: idx,
              tone:
                idx === i || idx === l || idx === r
                  ? 'active'
                  : idx < i
                    ? 'eliminated'
                    : 'neutral',
            })),
            foundTriplets: triplets.map((t) => [...t]),
            auxMetrics: { anchor: sorted[i], sum, triplets: triplets.length },
            opCount,
          });
          r--;
        }
      }
    }

    steps.push({
      stepIndex: steps.length,
      title: `Complete: ${triplets.length} unique triplet${triplets.length === 1 ? '' : 's'}`,
      invariant: 'O(N log N) sort + O(N^2) two-pointer sweep with O(1) extra space.',
      tsLine: 29,
      pyLine: 33,
      array: [...sorted],
      pointers: [],
      highlights: sorted.map((_, idx) => ({ index: idx, tone: 'neutral' })),
      foundTriplets: triplets.map((t) => [...t]),
      auxMetrics: { phase: 'done', triplets: triplets.length },
      opCount,
    });

    return steps;
  },
};
