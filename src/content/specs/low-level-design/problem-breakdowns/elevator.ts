import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  cars: number[];
  events: string[];
}

const FLOORS = 8;
const CAR = 0;
type Stop = [floor: number, kind: number]; // kind: 1 up call, -1 down call, 0 car button
interface Car {
  floor: number;
  direction: number;
  stops: Stop[];
}

const has = (car: Car, floor: number, kind: number) => car.stops.some(([f, k]) => f === floor && k === kind);
const heading = (car: Car) => {
  if (car.direction !== 0 || car.stops.length === 0) return car.direction;
  const [floor] = [...car.stops].sort((a, b) => Math.abs(a[0] - car.floor) - Math.abs(b[0] - car.floor) || a[0] - b[0])[0];
  return floor >= car.floor ? 1 : -1;
};
const cost = (car: Car, floor: number, direction: number) => {
  const d = heading(car);
  if (d === 0) return Math.abs(floor - car.floor);
  if (direction === d && (floor - car.floor) * d >= 0) return Math.abs(floor - car.floor);
  const far = (d === 1 ? Math.max : Math.min)(car.floor, floor, ...car.stops.map(([f]) => f));
  return Math.abs(far - car.floor) + Math.abs(far - floor);
};

/** One tick of one car. Returns a sentence about the rule that fired. */
const move = (car: Car): { text: string; opened: boolean } => {
  if (car.stops.length === 0) {
    car.direction = 0;
    return { text: 'idle', opened: false };
  }
  let d = heading(car);
  const ahead = () => car.stops.some(([f]) => (f - car.floor) * d > 0);
  if (!ahead() && !has(car, car.floor, d) && !has(car, car.floor, CAR)) d = -d;
  car.direction = d;
  if (has(car, car.floor, d) || has(car, car.floor, CAR)) {
    car.stops = car.stops.filter(([f, k]) => !(f === car.floor && (k === d || k === CAR)));
    return { text: `opens at ${car.floor}`, opened: true };
  }
  if (ahead()) {
    car.floor += d;
    return { text: `${d === 1 ? 'up' : 'down'} to ${car.floor}`, opened: false };
  }
  return { text: 'waits', opened: false };
};

const parse = (event: string): { op: 'call' | 'press' | 'step'; args: unknown[]; times: number } => {
  const [verb, a, b] = event.trim().split(/\s+/);
  if (verb === 'call') return { op: 'call', args: [Number(a), b], times: 1 };
  if (verb === 'press') return { op: 'press', args: [Number(a), Number(b)], times: 1 };
  return { op: 'step', args: [], times: Number(a) };
};

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Two cars', input: { cars: [0, 7], events: ['call 3 up', 'call 5 down', 'step 3', 'press 0 6', 'call 1 up', 'step 5'] } },
    { label: 'Wrong-way call waits', input: { cars: [0], events: ['press 0 6', 'step 2', 'call 4 down', 'step 8'] } },
  ],
  validate: ({ cars, events }) => {
    if (!Array.isArray(cars) || cars.length < 1 || cars.length > 3 || cars.some((f) => !Number.isInteger(f) || f < 0 || f >= FLOORS)) return 'Use 1 to 3 cars on floors 0 to 7.';
    if (!Array.isArray(events) || events.length < 1 || events.length > 10 || events.some((e) => !/^(call [0-7] (up|down)|press [0-2] [0-7]|step ([1-9]|1[0-2]))$/.test(e))) return 'Events look like "call 3 up", "press 0 6" or "step 4" (up to 10).';
    if (events.some((e) => e.startsWith('press') && Number(e.split(' ')[1]) >= cars.length)) return 'A press names a car that does not exist.';
    const ticks = events.reduce((n, e) => n + (e.startsWith('step') ? Number(e.split(' ')[1]) : 1), 0);
    return ticks > 30 ? 'Keep the total at 30 events and ticks or fewer.' : null;
  },
  args: ({ cars, events }) => {
    const calls = events.map(parse).flatMap((e) => Array.from({ length: e.times }, () => e));
    return [['ElevatorController', ...calls.map((c) => c.op)], [[FLOORS, cars], ...calls.map((c) => c.args)]];
  },
  frames: ({ cars: start, events }) => {
    const frames: Frame[] = [];
    const cars: Car[] = start.map((floor) => ({ floor, direction: 0, stops: [] }));
    const results: unknown[] = [null];
    let tick = 0;

    const show = (title: string, note: string, code: Frame['code'], lit: number[] = [], opened: number[] = []) => {
      const cells: string[][] = [];
      const tones: Record<string, Tone> = {};
      for (let f = FLOORS - 1; f >= 0; f--) {
        const r = cells.length;
        cells.push(
          cars.map((car, i) => {
            const stops = car.stops.filter(([floor]) => floor === f).map(([, k]) => (k === 1 ? '↑' : k === -1 ? '↓' : '•')).join('');
            const here = car.floor === f;
            if (here) tones[`${r},${i}`] = opened.includes(i) ? 'done' : lit.includes(i) ? 'active' : 'alt';
            else if (stops) tones[`${r},${i}`] = 'compare';
            return here ? `[${car.direction === 1 ? '▲' : car.direction === -1 ? '▼' : '■'}]${stops}` : stops || '·';
          })
        );
      }
      frames.push({
        title,
        note,
        code,
        panels: [{ kind: 'grid', label: 'Shaft: [car], ↑↓ hall call, • car button', cells, tones, rowLabels: Array.from({ length: FLOORS }, (_, i) => String(FLOORS - 1 - i)), colLabels: cars.map((_, i) => `car ${i}`) }],
        vars: { tick },
      });
    };

    for (const event of events) {
      const e = parse(event);
      if (e.op === 'call') {
        const [floor, way] = e.args as [number, string];
        const d = way === 'up' ? 1 : -1;
        if ((floor === 0 && d === -1) || (floor === FLOORS - 1 && d === 1)) {
          results.push(-1);
          show(`No ${way} button on floor ${floor}`, 'The call is rejected.', { ts: 'if (!this.isFloor(floor) || !this.isFloor(floor + direction)) return -1;', py: 'return -1' });
          continue;
        }
        const costs = cars.map((c) => cost(c, floor, d));
        const best = costs.indexOf(Math.min(...costs));
        show(`Hall call: floor ${floor}, going ${way}`, `Estimated floors to travel: ${costs.map((c, i) => `car ${i} = ${c}`).join(', ')}.`, { ts: 'const costs = this.cars.map((car) => car.cost(floor, direction));', py: 'costs = [car.cost(floor, direction) for car in self.cars]' }, cars.map((_, i) => i));
        if (!has(cars[best], floor, d)) cars[best].stops.push([floor, d]);
        results.push(best);
        show(`Car ${best} takes it`, 'Lowest cost wins, ties go to the lower number. The call becomes one stop on that car.', { ts: 'this.cars[best].add(floor, direction);', py: 'self.cars[best].add(floor, direction)' }, [best]);
      } else if (e.op === 'press') {
        const [car, floor] = e.args as [number, number];
        if (!has(cars[car], floor, CAR)) cars[car].stops.push([floor, CAR]);
        results.push(true);
        show(`Button ${floor} pressed in car ${car}`, 'A car button has no direction: stop there whichever way the car is going.', { ts: 'this.cars[car].add(floor, CAR);', py: 'self.cars[car].add(floor, CAR)' }, [car]);
      } else {
        for (let t = 0; t < e.times; t++) {
          tick++;
          const did = cars.map(move);
          results.push(cars.map((c) => c.floor));
          const opened = did.flatMap((x, i) => (x.opened ? [i] : []));
          if (cars.every((c, i) => did[i].text === 'idle' && c.stops.length === 0) && t > 0) continue;
          const passing = cars.some((c) => c.stops.some(([f, k]) => f === c.floor && k !== CAR && k !== c.direction));
          show(
            `Tick ${tick}: ${did.map((x, i) => `car ${i} ${x.text}`).join(', ')}`,
            opened.length
              ? 'A stop is served when it is a car button or a call going the same way. Serving costs one tick.'
              : passing
                ? 'This car passes a waiting call: it wants the other direction and there is still work ahead.'
                : 'Keep going while anything lies ahead, turn only when nothing does, rest when there is nothing at all.',
            { ts: 'this.cars.forEach((car) => car.step());', py: 'car.step()' },
            [],
            opened
          );
        }
      }
    }
    frames[frames.length - 1].result = results;
    return frames;
  },
};

const run = (floors: number, cars: number[], ...calls: [string, unknown[], unknown][]) => ({
  args: [['ElevatorController', ...calls.map((c) => c[0])], [[floors, cars], ...calls.map((c) => c[1])]],
  expected: [null, ...calls.map((c) => c[2])],
});
const ticks = (...floors: number[][]): [string, unknown[], unknown][] => floors.map((f) => ['step', [], f]);

const spec: CodingSpec = {
  id: 'low-level-design/problem-breakdowns/elevator',
  title: 'Elevator',
  entryFnName: 'ElevatorController',
  defaultLang: 'python',
  io: { className: 'ElevatorController' },
  starterFiles: {
    python: [
      {
        path: 'solution.py',
        content: `CAR = 0  # stop kinds: CAR button, 1 = up call, -1 = down call


class Elevator:
    def __init__(self, floor: int):
        self.floor = floor
        self.direction = 0  # 1 up, -1 down, 0 idle
        self.stops = set()  # of (floor, kind)

    def add(self, floor: int, kind: int) -> None:
        self.stops.add((floor, kind))

    def heading(self) -> int:
        """Where the car is going, even before its first step."""
        if self.direction or not self.stops:
            return self.direction
        floor, _ = min(self.stops, key=lambda s: (abs(s[0] - self.floor), s[0]))
        return 1 if floor >= self.floor else -1

    def step(self) -> None:
        """One tick: open the doors, or move one floor, or rest."""
        if not self.stops:
            self.direction = 0
            return
        d = self.heading()
        ahead = any((f - self.floor) * d > 0 for f, _ in self.stops)
        here = {(self.floor, CAR), (self.floor, d)}
        if not ahead and not self.stops & here:
            d = -d
            ahead = any((f - self.floor) * d > 0 for f, _ in self.stops)
            here = {(self.floor, CAR), (self.floor, d)}
        self.direction = d
        if self.stops & here:
            self.stops -= here
        elif ahead:
            self.floor += d

    def cost(self, floor: int, direction: int) -> int:
        """Rough number of floors to travel before serving this call."""
        d = self.heading()
        if d == 0 or (direction == d and (floor - self.floor) * d >= 0):
            return abs(floor - self.floor)
        end = max if d == 1 else min
        far = end([self.floor, floor] + [f for f, _ in self.stops])
        return abs(far - self.floor) + abs(far - floor)


class ElevatorController:
    """Floors are numbered from 0. cars lists where each car starts."""

    def __init__(self, floors: int, cars: list[int]):
        self.floors = floors
        self.cars = [Elevator(f) for f in cars]

    def call(self, floor: int, way: str) -> int:
        """Hall button. Returns the car that will come, or -1."""
        direction = 1 if way == "up" else -1
        if not self._is_floor(floor) or not self._is_floor(floor + direction):
            return -1
        costs = [car.cost(floor, direction) for car in self.cars]
        best = costs.index(min(costs))
        self.cars[best].add(floor, direction)
        return best

    def press(self, car: int, floor: int) -> bool:
        """Floor button inside a car."""
        if not 0 <= car < len(self.cars) or not self._is_floor(floor):
            return False
        self.cars[car].add(floor, CAR)
        return True

    def step(self) -> list[int]:
        for car in self.cars:
            car.step()
        return [car.floor for car in self.cars]

    def _is_floor(self, floor: int) -> bool:
        return 0 <= floor < self.floors
`,
      },
    ],
    typescript: [
      {
        path: 'solution.ts',
        content: `const CAR = 0; // stop kinds: CAR button, 1 = up call, -1 = down call

class Elevator {
  private direction = 0; // 1 up, -1 down, 0 idle
  private stops = new Map<string, [floor: number, kind: number]>();

  constructor(public floor: number) {}

  add(floor: number, kind: number): void {
    this.stops.set(\`\${floor},\${kind}\`, [floor, kind]);
  }

  /** Where the car is going, even before its first step. */
  private heading(): number {
    if (this.direction !== 0 || this.stops.size === 0) return this.direction;
    const [floor] = [...this.stops.values()].sort(
      (a, b) => Math.abs(a[0] - this.floor) - Math.abs(b[0] - this.floor) || a[0] - b[0],
    )[0];
    return floor >= this.floor ? 1 : -1;
  }

  /** One tick: open the doors, or move one floor, or rest. */
  step(): void {
    if (this.stops.size === 0) {
      this.direction = 0;
      return;
    }
    let d = this.heading();
    const ahead = () => [...this.stops.values()].some(([f]) => (f - this.floor) * d > 0);
    const here = () => [\`\${this.floor},\${CAR}\`, \`\${this.floor},\${d}\`].filter((k) => this.stops.has(k));
    if (!ahead() && here().length === 0) d = -d;
    this.direction = d;
    const served = here();
    if (served.length > 0) {
      served.forEach((k) => this.stops.delete(k));
    } else if (ahead()) {
      this.floor += d;
    }
  }

  /** Rough number of floors to travel before serving this call. */
  cost(floor: number, direction: number): number {
    const d = this.heading();
    if (d === 0 || (direction === d && (floor - this.floor) * d >= 0)) {
      return Math.abs(floor - this.floor);
    }
    const floors = [this.floor, floor, ...[...this.stops.values()].map(([f]) => f)];
    const far = d === 1 ? Math.max(...floors) : Math.min(...floors);
    return Math.abs(far - this.floor) + Math.abs(far - floor);
  }
}

export class ElevatorController {
  private cars: Elevator[];

  constructor(private floors: number, cars: number[]) {
    this.cars = cars.map((floor) => new Elevator(floor));
  }

  /** Hall button. Returns the car that will come, or -1. */
  call(floor: number, way: string): number {
    const direction = way === 'up' ? 1 : -1;
    if (!this.isFloor(floor) || !this.isFloor(floor + direction)) return -1;
    const costs = this.cars.map((car) => car.cost(floor, direction));
    const best = costs.indexOf(Math.min(...costs));
    this.cars[best].add(floor, direction);
    return best;
  }

  /** Floor button inside a car. */
  press(car: number, floor: number): boolean {
    if (car < 0 || car >= this.cars.length || !this.isFloor(floor)) return false;
    this.cars[car].add(floor, CAR);
    return true;
  }

  step(): number[] {
    this.cars.forEach((car) => car.step());
    return this.cars.map((car) => car.floor);
  }

  private isFloor(floor: number): boolean {
    return floor >= 0 && floor < this.floors;
  }
}
`,
      },
    ],
  },
  stub: {
    python: `class Elevator:
    def __init__(self, floor: int):
        # Your code here
        pass

    def step(self) -> None:
        """One tick: open the doors, or move one floor, or rest."""
        # Your code here
        pass


class ElevatorController:
    """Floors are numbered from 0. cars lists where each car starts."""

    def __init__(self, floors: int, cars: list[int]):
        # Your code here
        pass

    def call(self, floor: int, way: str) -> int:
        """Hall button ("up" or "down"). Returns the car that will come, or -1."""
        # Your code here
        pass

    def press(self, car: int, floor: int) -> bool:
        # Your code here
        pass

    def step(self) -> list[int]:
        """Advances every car one tick and returns their floors."""
        # Your code here
        pass
`,
    typescript: `class Elevator {
  constructor(public floor: number) {}

  /** One tick: open the doors, or move one floor, or rest. */
  step(): void {
    // Your code here
  }
}

export class ElevatorController {
  constructor(floors: number, cars: number[]) {
    // Your code here
  }

  /** Hall button ('up' or 'down'). Returns the car that will come, or -1. */
  call(floor: number, way: string): number {
    throw new Error('Not solved yet');
  }

  press(car: number, floor: number): boolean {
    throw new Error('Not solved yet');
  }

  /** Advances every car one tick and returns their floors. */
  step(): number[] {
    throw new Error('Not solved yet');
  }
}
`,
  },
  testCases: [
    { id: 'ride', name: 'Call, board, ride', inputDisplay: 'one car', ...run(6, [0], ['call', [2, 'up'], 0], ...ticks([1], [2], [2]), ['press', [0, 4], true], ...ticks([3], [4], [4], [4])) },
    { id: 'near', name: 'Nearest idle car', inputDisplay: 'cars at 0 and 9', ...run(10, [0, 9], ['call', [7, 'down'], 1], ['call', [1, 'up'], 0], ...ticks([1, 8], [1, 7], [1, 7])) },
    { id: 'wrong', name: 'Wrong-way call waits', inputDisplay: 'down call on the way up', ...run(8, [0], ['press', [0, 5], true], ...ticks([1]), ['call', [3, 'down'], 0], ...ticks([2], [3], [4], [5], [5], [4], [3], [3])) },
    { id: 'both', name: 'Both directions at one floor', inputDisplay: 'up and down at 2', ...run(5, [2], ['call', [2, 'up'], 0], ['call', [2, 'down'], 0], ...ticks([2], [2], [2])) },
    { id: 'busy', name: 'Idle car beats a busy one', inputDisplay: 'car 0 heading up', ...run(10, [0, 5], ['press', [0, 9], true], ...ticks([1, 5]), ['call', [0, 'up'], 1], ...ticks([2, 4])) },
    { id: 'bad', name: 'Invalid requests', inputDisplay: 'off the building', ...run(4, [0], ['call', [3, 'up'], -1], ['call', [0, 'down'], -1], ['call', [9, 'down'], -1], ['press', [1, 2], false], ['press', [0, 4], false], ['step', [], [0]]) },
  ],
  complexity: { bruteForce: 'First come, first served: travel grows with every zigzag', optimal: 'O(cars × stops) per call, O(stops) per car per tick' },
  trace,
};

export default spec;
