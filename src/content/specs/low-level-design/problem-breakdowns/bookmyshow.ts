import type { CodingSpec } from '@/content/specs/types';
import { toneMap } from '@/visuals/algo/build';
import type { AlgoTrace, Frame } from '@/visuals/algo/types';

interface Input {
  seatsPerRow: number;
  actions: string[];
}

const ROWS = 3;
const LETTERS = 'ABC';

const parse = (action: string): [string, unknown[]] => {
  const [verb, rest] = action.trim().split(/\s+/);
  return verb === 'book' ? ['book', ['s1', rest.split(',')]] : ['cancel', [rest]];
};

const calls = ({ seatsPerRow, actions }: Input): [string[], unknown[][]] => {
  const parsed = actions.map(parse);
  return [
    ['BookingSystem', 'addShow', ...parsed.map((p) => p[0])],
    [[], ['s1', 'Orion', 'Night Train', ROWS, seatsPerRow], ...parsed.map((p) => p[1])],
  ];
};

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Two buyers, one seat', input: { seatsPerRow: 5, actions: ['book B2,B3', 'book B3,B4', 'book B4,B5', 'cancel R1', 'book B3'] } },
    { label: 'Bad seat lists', input: { seatsPerRow: 4, actions: ['book A1,A1', 'book D1', 'book A1,A9', 'book A1', 'cancel R7'] } },
  ],
  validate: ({ seatsPerRow, actions }) =>
    !Number.isInteger(seatsPerRow) || seatsPerRow < 1 || seatsPerRow > 8
      ? 'Use 1 to 8 seats per row.'
      : !Array.isArray(actions) || actions.length < 1 || actions.length > 7 || actions.some((a) => !/^(book [A-Z]\d(,[A-Z]\d){0,4}|cancel R\d)$/.test(a))
        ? 'Actions look like "book A1,A2" or "cancel R1" (up to 7).'
        : null,
  args: calls,
  frames: ({ seatsPerRow, actions }) => {
    const frames: Frame[] = [];
    const owner = new Map<string, string>();
    const bookings = new Map<string, string[]>();
    const results: unknown[] = [null, null];
    let next = 1;

    const cell = (seat: string) => `${LETTERS.indexOf(seat[0])},${Number(seat.slice(1)) - 1}`;
    const valid = (seat: string) => /^[A-C]\d+$/.test(seat) && Number(seat.slice(1)) >= 1 && Number(seat.slice(1)) <= seatsPerRow;
    const show = (title: string, note: string, code: Frame['code'], asked: string[] = [], bad: string[] = [], won: string[] = []) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'grid',
            label: 'Night Train, 19:30 (cells show the owning reservation)',
            cells: Array.from({ length: ROWS }, (_, r) => Array.from({ length: seatsPerRow }, (_, c) => owner.get(`${LETTERS[r]}${c + 1}`) ?? '·')),
            tones: toneMap([...owner.keys()].map(cell), 'alt', asked.filter(valid).map(cell), 'compare', won.map(cell), 'done', bad.filter(valid).map(cell), 'bad'),
            rowLabels: [...LETTERS],
            colLabels: Array.from({ length: seatsPerRow }, (_, c) => String(c + 1)),
          },
        ],
        vars: { free: ROWS * seatsPerRow - owner.size },
      });
    };

    show('An empty showtime', 'Each showtime has its own seat map. The same physical seat B3 at 21:00 is a different thing.', { ts: 'this.shows.set(showId, new Showtime(showId, theater, movie, rows, perRow));', py: 'self.shows[show_id] = Showtime(show_id, theater, movie, rows, per_row)' });

    for (const action of actions) {
      const [verb, args] = parse(action);
      if (verb === 'book') {
        const seats = args[1] as string[];
        show(`Request: ${seats.join(', ')}`, 'Take this showtime\'s lock. Every seat is checked before any seat is written.', { ts: 'for (const seat of seats) {', py: 'for seat in seats:' }, seats);
        const blocked = seats.filter((s) => !valid(s) || owner.has(s));
        const repeated = new Set(seats).size !== seats.length;
        if (repeated || blocked.length) {
          results.push(null);
          const why = repeated ? 'The same seat is listed twice.' : `${blocked.join(', ')} ${blocked.every(valid) ? 'already belongs to someone' : 'cannot be booked'}.`;
          show('Refused as a whole', `${why} Nothing was written, so no seat is left half booked.`, repeated ? { ts: 'if (new Set(seats).size !== seats.length) return null;', py: 'if len(set(seats)) != len(seats):' } : { ts: 'if (!show.isFree(seat)) return null;', py: 'if not show.is_free(seat):' }, seats, repeated ? seats : blocked);
          continue;
        }
        const id = `R${next++}`;
        seats.forEach((s) => owner.set(s, id));
        bookings.set(id, seats);
        results.push(id);
        show(`All free: ${id} gets ${seats.join(', ')}`, 'Write them all before releasing the lock. The next buyer sees either none or all of them.', { ts: 'show.take(seats, id);', py: 'show.take(seats, reservation.id)' }, [], [], seats);
      } else {
        const id = args[0] as string;
        const seats = bookings.get(id);
        if (!seats) {
          results.push(false);
          show(`${id}: nothing to cancel`, 'Unknown, or already cancelled. Removing the record first means a double click frees seats only once.', { ts: 'if (!found) return false;', py: 'return False' });
          continue;
        }
        bookings.delete(id);
        seats.forEach((s) => owner.delete(s));
        results.push(true);
        show(`Cancel ${id}: ${seats.join(', ')} are free again`, 'The reservation remembers its seats, so there is no search.', { ts: 'found.show.release(found.seats, reservationId);', py: 'found.show.release(found.seats, found.id)' });
      }
    }
    frames[frames.length - 1].result = results;
    return frames;
  },
};

const run = (...list: [string, unknown[], unknown][]) => ({
  args: [['BookingSystem', ...list.map((c) => c[0])], [[], ...list.map((c) => c[1])]],
  expected: [null, ...list.map((c) => c[2])],
});
const add = (id: string, movie: string, rows: number, perRow: number): [string, unknown[], unknown] => ['addShow', [id, 'Orion', movie, rows, perRow], null];
const book = (id: string, seats: string[], res: string | null): [string, unknown[], unknown] => ['book', [id, seats], res];

const spec: CodingSpec = {
  id: 'low-level-design/problem-breakdowns/bookmyshow',
  title: 'Movie Ticket Booking',
  entryFnName: 'BookingSystem',
  defaultLang: 'python',
  io: { className: 'BookingSystem' },
  starterFiles: {
    python: [
      {
        path: 'showtime.py',
        content: `import threading


class Showtime:
    """One screening and who holds each of its seats. Seats look like "B3"."""

    def __init__(self, show_id, theater, movie, rows: int, per_row: int):
        self.id = show_id
        self.theater = theater
        self.movie = movie
        self.seats = {
            f"{chr(65 + r)}{n}" for r in range(rows) for n in range(1, per_row + 1)
        }
        self.taken = {}  # seat -> reservation id
        self.lock = threading.Lock()

    def is_free(self, seat: str) -> bool:
        return seat in self.seats and seat not in self.taken

    def take(self, seats, reservation_id) -> None:
        for seat in seats:
            self.taken[seat] = reservation_id

    def release(self, seats, reservation_id) -> None:
        for seat in seats:
            if self.taken.get(seat) == reservation_id:
                del self.taken[seat]

    def free_count(self) -> int:
        return len(self.seats) - len(self.taken)


class Reservation:
    def __init__(self, reservation_id, show: Showtime, seats):
        self.id = reservation_id
        self.show = show
        self.seats = list(seats)
`,
      },
      {
        path: 'solution.py',
        content: `import itertools

from showtime import Showtime, Reservation


class BookingSystem:
    """Entry point: finds showtimes, books seats and cancels."""

    def __init__(self):
        self.shows = {}
        self.reservations = {}
        self.ids = itertools.count(1)

    def add_show(self, show_id, theater, movie, rows: int, per_row: int) -> None:
        self.shows[show_id] = Showtime(show_id, theater, movie, rows, per_row)

    def find(self, title: str) -> list:
        """Ids of showtimes whose movie title contains the text."""
        needle = title.lower()
        return [s.id for s in self.shows.values() if needle in s.movie.lower()]

    def book(self, show_id, seats: list):
        """All seats or none. Returns a reservation id, or None."""
        show = self.shows.get(show_id)
        if show is None or not seats:
            return None
        with show.lock:
            if len(set(seats)) != len(seats):
                return None
            for seat in seats:
                if not show.is_free(seat):
                    return None
            reservation = Reservation(f"R{next(self.ids)}", show, seats)
            show.take(seats, reservation.id)
        self.reservations[reservation.id] = reservation
        return reservation.id

    def cancel(self, reservation_id) -> bool:
        found = self.reservations.pop(reservation_id, None)
        if found is None:
            return False
        with found.show.lock:
            found.show.release(found.seats, found.id)
        return True

    def free_seats(self, show_id) -> int:
        show = self.shows.get(show_id)
        return show.free_count() if show else 0
`,
      },
    ],
    typescript: [
      {
        path: 'showtime.ts',
        content: `/** One screening and who holds each of its seats. Seats look like "B3". */
export class Showtime {
  private seats = new Set<string>();
  private taken = new Map<string, string>(); // seat -> reservation id

  constructor(readonly id: string, readonly theater: string, readonly movie: string, rows: number, perRow: number) {
    for (let r = 0; r < rows; r++) {
      for (let n = 1; n <= perRow; n++) this.seats.add(\`\${String.fromCharCode(65 + r)}\${n}\`);
    }
  }

  isFree(seat: string): boolean {
    return this.seats.has(seat) && !this.taken.has(seat);
  }

  take(seats: string[], reservationId: string): void {
    seats.forEach((seat) => this.taken.set(seat, reservationId));
  }

  release(seats: string[], reservationId: string): void {
    for (const seat of seats) {
      if (this.taken.get(seat) === reservationId) this.taken.delete(seat);
    }
  }

  freeCount(): number {
    return this.seats.size - this.taken.size;
  }
}

export interface Reservation {
  id: string;
  show: Showtime;
  seats: string[];
}
`,
      },
      {
        path: 'solution.ts',
        content: `import { Reservation, Showtime } from './showtime';

export class BookingSystem {
  private shows = new Map<string, Showtime>();
  private reservations = new Map<string, Reservation>();
  private nextId = 1;

  addShow(showId: string, theater: string, movie: string, rows: number, perRow: number): void {
    this.shows.set(showId, new Showtime(showId, theater, movie, rows, perRow));
  }

  /** Ids of showtimes whose movie title contains the text. */
  find(title: string): string[] {
    const needle = title.toLowerCase();
    return [...this.shows.values()].filter((s) => s.movie.toLowerCase().includes(needle)).map((s) => s.id);
  }

  /** All seats or none. No await inside, so nothing can run between check and write. */
  book(showId: string, seats: string[]): string | null {
    const show = this.shows.get(showId);
    if (!show || seats.length === 0) return null;
    if (new Set(seats).size !== seats.length) return null;
    for (const seat of seats) {
      if (!show.isFree(seat)) return null;
    }
    const id = \`R\${this.nextId++}\`;
    show.take(seats, id);
    this.reservations.set(id, { id, show, seats: [...seats] });
    return id;
  }

  cancel(reservationId: string): boolean {
    const found = this.reservations.get(reservationId);
    if (!found) return false;
    this.reservations.delete(reservationId);
    found.show.release(found.seats, reservationId);
    return true;
  }

  freeSeats(showId: string): number {
    return this.shows.get(showId)?.freeCount() ?? 0;
  }
}
`,
      },
    ],
  },
  testCases: [
    { id: 'flow', name: 'Search and book', inputDisplay: 'find, book 2', ...run(add('s1', 'Night Train', 2, 4), add('s2', 'Paper Moons', 2, 4), ['find', ['train'], ['s1']], book('s1', ['A1', 'A2'], 'R1'), ['freeSeats', ['s1'], 6], ['freeSeats', ['s2'], 8]) },
    { id: 'clash', name: 'All or nothing', inputDisplay: 'overlap on B2', ...run(add('s1', 'Night Train', 2, 3), book('s1', ['B1', 'B2'], 'R1'), book('s1', ['B2', 'B3'], null), ['freeSeats', ['s1'], 4], book('s1', ['B3'], 'R2')) },
    { id: 'cancel', name: 'Cancel twice', inputDisplay: 'seats return once', ...run(add('s1', 'Night Train', 1, 2), book('s1', ['A1'], 'R1'), ['cancel', ['R1'], true], book('s1', ['A1'], 'R2'), ['cancel', ['R1'], false], ['freeSeats', ['s1'], 1]) },
    { id: 'bad', name: 'Bad requests', inputDisplay: 'no such seat', ...run(add('s1', 'Night Train', 1, 2), book('s1', ['A3'], null), book('s1', ['A1', 'A1'], null), book('s1', [], null), book('nope', ['A1'], null), ['freeSeats', ['s1'], 2]) },
    { id: 'apart', name: 'Showtimes are separate', inputDisplay: 'A1 twice', ...run(add('s1', 'Night Train', 1, 2), add('s2', 'Night Train', 1, 2), book('s1', ['A1'], 'R1'), book('s2', ['A1'], 'R2'), ['find', ['NIGHT'], ['s1', 's2']], ['find', ['zzz'], []]) },
  ],
  complexity: { bruteForce: 'O(all bookings) to check whether a seat is free', optimal: 'O(k) to book or cancel k seats with a per-showtime map' },
  trace,
};

export default spec;
