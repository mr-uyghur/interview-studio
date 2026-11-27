import { describe, expect, it } from 'vitest';
import {
  combinePythonFiles,
  transpileTypeScriptFiles,
} from '../transpile';
import {
  containerWaterTrace,
  getTraceGenerator,
  moveZeroesTrace,
  rainWaterTrace,
  sortColorsTrace,
  threeSumTrace,
  twoSumSortedTrace,
  twoSumTrace,
  validTriangleTrace,
} from '../traces';

describe('transpile & multi-file bundle prep', () => {
  it('strips TypeScript types, relative imports, and export modifiers cleanly with sucrase', () => {
    const js = transpileTypeScriptFiles([
      {
        path: 'solution.ts',
        content: `import { helperFn } from './helpers';
export type Pair = [number, number];
export function solve(nums: number[], target: number): Pair | [] {
  const doubled: number = helperFn(target);
  return nums.length >= 2 ? [0, 1] : [];
}`,
      },
      {
        path: 'helpers.ts',
        content: `export const helperFn = (x: number): number => x * 2;`,
      },
    ]);

    expect(js).not.toContain('import {');
    expect(js).not.toContain('export type');
    expect(js).not.toContain('export function');
    expect(js).not.toContain(': number');

    // Execute inside Function scope just like js-worker.js
    const factory = new Function(`${js}\nreturn solve;`);
    const solveFn = factory() as (nums: number[], target: number) => number[];
    expect(solveFn([1, 2, 3], 5)).toEqual([0, 1]);
  });

  it('orders helper Python files before solution.py and strips cross-file imports', () => {
    const py = combinePythonFiles([
      {
        path: 'solution.py',
        content: `from helpers import add_one\ndef run(x):\n    return add_one(x)`,
      },
      {
        path: 'helpers.py',
        content: `def add_one(x):\n    return x + 1`,
      },
    ]);

    expect(py.indexOf('# --- helpers.py ---')).toBeLessThan(
      py.indexOf('# --- solution.py ---')
    );
    expect(py).not.toContain('from helpers import add_one');
  });
});

describe('twoSumSortedTrace', () => {
  it('validates sorted inputs and rejects unsorted inputs', () => {
    expect(twoSumSortedTrace.validateInput('[2, 7, 11, 15], 9')).toEqual({
      ok: true,
      parsed: { nums: [2, 7, 11, 15], target: 9 },
    });
    expect(twoSumSortedTrace.validateInput('{"nums":[-3,0,4],"target":1}')).toEqual({
      ok: true,
      parsed: { nums: [-3, 0, 4], target: 1 },
    });
    expect(twoSumSortedTrace.validateInput('[10, 2, 5], 7').ok).toBe(false);
  });

  it('converges to [0, 1] and records eliminated pairs', () => {
    const steps = twoSumSortedTrace.generate({ nums: [2, 7, 11, 15], target: 9 });
    const last = steps[steps.length - 1];
    expect(last.auxMetrics?.result).toBe('[0, 1]');
    expect(last.eliminatedCells?.length).toBeGreaterThan(0);
    expect(last.tsLine).toBeGreaterThan(0);
    expect(last.pyLine).toBeGreaterThan(0);
  });

  it('handles no-solution cleanly', () => {
    const steps = twoSumSortedTrace.generate({ nums: [1, 2, 4, 9], target: 8 });
    const last = steps[steps.length - 1];
    expect(last.auxMetrics?.result).toBe('[]');
    expect(last.eliminatedCells?.length).toBe(6);
  });
});

describe('threeSumTrace', () => {
  it('handles [0, 0, 0, 0] with exact deduplicated triplet [[0, 0, 0]]', () => {
    const steps = threeSumTrace.generate({ nums: [0, 0, 0, 0] });
    const last = steps[steps.length - 1];
    expect(last.foundTriplets).toEqual([[0, 0, 0]]);
  });

  it('handles [-1, 0, 1, 2, -1, -4] returning [[-1, -1, 2], [-1, 0, 1]]', () => {
    const steps = threeSumTrace.generate({ nums: [-1, 0, 1, 2, -1, -4] });
    const last = steps[steps.length - 1];
    expect(last.foundTriplets).toEqual([
      [-1, -1, 2],
      [-1, 0, 1],
    ]);
  });

  it('handles no-solution input [1, 2, -2, -1]', () => {
    const steps = threeSumTrace.generate({ nums: [1, 2, -2, -1] });
    const last = steps[steps.length - 1];
    expect(last.foundTriplets).toEqual([]);
  });
});

describe('rainWaterTrace', () => {
  it('computes totalWater === 6 for [0,1,0,2,1,0,1,3,2,1,2,1]', () => {
    const steps = rainWaterTrace.generate({
      height: [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1],
    });
    const last = steps[steps.length - 1];
    expect(last.auxMetrics?.totalWater).toBe(6);
    expect(last.waterHeights?.reduce((a, b) => a + b, 0)).toBe(6);
  });

  it('computes totalWater === 9 for [4,2,0,3,2,5]', () => {
    const steps = rainWaterTrace.generate({ height: [4, 2, 0, 3, 2, 5] });
    const last = steps[steps.length - 1];
    expect(last.auxMetrics?.totalWater).toBe(9);
  });

  it('returns 0 water for flat, monotonic, and short arrays', () => {
    for (const height of [[], [5], [4, 1], [3, 3, 3, 3], [1, 2, 3, 4, 5]]) {
      const steps = rainWaterTrace.generate({ height });
      const last = steps[steps.length - 1];
      expect(last.auxMetrics?.totalWater).toBe(0);
    }
  });

  it('parses JSON object defaultInput cleanly', () => {
    const check = rainWaterTrace.validateInput('{"height":[0,1,0,2,1,0,1,3,2,1,2,1]}');
    expect(check.ok).toBe(true);
  });
});

describe('remaining two-pointers traces (all 8 IDs)', () => {
  it('registers all 8 trace IDs in getTraceGenerator', () => {
    const ids = [
      'two-sum-sorted',
      'two-sum',
      'container-with-most-water',
      '3-sum',
      'valid-triangle-number',
      'move-zeroes',
      'sort-colors',
      'trapping-rain-water',
    ];
    for (const id of ids) {
      expect(getTraceGenerator(id).id).toBe(id);
    }
  });

  it('twoSumTrace converges and sets found flag', () => {
    const check = twoSumTrace.validateInput('{"nums":[2,7,11,15],"target":9}');
    expect(check.ok).toBe(true);
    if (!check.ok) return;
    const steps = twoSumTrace.generate(check.parsed);
    const last = steps[steps.length - 1];
    expect(last.auxMetrics?.result).toBe('[0, 1]');
    expect(last.auxMetrics?.found).toBe('true');
  });

  it('containerWaterTrace computes max area 49 for [1,8,6,2,5,4,8,3,7]', () => {
    const check = containerWaterTrace.validateInput('{"height":[1,8,6,2,5,4,8,3,7]}');
    expect(check.ok).toBe(true);
    if (!check.ok) return;
    const steps = containerWaterTrace.generate(check.parsed);
    const last = steps[steps.length - 1];
    expect(last.auxMetrics?.bestArea).toBe(49);
    expect(last.tsLine).toBeGreaterThan(0);
    expect(last.pyLine).toBeGreaterThan(0);
  });

  it('validTriangleTrace counts 3 valid triangles for [2,2,3,4]', () => {
    const check = validTriangleTrace.validateInput('{"nums":[2,2,3,4]}');
    expect(check.ok).toBe(true);
    if (!check.ok) return;
    const steps = validTriangleTrace.generate(check.parsed);
    const last = steps[steps.length - 1];
    expect(last.auxMetrics?.count).toBe(3);

    const dupCheck = validTriangleTrace.generate({ nums: [4, 2, 3, 4] });
    expect(dupCheck[dupCheck.length - 1].auxMetrics?.count).toBe(4);
  });

  it('moveZeroesTrace shifts all zeroes to end preserving relative order', () => {
    const check = moveZeroesTrace.validateInput('{"nums":[0,1,0,3,12]}');
    expect(check.ok).toBe(true);
    if (!check.ok) return;
    const steps = moveZeroesTrace.generate(check.parsed);
    const last = steps[steps.length - 1];
    expect(last.array).toEqual([1, 3, 12, 0, 0]);
  });

  it('sortColorsTrace partitions 0s, 1s, 2s in a single pass and rejects invalid colors', () => {
    expect(sortColorsTrace.validateInput('{"nums":[0,1,3]}').ok).toBe(false);
    const check = sortColorsTrace.validateInput('{"nums":[2,0,2,1,1,0]}');
    expect(check.ok).toBe(true);
    if (!check.ok) return;
    const steps = sortColorsTrace.generate(check.parsed);
    const last = steps[steps.length - 1];
    expect(last.array).toEqual([0, 0, 1, 1, 2, 2]);
  });

  it('threeSumTrace accepts JSON object input', () => {
    const check = threeSumTrace.validateInput('{"nums":[-1,0,1,2,-1,-4]}');
    expect(check.ok).toBe(true);
  });
});

describe('sandboxRunner status subscription & stage registry', () => {
  it('supports subscribeStatus and dispose cleanly without window/Worker', async () => {
    const { sandboxRunner } = await import('../runnerClient');
    const seen: string[] = [];
    const unsub = sandboxRunner.subscribeStatus('python', (status) => {
      seen.push(status);
    });
    expect(seen[0]).toBe('idle');
    sandboxRunner.dispose();
    unsub();
  });

  it('registers consistent-hashing (3d) and ticketmaster (2d) in STAGE_REGISTRY', async () => {
    const { STAGE_REGISTRY, getStageModality } = await import(
      '@/content/stages/registry'
    );
    expect(Object.keys(STAGE_REGISTRY)).toEqual([
      'consistent-hashing',
      'ticketmaster',
    ]);
    expect(getStageModality('consistent-hashing')).toBe('3d');
    expect(getStageModality('ticketmaster')).toBe('2d');
  });
});
