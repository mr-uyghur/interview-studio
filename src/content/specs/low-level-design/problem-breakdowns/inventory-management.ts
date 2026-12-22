import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

const pyStock = `class Stock:
    """One product in one warehouse."""

    def __init__(self):
        self.on_hand = 0  # units on the shelf
        self.holds = {}  # order id -> (quantity, expires at)

    def available(self, now: int) -> int:
        for order, (_, expires) in list(self.holds.items()):
            if now >= expires:
                del self.holds[order]
        return self.on_hand - sum(qty for qty, _ in self.holds.values())
`;

const pyAlerts = `class LowStockAlerts:
    def __init__(self):
        self.minimums = {}  # (warehouse, sku) -> threshold
        self.sent = []

    def changed(self, warehouse: str, sku: str, before: int, after: int):
        minimum = self.minimums.get((warehouse, sku))
        if minimum is not None and before >= minimum > after:
            self.sent.append(f"{sku}@{warehouse}:{after}")
`;

const pySolution = `from stock import Stock
from alerts import LowStockAlerts


class Inventory:
    def __init__(self, warehouses):
        self.shelves = {w: {} for w in warehouses}  # warehouse -> sku -> Stock
        self.orders = {}  # order id -> (warehouse, sku)
        self.low = LowStockAlerts()

    def set_threshold(self, warehouse: str, sku: str, minimum: int):
        self.low.minimums[(warehouse, sku)] = minimum

    def receive(self, warehouse: str, sku: str, qty: int) -> bool:
        if warehouse not in self.shelves or qty <= 0:
            return False
        self._stock(warehouse, sku).on_hand += qty
        return True

    def reserve(self, order: str, warehouse: str, sku: str, qty: int, now: int, ttl: int) -> bool:
        if warehouse not in self.shelves or qty <= 0 or self._live(order, now):
            return False
        stock = self._stock(warehouse, sku)
        before = stock.available(now)
        if before < qty:
            return False
        stock.holds[order] = (qty, now + ttl)
        self.orders[order] = (warehouse, sku)
        self.low.changed(warehouse, sku, before, before - qty)
        return True

    def ship(self, order: str, now: int) -> bool:
        stock = self._live(order, now)
        if stock is None:
            return False
        qty, _ = stock.holds.pop(order)
        stock.on_hand -= qty
        del self.orders[order]
        return True

    def release(self, order: str, now: int) -> bool:
        stock = self._live(order, now)
        if stock is None:
            return False
        del stock.holds[order]
        del self.orders[order]
        return True

    def transfer(self, source: str, target: str, sku: str, qty: int, now: int) -> bool:
        if source == target or source not in self.shelves or target not in self.shelves:
            return False
        origin = self._stock(source, sku)
        before = origin.available(now)
        if qty <= 0 or before < qty:
            return False
        origin.on_hand -= qty
        self._stock(target, sku).on_hand += qty
        self.low.changed(source, sku, before, before - qty)
        return True

    def available(self, warehouse: str, sku: str, now: int) -> int:
        if warehouse not in self.shelves:
            return 0
        return self._stock(warehouse, sku).available(now)

    def alerts(self):
        return list(self.low.sent)

    def _stock(self, warehouse: str, sku: str) -> Stock:
        return self.shelves[warehouse].setdefault(sku, Stock())

    def _live(self, order: str, now: int):
        """The Stock holding this order, or None if there is no unexpired hold."""
        if order not in self.orders:
            return None
        stock = self._stock(*self.orders[order])
        stock.available(now)  # drops expired holds
        return stock if order in stock.holds else None
`;

const tsStock = `/** One product in one warehouse. */
export class Stock {
  onHand = 0; // units on the shelf
  holds = new Map<string, { qty: number; expires: number }>(); // by order id

  available(now: number): number {
    let held = 0;
    for (const [order, hold] of [...this.holds]) {
      if (now >= hold.expires) this.holds.delete(order);
      else held += hold.qty;
    }
    return this.onHand - held;
  }
}
`;

const tsAlerts = `export class LowStockAlerts {
  private minimums = new Map<string, number>();
  sent: string[] = [];

  setMinimum(warehouse: string, sku: string, minimum: number): void {
    this.minimums.set(JSON.stringify([warehouse, sku]), minimum);
  }

  changed(warehouse: string, sku: string, before: number, after: number): void {
    const minimum = this.minimums.get(JSON.stringify([warehouse, sku]));
    if (minimum !== undefined && before >= minimum && minimum > after) {
      this.sent.push(\`\${sku}@\${warehouse}:\${after}\`);
    }
  }
}
`;

const tsSolution = `import { Stock } from './stock';
import { LowStockAlerts } from './alerts';

export class Inventory {
  private shelves = new Map<string, Map<string, Stock>>(); // warehouse -> sku -> Stock
  private orders = new Map<string, [string, string]>(); // order id -> warehouse, sku
  private low = new LowStockAlerts();

  constructor(warehouses: string[]) {
    for (const w of warehouses) this.shelves.set(w, new Map());
  }

  setThreshold(warehouse: string, sku: string, minimum: number): void {
    this.low.setMinimum(warehouse, sku, minimum);
  }

  receive(warehouse: string, sku: string, qty: number): boolean {
    if (!this.shelves.has(warehouse) || qty <= 0) return false;
    this.stock(warehouse, sku).onHand += qty;
    return true;
  }

  reserve(order: string, warehouse: string, sku: string, qty: number, now: number, ttl: number): boolean {
    if (!this.shelves.has(warehouse) || qty <= 0 || this.live(order, now)) return false;
    const stock = this.stock(warehouse, sku);
    const before = stock.available(now);
    if (before < qty) return false;
    stock.holds.set(order, { qty, expires: now + ttl });
    this.orders.set(order, [warehouse, sku]);
    this.low.changed(warehouse, sku, before, before - qty);
    return true;
  }

  ship(order: string, now: number): boolean {
    const stock = this.live(order, now);
    if (!stock) return false;
    stock.onHand -= stock.holds.get(order)!.qty;
    stock.holds.delete(order);
    this.orders.delete(order);
    return true;
  }

  release(order: string, now: number): boolean {
    const stock = this.live(order, now);
    if (!stock) return false;
    stock.holds.delete(order);
    this.orders.delete(order);
    return true;
  }

  transfer(source: string, target: string, sku: string, qty: number, now: number): boolean {
    if (source === target || !this.shelves.has(source) || !this.shelves.has(target)) return false;
    const origin = this.stock(source, sku);
    const before = origin.available(now);
    if (qty <= 0 || before < qty) return false;
    origin.onHand -= qty;
    this.stock(target, sku).onHand += qty;
    this.low.changed(source, sku, before, before - qty);
    return true;
  }

  available(warehouse: string, sku: string, now: number): number {
    if (!this.shelves.has(warehouse)) return 0;
    return this.stock(warehouse, sku).available(now);
  }

  alerts(): string[] {
    return [...this.low.sent];
  }

  private stock(warehouse: string, sku: string): Stock {
    const shelf = this.shelves.get(warehouse)!;
    if (!shelf.has(sku)) shelf.set(sku, new Stock());
    return shelf.get(sku)!;
  }

  /** The Stock holding this order, or undefined if there is no unexpired hold. */
  private live(order: string, now: number): Stock | undefined {
    const where = this.orders.get(order);
    if (!where) return undefined;
    const stock = this.stock(...where);
    stock.available(now); // drops expired holds
    return stock.holds.has(order) ? stock : undefined;
  }
}
`;

type Call = [string, unknown[]];
const run = (calls: Call[]): [string[], unknown[][]] => [
  ['Inventory', ...calls.map((c) => c[0])],
  [[['east', 'west']], ...calls.map((c) => c[1])],
];
const c = (op: string, ...args: unknown[]): Call => [op, args];

interface Input {
  /** "reserve ORDER QTY", "ship ORDER", "release ORDER", "move QTY" (east to west), each ending in @minute. */
  start: number;
  events: string[];
}

const TTL = 15;
const MIN = 4;
const pattern = /^\s*(reserve\s+\w{1,4}\s+\d{1,2}|ship\s+\w{1,4}|release\s+\w{1,4}|move\s+\d{1,2})\s+@(\d{1,3})\s*$/;

const parse = (e: string) => {
  const p = e.trim().split(/\s+/);
  return { verb: p[0], a: p[1], b: p[2], now: Number(p[p.length - 1].slice(1)) };
};

const callsFor = ({ start, events }: Input): Call[] => [
  c('setThreshold', 'east', 'MUG', MIN),
  c('receive', 'east', 'MUG', start),
  ...events.map((e) => {
    const { verb, a, b, now } = parse(e);
    if (verb === 'reserve') return c('reserve', a, 'east', 'MUG', Number(b), now, TTL);
    if (verb === 'move') return c('transfer', 'east', 'west', 'MUG', Number(a), now);
    return c(verb, a, now);
  }),
  c('alerts'),
];

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Hold, ship, expire', input: { start: 10, events: ['reserve A 4 @0', 'reserve B 3 @2', 'reserve C 5 @3', 'ship A @5', 'reserve D 2 @20', 'ship B @21', 'move 4 @22'] } },
    { label: 'Give it back', input: { start: 6, events: ['reserve A 3 @0', 'release A @1', 'release A @2', 'reserve B 6 @3', 'ship B @30'] } },
  ],
  validate: ({ start, events }) => {
    if (!Number.isInteger(start) || start < 1 || start > 99) return 'Start stock must be 1 to 99.';
    if (!Array.isArray(events) || events.length < 1 || events.length > 10) return 'Use 1 to 10 events.';
    if (!events.every((e) => pattern.test(e))) return 'Events look like "reserve A 3 @0", "ship A @5", "release A @6" or "move 2 @7".';
    return events.every((e, i) => i === 0 || parse(e).now >= parse(events[i - 1]).now) ? null : 'Minutes must not go backwards.';
  },
  args: (input) => run(callsFor(input)),
  frames: ({ start, events }) => {
    const frames: Frame[] = [];
    let east = start;
    let west = 0;
    const holds = new Map<string, { qty: number; expires: number }>();
    const sent: string[] = [];
    const answers: unknown[] = [null, null, true];
    const held = () => [...holds.values()].reduce((n, h) => n + h.qty, 0);
    const free = () => east - held();

    const show = (title: string, note: string, code: Frame['code'], tone: Tone) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'grid',
            label: 'Mugs',
            cells: [[east, held(), free()], [west, 0, west]],
            rowLabels: ['east', 'west'],
            colLabels: ['on hand', 'held', 'available'],
            tones: { '0,2': tone },
          },
          { kind: 'map', label: 'Holds: order, units until minute', entries: [...holds].map(([k, h]) => ({ key: k, value: `${h.qty} until ${h.expires}` })) },
          { kind: 'stack', label: 'Alerts sent', items: sent.map((value) => ({ value, tone: 'bad' as const })) },
        ],
      });
    };

    const crossed = (before: number, code: Frame['code']) => {
      if (before >= MIN && MIN > free()) {
        sent.push(`MUG@east:${free()}`);
        show(`Crossed below ${MIN}: alert`, `Available went from ${before} to ${free()}. The alert fires on the crossing only, not on every later drop.`, code, 'bad');
      }
    };

    show('Stock arrives', `east holds ${start} mugs. An alert fires when available drops below ${MIN}. A hold lasts ${TTL} minutes.`, { ts: 'this.stock(warehouse, sku).onHand += qty;', py: 'self._stock(warehouse, sku).on_hand += qty' }, 'active');
    for (const event of events) {
      const { verb, a, b, now } = parse(event);
      const expired = [...holds].filter(([, h]) => now >= h.expires).map(([k]) => k);
      for (const k of expired) holds.delete(k);
      if (expired.length) show(`Minute ${now}: hold ${expired.join(', ')} expired`, 'Nobody ran a timer. The next call that looks at this stock drops old holds first.', { ts: 'const before = stock.available(now);', py: 'before = stock.available(now)' }, 'done');
      const before = free();
      if (verb === 'reserve') {
        const qty = Number(b);
        if (qty <= 0 || holds.has(a) || before < qty) {
          answers.push(false);
          show(`Order ${a}: cannot hold ${qty}`, holds.has(a) ? 'This order already has a live hold, so a retry must not take more.' : qty <= 0 ? 'A quantity must be positive.' : `Only ${before} available. The other ${held()} on the shelf are promised.`, { ts: 'if (before < qty) return false;', py: 'if before < qty:' }, 'bad');
          continue;
        }
        holds.set(a, { qty, expires: now + TTL });
        answers.push(true);
        show(`Order ${a} holds ${qty}`, `The mugs stay on the shelf, but available drops from ${before} to ${free()}.`, { ts: 'stock.holds.set(order, { qty, expires: now + ttl });', py: 'stock.holds[order] = (qty, now + ttl)' }, 'active');
        crossed(before, { ts: 'this.low.changed(warehouse, sku, before, before - qty);', py: 'self.low.changed(warehouse, sku, before, before - qty)' });
      } else if (verb === 'ship' || verb === 'release') {
        const hold = holds.get(a);
        if (!hold) {
          answers.push(false);
          show(`${verb} ${a} refused`, 'There is no live hold: it expired, was already used, or never existed.', { ts: 'if (!stock) return false;', py: 'return False@@3' }, 'bad');
          continue;
        }
        holds.delete(a);
        answers.push(true);
        if (verb === 'ship') {
          east -= hold.qty;
          show(`Order ${a} ships`, `On hand and held both fall by ${hold.qty}, so available does not move.`, { ts: 'stock.onHand -= stock.holds.get(order)!.qty;', py: 'stock.on_hand -= qty' }, 'done');
        } else {
          show(`Order ${a} cancels`, `The hold goes away and ${hold.qty} units become available again.`, { ts: 'stock.holds.delete(order);@@2', py: 'del stock.holds[order]' }, 'done');
        }
      } else {
        const qty = Number(a);
        if (qty <= 0 || before < qty) {
          answers.push(false);
          show(`Cannot move ${qty} to west`, `Only ${before} are free to move. Nothing changed on either side.`, { ts: 'if (qty <= 0 || before < qty) return false;', py: 'if qty <= 0 or before < qty:' }, 'bad');
          continue;
        }
        east -= qty;
        west += qty;
        answers.push(true);
        show(`Move ${qty} to west`, 'Check first, then change both sides together. Under threads this happens while holding both locks.', { ts: 'origin.onHand -= qty;', py: 'origin.on_hand -= qty' }, 'active');
        crossed(before, { ts: 'this.low.changed(source, sku, before, before - qty);', py: 'self.low.changed(source, sku, before, before - qty)' });
      }
    }
    answers.push([...sent]);
    frames[frames.length - 1].result = answers;
    return frames;
  },
};

const test = (id: string, name: string, inputDisplay: string, calls: Call[], expected: unknown[]) => ({
  id,
  name,
  inputDisplay,
  args: run(calls),
  expected: [null, ...expected],
});

const spec: CodingSpec = {
  id: 'low-level-design/problem-breakdowns/inventory-management',
  title: 'Inventory Management',
  entryFnName: 'Inventory',
  defaultLang: 'python',
  io: { className: 'Inventory' },
  starterFiles: {
    python: [
      { path: 'stock.py', content: pyStock },
      { path: 'alerts.py', content: pyAlerts },
      { path: 'solution.py', content: pySolution },
    ],
    typescript: [
      { path: 'stock.ts', content: tsStock },
      { path: 'alerts.ts', content: tsAlerts },
      { path: 'solution.ts', content: tsSolution },
    ],
  },
  testCases: [
    test('ship', 'Reserve then ship', 'receive 5, hold 2, ship', [c('receive', 'east', 'MUG', 5), c('reserve', 'A', 'east', 'MUG', 2, 0, 10), c('available', 'east', 'MUG', 1), c('ship', 'A', 2), c('available', 'east', 'MUG', 3), c('ship', 'A', 4)], [true, true, 3, true, 3, false]),
    test('oversell', 'No overselling, no double hold', 'two orders for the last units', [c('receive', 'east', 'MUG', 3), c('reserve', 'A', 'east', 'MUG', 2, 0, 10), c('reserve', 'B', 'east', 'MUG', 2, 0, 10), c('reserve', 'A', 'east', 'MUG', 1, 0, 10)], [true, true, false, false]),
    test('expiry', 'A hold expires exactly on time', 'ttl 10', [c('receive', 'east', 'MUG', 1), c('reserve', 'A', 'east', 'MUG', 1, 0, 10), c('available', 'east', 'MUG', 9), c('available', 'east', 'MUG', 10), c('ship', 'A', 10), c('reserve', 'A', 'east', 'MUG', 1, 11, 10), c('release', 'A', 12), c('release', 'A', 13)], [true, true, 0, 1, false, true, true, false]),
    test('transfer', 'Transfer respects holds', 'move more than is free', [c('receive', 'east', 'MUG', 5), c('reserve', 'A', 'east', 'MUG', 3, 0, 10), c('transfer', 'east', 'west', 'MUG', 3, 1), c('transfer', 'east', 'west', 'MUG', 2, 1), c('transfer', 'east', 'north', 'MUG', 1, 1), c('available', 'west', 'MUG', 1), c('available', 'east', 'MUG', 1)], [true, true, false, true, false, 2, 0]),
    test('alerts', 'Alert only on the crossing', 'threshold 3', [c('setThreshold', 'east', 'MUG', 3), c('receive', 'east', 'MUG', 5), c('reserve', 'A', 'east', 'MUG', 2, 0, 5), c('reserve', 'B', 'east', 'MUG', 1, 0, 5), c('reserve', 'C', 'east', 'MUG', 1, 0, 5), c('reserve', 'D', 'east', 'MUG', 3, 6, 5), c('alerts')], [null, true, true, true, true, true, ['MUG@east:2', 'MUG@east:2']]),
    test('invalid', 'Bad input is refused', 'zero, negative, unknown', [c('receive', 'east', 'MUG', 0), c('receive', 'north', 'MUG', 1), c('reserve', 'A', 'east', 'MUG', -1, 0, 5), c('available', 'north', 'MUG', 0), c('ship', 'Z', 0)], [false, false, false, 0, false]),
  ],
  complexity: { bruteForce: 'O(all orders) to add up holds', optimal: 'O(h) per call, h = live holds on that one product' },
  trace,
};

export default spec;
