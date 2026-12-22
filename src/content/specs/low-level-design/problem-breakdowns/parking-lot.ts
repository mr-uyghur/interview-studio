import type { CodingSpec } from '@/content/specs/types';
import { toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

const pySpots = `SIZES = ["S", "M", "L"]
NEEDS = {"bike": 0, "car": 1, "truck": 2}  # smallest size index that fits


class Spot:
    def __init__(self, label: str, size: int):
        self.label = label
        self.size = size
`;

const pyFees = `class HourlyFee:
    RATES = {"bike": 1, "car": 3, "truck": 5}
    GRACE_MINUTES = 10

    def price(self, kind: str, minutes: int) -> int:
        if minutes <= self.GRACE_MINUTES:
            return 0
        started_hours = (minutes + 59) // 60
        return started_hours * self.RATES[kind]
`;

const pySolution = `from spots import SIZES, NEEDS, Spot
from fees import HourlyFee


class ParkingLot:
    """floors: one [small, medium, large] spot count per floor."""

    def __init__(self, floors):
        self.spots = []  # ordered by floor, so a lower index is a lower floor
        self.free = [[], [], []]  # one min-heap of spot indexes per size
        for f, counts in enumerate(floors):
            for size, count in enumerate(counts):
                for n in range(count):
                    heapq.heappush(self.free[size], len(self.spots))
                    self.spots.append(Spot(f"{f + 1}-{SIZES[size]}{n + 1}", size))
        self.tickets = {}  # ticket id -> (plate, kind, spot index, entry minute)
        self.inside = set()
        self.issued = 0
        self.fees = HourlyFee()

    def park(self, plate: str, kind: str, now: int):
        if plate in self.inside:
            return None
        for size in range(NEEDS[kind], len(SIZES)):
            if self.free[size]:
                index = heapq.heappop(self.free[size])
                self.issued += 1
                ticket = f"T{self.issued}"
                self.tickets[ticket] = (plate, kind, index, now)
                self.inside.add(plate)
                return [ticket, self.spots[index].label]
        return None

    def leave(self, ticket: str, now: int) -> int:
        if ticket not in self.tickets:
            return -1
        plate, kind, index, entered = self.tickets.pop(ticket)
        self.inside.remove(plate)
        heapq.heappush(self.free[self.spots[index].size], index)
        return self.fees.price(kind, now - entered)

    def free_spots(self, size: str) -> int:
        return len(self.free[SIZES.index(size)])
`;

const tsSpots = `export const SIZES = ['S', 'M', 'L'];
/** Smallest size index that fits each vehicle. */
export const NEEDS: Record<string, number> = { bike: 0, car: 1, truck: 2 };

export class Spot {
  constructor(public label: string, public size: number) {}
}
`;

const tsFees = `export class HourlyFee {
  private rates: Record<string, number> = { bike: 1, car: 3, truck: 5 };
  private graceMinutes = 10;

  price(kind: string, minutes: number): number {
    if (minutes <= this.graceMinutes) return 0;
    return Math.ceil(minutes / 60) * this.rates[kind];
  }
}
`;

const tsSolution = `import { SIZES, NEEDS, Spot } from './spots';
import { HourlyFee } from './fees';

type Stay = { plate: string; kind: string; index: number; entered: number };

export class ParkingLot {
  private spots: Spot[] = []; // ordered by floor, so a lower index is a lower floor
  private free = SIZES.map(() => new MinHeap<number>()); // free spot indexes per size
  private tickets = new Map<string, Stay>();
  private inside = new Set<string>();
  private issued = 0;
  private fees = new HourlyFee();

  /** floors: one [small, medium, large] spot count per floor. */
  constructor(floors: number[][]) {
    floors.forEach((counts, f) => {
      counts.forEach((count, size) => {
        for (let n = 0; n < count; n++) {
          this.free[size].push(this.spots.length);
          this.spots.push(new Spot(\`\${f + 1}-\${SIZES[size]}\${n + 1}\`, size));
        }
      });
    });
  }

  park(plate: string, kind: string, now: number): string[] | null {
    if (this.inside.has(plate)) return null;
    for (let size = NEEDS[kind]; size < SIZES.length; size++) {
      if (this.free[size].size > 0) {
        const index = this.free[size].pop()!;
        this.issued += 1;
        const ticket = \`T\${this.issued}\`;
        this.tickets.set(ticket, { plate, kind, index, entered: now });
        this.inside.add(plate);
        return [ticket, this.spots[index].label];
      }
    }
    return null;
  }

  leave(ticket: string, now: number): number {
    const stay = this.tickets.get(ticket);
    if (!stay) return -1;
    this.tickets.delete(ticket);
    this.inside.delete(stay.plate);
    this.free[this.spots[stay.index].size].push(stay.index);
    return this.fees.price(stay.kind, now - stay.entered);
  }

  freeSpots(size: string): number {
    return this.free[SIZES.indexOf(size)].size;
  }
}
`;

type Call = [string, unknown[]];
const run = (floors: number[][], calls: Call[]): [string[], unknown[][]] => [
  ['ParkingLot', ...calls.map((c) => c[0])],
  [[floors], ...calls.map((c) => c[1])],
];
const park = (plate: string, kind: string, now: number): Call => ['park', [plate, kind, now]];
const leave = (ticket: string, now: number): Call => ['leave', [ticket, now]];
const free = (size: string): Call => ['freeSpots', [size]];

interface Input {
  /** "in PLATE kind minute" or "out TICKET minute" */
  events: string[];
}

// The animated garage: two floors, each with 1 small, 2 medium, 1 large spot.
const FLOORS = [[1, 2, 1], [1, 2, 1]];
const LABELS = ['S', 'M', 'M', 'L'];
const SIZE_OF = [0, 1, 1, 2];
const NEED: Record<string, number> = { bike: 0, car: 1, truck: 2 };
const RATE: Record<string, number> = { bike: 1, car: 3, truck: 5 };
const WORD = ['small', 'medium', 'large'];

const parse = (e: string) => e.trim().split(/\s+/);
const toCall = (e: string): Call => {
  const p = parse(e);
  return p[0] === 'in' ? park(p[1], p[2], Number(p[3])) : leave(p[1], Number(p[2]));
};

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Fill up', input: { events: ['in AA car 0', 'in BB car 5', 'in CC car 9', 'in DD car 12', 'in EE car 20', 'in FF truck 25', 'in GG truck 30', 'out T1 95', 'in HH car 100'] } },
    { label: 'Bikes and bad tickets', input: { events: ['in AA bike 0', 'in BB bike 1', 'in CC bike 2', 'out T1 8', 'out T1 9', 'out T3 130'] } },
  ],
  validate: ({ events }) => {
    if (!Array.isArray(events) || events.length < 1 || events.length > 12) return 'Use 1 to 12 events.';
    const ok = events.every((e) => /^\s*(in\s+\w{1,4}\s+(bike|car|truck)\s+\d{1,4}|out\s+T\d{1,2}\s+\d{1,4})\s*$/.test(e));
    return ok ? null : 'Each event is "in PLATE bike|car|truck MINUTE" or "out T1 MINUTE".';
  },
  args: ({ events }) => run(FLOORS, events.map(toCall)),
  frames: ({ events }) => {
    const frames: Frame[] = [];
    const taken: (string | null)[] = Array(8).fill(null);
    const tickets = new Map<string, { plate: string; kind: string; index: number; entered: number }>();
    const answers: unknown[] = [null];
    let issued = 0;
    const label = (i: number) => `${Math.floor(i / 4) + 1}-${LABELS[i % 4]}${i % 4 === 2 ? 2 : 1}`;

    const show = (title: string, note: string, code: Frame['code'], hot: number | null, tone: 'active' | 'done' | 'bad' = 'active') => {
      const tones: Record<string, 'idle' | 'active' | 'done' | 'bad' | 'alt'> = {};
      taken.forEach((v, i) => {
        if (v) tones[`${Math.floor(i / 4)},${i % 4}`] = 'alt';
      });
      if (hot !== null) tones[`${Math.floor(hot / 4)},${hot % 4}`] = tone;
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'grid',
            label: 'Garage',
            cells: [0, 1].map((f) => [0, 1, 2, 3].map((c) => taken[f * 4 + c] ?? 'free')),
            rowLabels: ['Floor 1', 'Floor 2'],
            colLabels: LABELS,
            tones,
          },
          { kind: 'map', label: 'Open tickets', entries: [...tickets].map(([id, t]) => ({ key: id, value: `${t.plate} at ${label(t.index)}` })) },
        ],
      });
    };

    show('An empty garage', 'Each floor has one small, two medium and one large spot. There is one heap of free spots per size.', undefined, null);
    for (const event of events) {
      const p = parse(event);
      if (p[0] === 'in') {
        const [, plate, kind] = p;
        const now = Number(p[3]);
        if ([...tickets.values()].some((t) => t.plate === plate)) {
          answers.push(null);
          show(`${plate} is already inside`, 'A plate can hold only one spot, so the entry is refused.', { ts: 'if (this.inside.has(plate)) return null;', py: 'if plate in self.inside:' }, null);
          continue;
        }
        let index = -1;
        for (let size = NEED[kind]; size < 3 && index < 0; size++) {
          index = taken.findIndex((v, i) => v === null && SIZE_OF[i % 4] === size);
        }
        if (index < 0) {
          answers.push(null);
          show(`No room for ${kind} ${plate}`, `Every size from ${WORD[NEED[kind]]} upward is full. Smaller free spots do not count.`, { ts: 'return null;', py: 'return None@@2' }, null);
          continue;
        }
        const size = SIZE_OF[index % 4];
        issued += 1;
        const id = `T${issued}`;
        taken[index] = plate;
        tickets.set(id, { plate, kind, index, entered: now });
        answers.push([id, label(index)]);
        show(
          `${kind} ${plate} takes ${label(index)}`,
          size === NEED[kind]
            ? `The smallest size that fits is free. The heap hands out the lowest floor first. Ticket ${id}, minute ${now}.`
            : `No ${WORD[NEED[kind]]} spot is left, so it moves up to a ${WORD[size]} one. Ticket ${id}, minute ${now}.`,
          { ts: 'const index = this.free[size].pop()!;', py: 'index = heapq.heappop(self.free[size])' },
          index,
          'done'
        );
      } else {
        const id = p[1];
        const stay = tickets.get(id);
        if (!stay) {
          answers.push(-1);
          show(`Ticket ${id} is not open`, 'Unknown or already used. Nothing changes and the answer is -1.', { ts: 'if (!stay) return -1;', py: 'return -1' }, null);
          continue;
        }
        const minutes = Number(p[2]) - stay.entered;
        const fee = minutes <= 10 ? 0 : Math.ceil(minutes / 60) * RATE[stay.kind];
        tickets.delete(id);
        taken[stay.index] = null;
        answers.push(fee);
        show(
          `${stay.plate} leaves and pays ${fee}`,
          fee === 0 ? `${minutes} minutes is inside the 10 minute grace period. Spot ${label(stay.index)} returns to its heap.` : `${minutes} minutes is ${Math.ceil(minutes / 60)} started hour(s) at ${RATE[stay.kind]} each. Spot ${label(stay.index)} returns to its heap.`,
          { ts: 'this.free[this.spots[stay.index].size].push(stay.index);', py: 'heapq.heappush(self.free[self.spots[index].size], index)' },
          stay.index,
          'active'
        );
      }
    }
    frames[frames.length - 1].result = answers;
    return frames;
  },
};

const test = (id: string, name: string, inputDisplay: string, floors: number[][], calls: Call[], expected: unknown[]) => ({
  id,
  name,
  inputDisplay,
  args: run(floors, calls),
  expected: [null, ...expected],
});

const spec: CodingSpec = {
  id: 'low-level-design/problem-breakdowns/parking-lot',
  title: 'Parking Lot',
  entryFnName: 'ParkingLot',
  defaultLang: 'python',
  io: { className: 'ParkingLot' },
  starterFiles: {
    python: [
      { path: 'spots.py', content: pySpots },
      { path: 'fees.py', content: pyFees },
      { path: 'solution.py', content: pySolution },
    ],
    typescript: [
      { path: 'spots.ts', content: tsSpots },
      { path: 'fees.ts', content: tsFees },
      { path: 'solution.ts', content: tsSolution },
    ],
  },
  testCases: [
    test('basic', 'Park and pay', 'car in at 0, out at 130', [[0, 1, 0]], [park('AA', 'car', 0), leave('T1', 130)], [['T1', '1-M1'], 9]),
    test('spill', 'Car spills into a large spot', 'two cars, one medium spot', [[0, 1, 1]], [park('AA', 'car', 0), park('BB', 'car', 1), park('CC', 'truck', 2)], [['T1', '1-M1'], ['T2', '1-L1'], null]),
    test('floors', 'Lowest floor first, reused after leaving', '2 floors', [[0, 1, 0], [0, 1, 0]], [park('AA', 'car', 0), park('BB', 'car', 0), leave('T1', 60), park('CC', 'car', 61)], [['T1', '1-M1'], ['T2', '2-M1'], 3, ['T3', '1-M1']]),
    test('nosmall', 'A truck never takes a smaller spot', 'small and medium only', [[2, 2, 0]], [park('AA', 'truck', 0), free('S'), free('M')], [null, 2, 2]),
    test('grace', 'Grace period and hour boundaries', '10, 11 and 61 minutes', [[3, 0, 0]], [park('A', 'bike', 0), park('B', 'bike', 0), park('C', 'bike', 0), leave('T1', 10), leave('T2', 11), leave('T3', 61)], [['T1', '1-S1'], ['T2', '1-S2'], ['T3', '1-S3'], 0, 1, 2]),
    test('bad', 'Used and unknown tickets, duplicate plate', 'leave twice', [[0, 2, 0]], [park('AA', 'car', 0), park('AA', 'car', 1), leave('T1', 5), leave('T1', 6), leave('T9', 7), free('M')], [['T1', '1-M1'], null, 0, -1, -1, 2]),
  ],
  complexity: { bruteForce: 'O(n) per entry by scanning all n spots', optimal: 'O(log n) park and leave, O(n) space' },
  trace,
};

export default spec;
