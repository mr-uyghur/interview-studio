import { describe, expect, it } from 'vitest';
import { CODING_SPEC_LOADERS, loadCodingSpec } from '@/content/specs/registry';
import { getTraceGenerator, TRACE_PRESETS } from '../traces';

/**
 * Traces highlight lines of the spec's `solution` starter file by number, so
 * editing a starter file can silently shift them. Each row is
 * [step title pattern, expected TypeScript line, expected Python line].
 */
type Row = [RegExp, string, string];

const TWO_SUM_ROWS: Row[] = [
  [/^Initialize/, 'let left = 0;', 'left, right = 0, len(nums) - 1'],
  [/^Match found/, 'return [left, right];', 'return [left, right]'],
  [/advance L/, 'left++;', 'left += 1'],
  [/retreat R/, 'right--;', 'right -= 1'],
  [/^Pointers met/, 'return [];', 'return []'],
];

const EXPECTED: Record<string, { rows: Row[]; extraInputs?: string[] }> = {
  'code/two-pointers/overview': { rows: TWO_SUM_ROWS },
  'code/two-pointers/two-sum': { rows: TWO_SUM_ROWS },
  'code/two-pointers/container-with-most-water': {
    rows: [
      [/^Initialize/, 'let left = 0;', 'left, right = 0, len(height) - 1'],
      [
        /^Area.*\|.*advance L/,
        'best = Math.max(best, height[left] * width);',
        'best = max(best, height[left] * width)',
      ],
      [
        /^Area.*\|.*retreat R/,
        'best = Math.max(best, height[right] * width);',
        'best = max(best, height[right] * width)',
      ],
      [/^Finished/, 'return best;', 'return best'],
    ],
  },
  'code/two-pointers/3-sum': {
    rows: [
      [
        /^Unsorted/,
        'export function threeSum(nums: number[]): number[][] {',
        'def three_sum(nums: list[int]) -> list[list[int]]:',
      ],
      [/^Fewer than 3/, 'return res;', 'return res'],
      [/^Sort array/, 'nums.sort((a, b) => a - b);', 'nums.sort()'],
      [/^Early break/, 'if (nums[i] > 0) break;', 'break'],
      [/^Skip duplicate anchor/, 'if (i > 0 && nums[i] === nums[i - 1]) continue;', 'continue'],
      [/^Fix anchor/, 'let left = i + 1;', 'left, right = i + 1, n - 1'],
      [
        /^Found triplet/,
        'res.push([nums[i], nums[left], nums[right]]);',
        'res.append([nums[i], nums[left], nums[right]])',
      ],
      [
        /^Skip duplicate L/,
        'while (left < right && nums[left] === nums[left + 1]) left++;',
        'left += 1',
      ],
      [
        /^Skip duplicate R/,
        'while (left < right && nums[right] === nums[right - 1]) right--;',
        'right -= 1',
      ],
      [/^Sum .*advance L/, 'left++;', 'left += 1'],
      [/^Sum .*retreat R/, 'right--;', 'right -= 1'],
      [/^Complete/, 'return res;', 'return res'],
    ],
    extraInputs: ['{"nums":[1,2]}', '{"nums":[-1,0,1,2,3]}'],
  },
  'code/two-pointers/valid-triangle-number': {
    rows: [
      [/^Sort side/, 'nums.sort((a, b) => a - b);', 'nums.sort()'],
      [/^Fewer than 3/, 'return count;', 'return count'],
      [
        /^Fix longest/,
        'for (let k = nums.length - 1; k >= 2; k--) {',
        'for k in range(len(nums) - 1, 1, -1):',
      ],
      [/: \+\d+ triangles/, 'count += right - left;', 'count += right - left'],
      [/advance L/, 'left++;', 'left += 1'],
      [/^Complete/, 'return count;', 'return count'],
    ],
    extraInputs: ['{"nums":[1,2]}'],
  },
  'code/two-pointers/move-zeroes': {
    rows: [
      [/^Initialize/, 'let write = 0;', 'write = 0'],
      [/^Keep non-zero/, 'write++;', 'write += 1'],
      [
        /^Swap non-zero/,
        '[nums[write], nums[read]] = [nums[read], nums[write]];',
        'nums[write], nums[read] = nums[read], nums[write]',
      ],
      [/^Zero at/, 'if (nums[read] !== 0) {', 'if nums[read] != 0:'],
      [
        /complete/,
        'for (let read = 0; read < nums.length; read++) {',
        'for read in range(len(nums)):',
      ],
    ],
    extraInputs: ['{"nums":[1,0,2]}'],
  },
  'code/two-pointers/sort-colors': {
    rows: [
      [/^Initialize/, 'let low = 0;', 'low, mid, high = 0, 0, len(nums) - 1'],
      [
        /^Saw 0/,
        '[nums[low], nums[mid]] = [nums[mid], nums[low]];',
        'nums[low], nums[mid] = nums[mid], nums[low]',
      ],
      [/^Saw 1/, 'mid++;', 'mid += 1'],
      [
        /^Saw 2/,
        '[nums[mid], nums[high]] = [nums[high], nums[mid]];',
        'nums[mid], nums[high] = nums[high], nums[mid]',
      ],
      [/complete/, 'while (mid <= high) {', 'while mid <= high:'],
    ],
  },
  'code/two-pointers/trapping-rain-water': {
    rows: [
      [/^Array length/, 'if (height.length < 3) return 0;', 'return 0'],
      [/^Initialize/, 'let left = 0;', 'left, right = 0, len(height) - 1'],
      [/advance L.*\(\+0 water\)/, 'left++;', 'left += 1'],
      [/advance L/, 'water += leftMax - height[left];', 'water += left_max - height[left]'],
      [/retreat R.*\(\+0 water\)/, 'right--;', 'right -= 1'],
      [/retreat R/, 'water += rightMax - height[right];', 'water += right_max - height[right]'],
      [/^Finished/, 'return water;', 'return water'],
    ],
    extraInputs: ['{"height":[1,2]}'],
  },
};

describe('trace lines point at the matching starter code', () => {
  it('covers every registered coding spec', () => {
    expect(Object.keys(EXPECTED).sort()).toEqual(Object.keys(CODING_SPEC_LOADERS).sort());
  });

  it.each(Object.keys(EXPECTED))('%s', async (specId) => {
    const spec = (await loadCodingSpec(specId))!;
    const { rows, extraInputs = [] } = EXPECTED[specId];
    const sourceLines = (lang: 'typescript' | 'python') =>
      spec.starterFiles[lang].find((f) => f.path.startsWith('solution'))!.content.split('\n');
    const ts = sourceLines('typescript');
    const py = sourceLines('python');

    const generator = getTraceGenerator(spec.traceGeneratorId);
    const inputs = [
      spec.defaultInput,
      ...TRACE_PRESETS[spec.traceGeneratorId].map((p) => p.rawInput),
      ...extraInputs,
    ];
    const seen = new Set<Row>();

    for (const raw of inputs) {
      const check = generator.validateInput(raw);
      if (!check.ok) throw new Error(`${raw}: ${check.error}`);
      for (const step of generator.generate(check.parsed)) {
        const label = `${step.title} | ${step.invariant}`;
        const row = rows.find(([pattern]) => pattern.test(label));
        if (!row) throw new Error(`No expected line for step "${label}"`);
        seen.add(row);
        expect(ts[step.tsLine - 1]?.trim(), `TypeScript: ${label}`).toBe(row[1]);
        expect(py[step.pyLine - 1]?.trim(), `Python: ${label}`).toBe(row[2]);
      }
    }

    expect(rows.filter((r) => !seen.has(r)).map(([p]) => String(p))).toEqual([]);
  });

  it('container trace moves the left wall on ties, like the starter code', () => {
    const [, tie] = getTraceGenerator('container-with-most-water').generate({ height: [4, 1, 4] });
    expect(tie.invariant).toContain('advance L');
  });
});
