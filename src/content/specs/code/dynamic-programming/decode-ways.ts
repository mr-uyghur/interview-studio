import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  s: string;
}

const letter = (code: string) => String.fromCharCode(64 + Number(code));

const trace: AlgoTrace<Input> = {
  presets: [
    { label: '212615', input: { s: '212615' } },
    { label: 'Zeros force the split: 2106', input: { s: '2106' } },
    { label: 'Dead end: 1301', input: { s: '1301' } },
  ],
  validate: ({ s }) => (typeof s !== 'string' || !/^[0-9]{1,10}$/.test(s) ? 'Use 1 to 10 digits.' : null),
  frames: ({ s }) => {
    const frames: Frame[] = [];
    const n = s.length;
    const ways: number[] = [1];
    const cols = range(0, n);

    const push = (title: string, note: string, code: Frame['code'], p: number | null, from: number[] = []) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'grid',
            label: 'Ways to read the first p digits',
            rowLabels: ['digit', 'ways', 'now'],
            colLabels: cols.map((k) => `p=${k}`),
            cells: [cols.map((k) => (k === 0 ? '' : s[k - 1])), cols.map((k) => ways[k] ?? null), cols.map((k) => (k === p ? ways[k] : ''))],
            tones: {
              ...toneMap(range(0, ways.length - 1).map((k) => `1,${k}`), 'done'),
              ...toneMap(from.map((k) => `1,${k}`), 'compare'),
              ...(p === null ? {} : { [`0,${p}`]: 'active' as const, [`2,${p}`]: ways[p] === 0 ? ('bad' as const) : ('active' as const) }),
              ...(p !== null && from.includes(p - 2) ? { [`0,${p - 1}`]: 'compare' as const } : {}),
            },
            arrows: p === null ? [] : from.map((k) => ({ from: [1, k] as [number, number], to: [2, p] as [number, number], tone: 'compare' as const })),
          },
        ],
      });
    };

    push('One way to read nothing', 'The empty prefix counts as 1, so that a valid first letter has something to build on.', { ts: 'let prev1 = 1;', py: 'prev2, prev1 = 0, 1' }, null);
    let prev2 = 0;
    let prev1 = 1;
    for (let i = 0; i < n; i++) {
      const p = i + 1;
      const from: number[] = [];
      const parts: string[] = [];
      let cur = 0;
      if (s[i] !== '0') {
        cur += prev1;
        from.push(p - 1);
        parts.push(`"${s[i]}" is ${letter(s[i])}: add ${prev1}.`);
      } else {
        parts.push('"0" alone is no letter.');
      }
      let pairUsed = false;
      if (i > 0) {
        const pair = s.slice(i - 1, i + 1);
        if (Number(pair) >= 10 && Number(pair) <= 26) {
          cur += prev2;
          from.push(p - 2);
          pairUsed = true;
          parts.push(`"${pair}" is ${letter(pair)}: add ${prev2}.`);
        } else {
          parts.push(`"${pair}" is no letter.`);
        }
      }
      ways[p] = cur;
      push(
        cur === 0 ? `Prefix of ${p} digits cannot be read` : `Prefix of ${p}: ${cur} way${cur === 1 ? '' : 's'}`,
        parts.join(' '),
        pairUsed ? { ts: 'cur += prev2;', py: 'cur += prev2' } : s[i] !== '0' ? { ts: 'cur += prev1;', py: 'cur += prev1' } : { ts: 'let cur = 0;', py: 'cur = 0' },
        p,
        from
      );
      prev2 = prev1;
      prev1 = cur;
    }
    push(`Answer: ${prev1}`, 'Only the last two cells were ever read, so the code keeps two numbers instead of the table.', { ts: 'return prev1;', py: 'return prev1' }, null);
    frames[frames.length - 1].result = prev1;
    return frames;
  },
};

const spec: CodingSpec = {
  id: 'code/dynamic-programming/decode-ways',
  title: 'Decode Ways',
  entryFnName: 'numDecodings',
  defaultLang: 'python',
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `def num_decodings(s: str) -> int:
    """Count the ways to split digits into codes 1..26."""
    prev2, prev1 = 0, 1

    for i in range(len(s)):
        cur = 0
        if s[i] != "0":
            cur += prev1
        if i > 0 and 10 <= int(s[i - 1 : i + 1]) <= 26:
            cur += prev2
        prev2, prev1 = prev1, cur

    return prev1
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `export function numDecodings(s: string): number {
  let prev2 = 0;
  let prev1 = 1;

  for (let i = 0; i < s.length; i++) {
    let cur = 0;
    if (s[i] !== '0') {
      cur += prev1;
    }
    const pair = i > 0 ? Number(s.slice(i - 1, i + 1)) : 0;
    if (pair >= 10 && pair <= 26) {
      cur += prev2;
    }
    prev2 = prev1;
    prev1 = cur;
  }

  return prev1;
}
`,
      },
    ],
  },
  testCases: [
    { id: 'normal', name: 'Several readings', inputDisplay: '"212615"', args: ['212615'], expected: 10 },
    { id: 'single', name: 'One digit', inputDisplay: '"7"', args: ['7'], expected: 1 },
    { id: 'lead', name: 'Leading zero', inputDisplay: '"05"', args: ['05'], expected: 0 },
    { id: 'forced', name: 'Zeros force pairs', inputDisplay: '"2106"', args: ['2106'], expected: 1 },
    { id: 'dead', name: 'Zero with no partner', inputDisplay: '"1301"', args: ['1301'], expected: 0 },
    { id: 'edge', name: '26 works, 27 does not', inputDisplay: '"2627"', args: ['2627'], expected: 2 },
  ],
  complexity: { bruteForce: 'O(2ⁿ) time, O(n) space', optimal: 'O(n) time, O(1) space' },
  trace,
};

export default spec;
