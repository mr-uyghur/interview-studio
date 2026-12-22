import type { CodingSpec } from '@/content/specs/types';
import { range, toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

const pySolution = `class TokenBucket:
    """Tokens are stored in thousandths, so all the maths stays in integers."""

    def __init__(self, capacity: int, per_second: int):
        self.full = capacity * 1000
        self.rate = per_second  # thousandths of a token per millisecond
        self.units = self.full
        self.last = 0

    def check(self, now: int):
        elapsed = max(0, now - self.last)
        self.units = min(self.full, self.units + elapsed * self.rate)
        self.last = max(self.last, now)
        if self.units >= 1000:
            self.units -= 1000
            return [True, self.units // 1000, 0]
        wait = (1000 - self.units + self.rate - 1) // self.rate
        return [False, 0, wait]


class SlidingLog:
    """Exact: at most \`limit\` allowed requests in any window."""

    def __init__(self, limit: int, window_ms: int):
        self.limit = limit
        self.window = window_ms
        self.times = deque()

    def check(self, now: int):
        while self.times and self.times[0] <= now - self.window:
            self.times.popleft()
        if len(self.times) < self.limit:
            self.times.append(now)
            return [True, self.limit - len(self.times), 0]
        return [False, 0, self.times[0] + self.window - now]


ALGORITHMS = {"bucket": TokenBucket, "log": SlidingLog}


class RateLimiter:
    """A rule is [algorithm, first_number, second_number]."""

    def __init__(self, rules, default_rule):
        self.rules = rules
        self.default_rule = default_rule
        self.limiters = {}  # (client, endpoint) -> that pair's own state

    def allow(self, client: str, endpoint: str, now: int):
        key = (client, endpoint)
        limiter = self.limiters.get(key)
        if limiter is None:
            name, first, second = self.rules.get(endpoint, self.default_rule)
            limiter = ALGORITHMS[name](first, second)
            self.limiters[key] = limiter
        return limiter.check(now)
`;

const tsSolution = `type Verdict = [boolean, number, number]; // allowed, remaining, retryAfterMs
type Rule = [string, number, number]; // algorithm, first number, second number

interface Limiter {
  check(now: number): Verdict;
}

/** Tokens are stored in thousandths, so all the maths stays in integers. */
class TokenBucket implements Limiter {
  private full: number;
  private units: number;
  private last = 0;

  // rate is in thousandths of a token per millisecond
  constructor(capacity: number, private rate: number) {
    this.full = capacity * 1000;
    this.units = this.full;
  }

  check(now: number): Verdict {
    const elapsed = Math.max(0, now - this.last);
    this.units = Math.min(this.full, this.units + elapsed * this.rate);
    this.last = Math.max(this.last, now);
    if (this.units >= 1000) {
      this.units -= 1000;
      return [true, Math.floor(this.units / 1000), 0];
    }
    const wait = Math.ceil((1000 - this.units) / this.rate);
    return [false, 0, wait];
  }
}

/** Exact: at most \`limit\` allowed requests in any window. */
class SlidingLog implements Limiter {
  private times = new Deque<number>();

  constructor(private limit: number, private windowMs: number) {}

  check(now: number): Verdict {
    while (this.times.size > 0 && this.times.peekFront()! <= now - this.windowMs) {
      this.times.popFront();
    }
    if (this.times.size < this.limit) {
      this.times.pushBack(now);
      return [true, this.limit - this.times.size, 0];
    }
    return [false, 0, this.times.peekFront()! + this.windowMs - now];
  }
}

const ALGORITHMS: Record<string, new (a: number, b: number) => Limiter> = {
  bucket: TokenBucket,
  log: SlidingLog,
};

export class RateLimiter {
  private limiters = new Map<string, Limiter>(); // one per (client, endpoint)

  constructor(private rules: Record<string, Rule>, private defaultRule: Rule) {}

  allow(client: string, endpoint: string, now: number): Verdict {
    const key = JSON.stringify([client, endpoint]);
    let limiter = this.limiters.get(key);
    if (!limiter) {
      const [name, first, second] = this.rules[endpoint] ?? this.defaultRule;
      limiter = new ALGORITHMS[name](first, second);
      this.limiters.set(key, limiter);
    }
    return limiter.check(now);
  }
}
`;

type Rule = [string, number, number];
type Req = [string, string, number];
const run = (rules: Record<string, Rule>, fallback: Rule, reqs: Req[]): [string[], unknown[][]] => [
  ['RateLimiter', ...reqs.map(() => 'allow')],
  [[rules, fallback], ...reqs],
];

interface Input {
  capacity: number;
  perSecond: number;
  /** Arrival times in milliseconds, never decreasing. */
  times: number[];
}

const argsFor = ({ capacity, perSecond, times }: Input) =>
  run({ '/search': ['bucket', capacity, perSecond] }, ['bucket', 1, 1], times.map((t) => ['ana', '/search', t]));

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Burst, then trickle', input: { capacity: 4, perSecond: 2, times: [0, 0, 100, 200, 250, 600, 700, 3000] } },
    { label: 'Steady within the rate', input: { capacity: 3, perSecond: 1, times: [0, 1000, 2000, 3000, 4000] } },
    { label: 'Hammering an empty bucket', input: { capacity: 1, perSecond: 1, times: [0, 250, 500, 999, 1000] } },
  ],
  validate: ({ capacity, perSecond, times }) => {
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 8) return 'Capacity must be 1 to 8.';
    if (!Number.isInteger(perSecond) || perSecond < 1 || perSecond > 100) return 'Refill per second must be 1 to 100.';
    if (!Array.isArray(times) || times.length < 1 || times.length > 12) return 'Use 1 to 12 arrival times.';
    return times.every((t, i) => Number.isInteger(t) && t >= 0 && t <= 100000 && (i === 0 || t >= times[i - 1]))
      ? null
      : 'Times are whole milliseconds in increasing order.';
  },
  args: argsFor,
  frames: ({ capacity, perSecond, times }) => {
    const frames: Frame[] = [];
    const full = capacity * 1000;
    let units = full;
    let last = 0;
    const answers: unknown[] = [null];

    const show = (title: string, note: string, code: Frame['code'], i: number, tone?: 'done' | 'bad') => {
      const whole = Math.floor(units / 1000);
      const part = (units % 1000) / 1000;
      frames.push({
        title,
        note,
        code,
        panels: [
          { kind: 'array', label: 'Arrivals (ms)', values: times, tones: i < 0 ? {} : { [i]: tone ?? 'active' } },
          {
            kind: 'array',
            label: 'Bucket',
            values: range(0, capacity - 1).map((n) => (n < whole ? 'token' : n === whole && part > 0 ? part : '')),
            tones: toneMap(range(0, whole - 1), 'done', part > 0 ? [whole] : [], 'compare'),
            hideIndex: true,
          },
        ],
        vars: { tokens: units / 1000, last },
      });
    };

    show('A full bucket', `It holds ${capacity} tokens and gains ${perSecond} per second. No timer runs: the refill is worked out when a request arrives.`, undefined, -1);
    times.forEach((now, i) => {
      const gained = (now - last) * perSecond;
      const before = units;
      units = Math.min(full, units + gained);
      const elapsed = now - last;
      last = now;
      if (units !== before) {
        show(
          `Refill: ${elapsed} ms passed`,
          before + gained > full ? `That earns ${gained / 1000} tokens, but the bucket only holds ${capacity}. The rest is thrown away.` : `${elapsed} ms earns ${gained / 1000} tokens.`,
          { ts: 'this.units = Math.min(this.full, this.units + elapsed * this.rate);', py: 'self.units = min(self.full, self.units + elapsed * self.rate)' },
          i
        );
      }
      if (units >= 1000) {
        units -= 1000;
        answers.push([true, Math.floor(units / 1000), 0]);
        show(`Request at ${now}: allowed`, `It spends one token. ${Math.floor(units / 1000)} whole tokens remain.`, { ts: 'this.units -= 1000;', py: 'self.units -= 1000' }, i, 'done');
      } else {
        const wait = Math.ceil((1000 - units) / perSecond);
        answers.push([false, 0, wait]);
        show(`Request at ${now}: rejected`, `Only ${units / 1000} of a token. The missing part arrives in ${wait} ms, which becomes the retry hint.`, { ts: 'return [false, 0, wait];', py: 'return [False, 0, wait]' }, i, 'bad');
      }
    });
    frames[frames.length - 1].result = answers;
    return frames;
  },
};

const test = (id: string, name: string, inputDisplay: string, rules: Record<string, Rule>, fallback: Rule, reqs: Req[], expected: unknown[]) => ({
  id,
  name,
  inputDisplay,
  args: run(rules, fallback, reqs),
  expected: [null, ...expected],
});

const spec: CodingSpec = {
  id: 'low-level-design/problem-breakdowns/rate-limiter',
  title: 'Rate Limiter',
  entryFnName: 'RateLimiter',
  defaultLang: 'python',
  io: { className: 'RateLimiter' },
  starterFiles: {
    python: [{ path: 'solution.py', content: pySolution }],
    typescript: [{ path: 'solution.ts', content: tsSolution }],
  },
  testCases: [
    test('burst', 'Burst then reject', 'bucket 2, 1/s', { '/s': ['bucket', 2, 1] }, ['bucket', 1, 1], [['a', '/s', 0], ['a', '/s', 0], ['a', '/s', 0]], [[true, 1, 0], [true, 0, 0], [false, 0, 1000]]),
    test('partial', 'Partial refill', 'bucket 1, 2/s', { '/s': ['bucket', 1, 2] }, ['bucket', 1, 1], [['a', '/s', 0], ['a', '/s', 200], ['a', '/s', 500]], [[true, 0, 0], [false, 0, 300], [true, 0, 0]]),
    test('cap', 'Idle time does not stack past capacity', 'bucket 2, 5/s', { '/s': ['bucket', 2, 5] }, ['bucket', 1, 1], [['a', '/s', 0], ['a', '/s', 60000], ['a', '/s', 60000], ['a', '/s', 60000]], [[true, 1, 0], [true, 1, 0], [true, 0, 0], [false, 0, 200]]),
    test('isolated', 'Clients and endpoints are separate', 'default 1 per second', {}, ['bucket', 1, 1], [['a', '/x', 0], ['b', '/x', 0], ['a', '/y', 0], ['a', '/x', 0]], [[true, 0, 0], [true, 0, 0], [true, 0, 0], [false, 0, 1000]]),
    test('log', 'Sliding log boundary', '2 per 1000 ms', { '/login': ['log', 2, 1000] }, ['bucket', 1, 1], [['a', '/login', 0], ['a', '/login', 400], ['a', '/login', 999], ['a', '/login', 1000], ['a', '/login', 1399]], [[true, 1, 0], [true, 0, 0], [false, 0, 1], [true, 0, 0], [false, 0, 1]]),
  ],
  complexity: { bruteForce: 'O(limit) memory per client for an exact log', optimal: 'O(1) time and memory per check with a token bucket' },
  trace,
};

export default spec;
