import type { CodingSpec } from '@/content/specs/types';
import { toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  doors: string[];
  events: string[];
}

const RANK: Record<string, number> = { S: 1, M: 2, L: 3 };
const HOLD_DAYS = 3;

const parse = (event: string): [string, unknown[]] => {
  const [verb, a, b] = event.trim().split(/\s+/);
  if (verb === 'deposit') return ['deposit', [a, Number(b)]];
  if (verb === 'pickup') return ['pickup', [a, Number(b)]];
  return ['removeExpired', [Number(a)]];
};

const trace: AlgoTrace<Input> = {
  presets: [
    {
      label: 'A week at one locker',
      input: {
        doors: ['L', 'S', 'M'],
        events: ['deposit S 1', 'deposit S 1', 'deposit M 2', 'pickup 768226 3', 'pickup 384113 6', 'deposit S 6', 'remove 6'],
      },
    },
    { label: 'Nothing fits', input: { doors: ['S', 'S'], events: ['deposit L 1', 'deposit S 1', 'pickup 000000 1'] } },
  ],
  validate: ({ doors, events }) =>
    !Array.isArray(doors) || doors.length < 1 || doors.length > 8 || doors.some((d) => !(d in RANK))
      ? 'Use 1 to 8 doors, each S, M or L.'
      : !Array.isArray(events) || events.length < 1 || events.length > 10 || events.some((e) => !/^(deposit [SML] \d+|pickup \d{6} \d+|remove \d+)$/.test(e))
        ? 'Events look like "deposit S 1", "pickup 384113 2" or "remove 6" (up to 10).'
        : null,
  args: ({ doors, events }) => {
    const calls = events.map(parse);
    return [['Locker', ...calls.map((c) => c[0])], [[doors], ...calls.map((c) => c[1])]];
  },
  frames: ({ doors, events }) => {
    const frames: Frame[] = [];
    const held: ({ code: string; lastDay: number } | null)[] = doors.map(() => null);
    const results: unknown[] = [null];
    let issued = 0;
    let day = 0;

    const show = (title: string, note: string, code: Frame['code'], marks: Array<number[] | 'compare' | 'active' | 'bad'> = []) => {
      const full = held.flatMap((h, i) => (h ? [i] : []));
      const stale = held.flatMap((h, i) => (h && day > h.lastDay ? [i] : []));
      frames.push({
        title,
        note,
        code,
        panels: [
          { kind: 'array', label: 'Doors (green holds a parcel, red is expired)', values: doors, tones: toneMap(full, 'done', stale, 'bad', ...marks) },
          { kind: 'map', label: 'Live codes', entries: held.flatMap((h, i) => (h ? [{ key: h.code, value: `door ${i}, last day ${h.lastDay}`, tone: day > h.lastDay ? ('bad' as const) : ('idle' as const) }] : [])) },
        ],
        vars: { day },
      });
    };

    for (const event of events) {
      const [verb, args] = parse(event);
      if (verb === 'deposit') {
        const [size, on] = args as [string, number];
        day = on;
        const fits = doors.flatMap((d, i) => (!held[i] && RANK[d] >= RANK[size] ? [i] : []));
        show(`Day ${day}: a ${size} parcel arrives`, fits.length ? `Doors that are free and big enough: ${fits.join(', ')}.` : 'No free door is big enough.', { ts: 'const free = this.doors.filter((d) => !d.token && d.fits(size));', py: 'free = [d for d in self.doors if d.token is None and d.fits(size)]' }, [fits, 'compare']);
        if (!fits.length) {
          results.push(null);
          show('Deposit refused', 'Return nothing so the courier can try another locker. No state changed.', { ts: 'if (free.length === 0) return null;', py: 'return None' });
          continue;
        }
        const door = fits.reduce((best, i) => (RANK[doors[i]] < RANK[doors[best]] ? i : best), fits[0]);
        const code = String((++issued * 384113) % 1000000).padStart(6, '0');
        held[door] = { code, lastDay: day + HOLD_DAYS };
        results.push(code);
        show(`Door ${door} (${doors[door]}) is the smallest fit`, `Bigger doors stay free for bigger parcels. The customer gets code ${code}, good through day ${day + HOLD_DAYS}.`, { ts: 'this.byCode.set(code, door);', py: 'self.by_code[code] = door' }, [[door], 'active']);
      } else if (verb === 'pickup') {
        const [code, on] = args as [string, number];
        day = on;
        const door = held.findIndex((h) => h?.code === code);
        if (door < 0) {
          results.push('unknown code');
          show(`Code ${code} is unknown`, 'It was never issued, or it was already used. One map lookup answers both.', { ts: "if (!door) return 'unknown code';", py: 'return "unknown code"' });
        } else if (day > held[door]!.lastDay) {
          results.push('expired');
          show(`Code ${code} has expired`, `Door ${door} stays shut and stays occupied: the parcel is still in it.`, { ts: "if (door.token!.isExpired(day)) return 'expired';", py: 'return "expired"' }, [[door], 'bad']);
        } else {
          held[door] = null;
          results.push(`opened ${door}`);
          show(`Door ${door} opens`, 'Free the door and delete the code together, so the code cannot be used twice.', { ts: 'this.free(door);', py: 'self._free(door)' }, [[door], 'active']);
        }
      } else {
        day = args[0] as number;
        const stale = held.flatMap((h, i) => (h && day > h.lastDay ? [i] : []));
        show(`Day ${day}: staff sweep`, stale.length ? `Expired doors: ${stale.join(', ')}. Staff take those parcels out.` : 'Nothing has expired.', { ts: 'const stale = this.doors.filter((d) => d.token?.isExpired(day));', py: 'stale = [d for d in self.doors if d.token and d.token.is_expired(day)]' }, [stale, 'compare']);
        stale.forEach((i) => (held[i] = null));
        results.push(stale);
        show(stale.length ? 'Now those doors are free' : 'Nothing to free', 'Only a person removing the parcel makes a door usable again.', { ts: 'return stale.map((d) => d.number);', py: 'return [d.number for d in stale]' });
      }
    }
    frames[frames.length - 1].result = results;
    return frames;
  },
};

const run = (doors: string[], ...calls: [string, unknown[], unknown][]) => ({
  args: [['Locker', ...calls.map((c) => c[0])], [[doors], ...calls.map((c) => c[1])]],
  expected: [null, ...calls.map((c) => c[2])],
});

const spec: CodingSpec = {
  id: 'low-level-design/problem-breakdowns/amazon-locker',
  title: 'Parcel Locker',
  entryFnName: 'Locker',
  defaultLang: 'python',
  io: { className: 'Locker' },
  starterFiles: {
    python: [
      {
        path: 'compartment.py',
        content: `SIZES = {"S": 1, "M": 2, "L": 3}


class AccessToken:
    def __init__(self, code: str, last_day: int):
        self.code = code
        self.last_day = last_day

    def is_expired(self, day: int) -> bool:
        return day > self.last_day


class Compartment:
    def __init__(self, number: int, size: str):
        self.number = number
        self.size = size
        self.token = None  # set while a parcel is inside

    def fits(self, size: str) -> bool:
        return SIZES[self.size] >= SIZES[size]
`,
      },
      {
        path: 'solution.py',
        content: `from compartment import SIZES, AccessToken, Compartment


class Locker:
    """One bank of doors. Days are passed in, so tests control time."""

    HOLD_DAYS = 3

    def __init__(self, sizes: list[str]):
        self.doors = [Compartment(i, s) for i, s in enumerate(sizes)]
        self.by_code = {}
        self.issued = 0

    def deposit(self, size: str, day: int):
        """Returns a pickup code, or None when nothing fits."""
        free = [d for d in self.doors if d.token is None and d.fits(size)]
        if not free:
            return None
        door = min(free, key=lambda d: SIZES[d.size])
        code = self._new_code()
        door.token = AccessToken(code, day + self.HOLD_DAYS)
        self.by_code[code] = door
        return code

    def pickup(self, code: str, day: int) -> str:
        door = self.by_code.get(code)
        if door is None:
            return "unknown code"
        if door.token.is_expired(day):
            return "expired"
        self._free(door)
        return f"opened {door.number}"

    def remove_expired(self, day: int) -> list[int]:
        """Staff sweep: empties expired doors and returns their numbers."""
        stale = [d for d in self.doors if d.token and d.token.is_expired(day)]
        for door in stale:
            self._free(door)
        return [d.number for d in stale]

    def _free(self, door) -> None:
        del self.by_code[door.token.code]
        door.token = None

    def _new_code(self) -> str:
        # Predictable on purpose for tests. Real codes must be random.
        self.issued += 1
        return f"{(self.issued * 384113) % 1000000:06d}"
`,
      },
    ],
    typescript: [
      {
        path: 'compartment.ts',
        content: `export type Size = 'S' | 'M' | 'L';
export const SIZES: Record<Size, number> = { S: 1, M: 2, L: 3 };

export class AccessToken {
  constructor(readonly code: string, readonly lastDay: number) {}

  isExpired(day: number): boolean {
    return day > this.lastDay;
  }
}

export class Compartment {
  token: AccessToken | null = null; // set while a parcel is inside

  constructor(readonly number: number, readonly size: Size) {}

  fits(size: Size): boolean {
    return SIZES[this.size] >= SIZES[size];
  }
}
`,
      },
      {
        path: 'solution.ts',
        content: `import { AccessToken, Compartment, SIZES, Size } from './compartment';

const HOLD_DAYS = 3;

export class Locker {
  private doors: Compartment[];
  private byCode = new Map<string, Compartment>();
  private issued = 0;

  constructor(sizes: Size[]) {
    this.doors = sizes.map((size, i) => new Compartment(i, size));
  }

  deposit(size: Size, day: number): string | null {
    const free = this.doors.filter((d) => !d.token && d.fits(size));
    if (free.length === 0) return null;
    const door = free.reduce((best, d) => (SIZES[d.size] < SIZES[best.size] ? d : best));
    const code = this.newCode();
    door.token = new AccessToken(code, day + HOLD_DAYS);
    this.byCode.set(code, door);
    return code;
  }

  pickup(code: string, day: number): string {
    const door = this.byCode.get(code);
    if (!door) return 'unknown code';
    if (door.token!.isExpired(day)) return 'expired';
    this.free(door);
    return \`opened \${door.number}\`;
  }

  removeExpired(day: number): number[] {
    const stale = this.doors.filter((d) => d.token?.isExpired(day));
    stale.forEach((d) => this.free(d));
    return stale.map((d) => d.number);
  }

  private free(door: Compartment): void {
    this.byCode.delete(door.token!.code);
    door.token = null;
  }

  private newCode(): string {
    // Predictable on purpose for tests. Real codes must be random.
    this.issued += 1;
    return String((this.issued * 384113) % 1000000).padStart(6, '0');
  }
}
`,
      },
    ],
  },
  testCases: [
    { id: 'round', name: 'Deposit and pick up', inputDisplay: 'S in, then out', ...run(['S', 'M'], ['deposit', ['S', 1], '384113'], ['pickup', ['384113', 2], 'opened 0'], ['pickup', ['384113', 2], 'unknown code']) },
    { id: 'fit', name: 'Smallest fit wins', inputDisplay: 'doors L,S,M', ...run(['L', 'S', 'M'], ['deposit', ['S', 1], '384113'], ['deposit', ['S', 1], '768226'], ['pickup', ['384113', 1], 'opened 1'], ['pickup', ['768226', 1], 'opened 2']) },
    { id: 'full', name: 'Nothing fits', inputDisplay: 'L into S doors', ...run(['S'], ['deposit', ['L', 1], null], ['deposit', ['S', 1], '384113'], ['deposit', ['S', 1], null]) },
    { id: 'edge', name: 'Last valid day', inputDisplay: 'day 4 then 5', ...run(['M', 'M'], ['deposit', ['M', 1], '384113'], ['deposit', ['M', 1], '768226'], ['pickup', ['384113', 4], 'opened 0'], ['pickup', ['768226', 5], 'expired']) },
    { id: 'held', name: 'Expired still occupies', inputDisplay: 'sweep frees it', ...run(['S'], ['deposit', ['S', 1], '384113'], ['deposit', ['S', 9], null], ['removeExpired', [9], [0]], ['deposit', ['S', 9], '768226']) },
    { id: 'none', name: 'Sweep with nothing stale', inputDisplay: 'sweep day 1', ...run(['S'], ['removeExpired', [1], []], ['pickup', ['000000', 1], 'unknown code']) },
  ],
  complexity: { bruteForce: 'O(d) pickup by scanning every door', optimal: 'O(1) pickup, O(d) deposit and sweep for d doors' },
  trace,
};

export default spec;
