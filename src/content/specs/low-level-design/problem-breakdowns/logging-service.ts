import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

const pyFormats = `import json


class TextFormat:
    def format(self, record) -> str:
        return f"{record['t']} {record['level']} {record['msg']}"


class JsonFormat:
    def format(self, record) -> str:
        return json.dumps(record, separators=(",", ":"), ensure_ascii=False)


FORMATS = {"text": TextFormat(), "json": JsonFormat()}
`;

const pySinks = `LEVELS = {"DEBUG": 10, "INFO": 20, "WARN": 30, "ERROR": 40}


class MemorySink:
    """Stands in for a console or file. A capacity makes it fail like a full disk."""

    def __init__(self, capacity=None):
        self.capacity = capacity
        self.lines = []

    def write(self, line: str):
        if self.capacity is not None and len(self.lines) >= self.capacity:
            raise OSError("sink is full")
        self.lines.append(line)


class Destination:
    """Where records go: a threshold, a format and a sink, mixed freely."""

    def __init__(self, min_level: str, formatter, sink):
        self.minimum = LEVELS[min_level]
        self.formatter = formatter
        self.sink = sink

    def accepts(self, level: str) -> bool:
        return LEVELS[level] >= self.minimum

    def emit(self, record):
        self.sink.write(self.formatter.format(record))
`;

const pySolution = `from formats import FORMATS
from sinks import MemorySink, Destination


class Logger:
    """configs: [name, min_level, format] or [name, min_level, format, capacity]."""

    def __init__(self, configs):
        self.destinations = {}
        for name, min_level, fmt, *capacity in configs:
            sink = MemorySink(*capacity)
            self.destinations[name] = Destination(min_level, FORMATS[fmt], sink)
        self.failed = 0

    def log(self, level: str, message: str, now: int) -> int:
        record = {"t": now, "level": level, "msg": message}
        written = 0
        for destination in self.destinations.values():
            if not destination.accepts(level):
                continue
            try:
                destination.emit(record)
                written += 1
            except Exception:
                self.failed += 1  # never let logging crash the caller
        return written

    def read(self, name: str):
        return list(self.destinations[name].sink.lines)

    def failures(self) -> int:
        return self.failed
`;

const tsFormats = `export type LogRecord = { t: number; level: string; msg: string };

export interface Formatter {
  format(record: LogRecord): string;
}

export class TextFormat implements Formatter {
  format(record: LogRecord): string {
    return \`\${record.t} \${record.level} \${record.msg}\`;
  }
}

export class JsonFormat implements Formatter {
  format(record: LogRecord): string {
    return JSON.stringify(record);
  }
}

export const FORMATS: Record<string, Formatter> = { text: new TextFormat(), json: new JsonFormat() };
`;

const tsSinks = `import type { Formatter, LogRecord } from './formats';

export const LEVELS: Record<string, number> = { DEBUG: 10, INFO: 20, WARN: 30, ERROR: 40 };

/** Stands in for a console or file. A capacity makes it fail like a full disk. */
export class MemorySink {
  lines: string[] = [];

  constructor(private capacity: number = Infinity) {}

  write(line: string): void {
    if (this.lines.length >= this.capacity) throw new Error('sink is full');
    this.lines.push(line);
  }
}

/** Where records go: a threshold, a format and a sink, mixed freely. */
export class Destination {
  constructor(private minLevel: string, private formatter: Formatter, public sink: MemorySink) {}

  accepts(level: string): boolean {
    return LEVELS[level] >= LEVELS[this.minLevel];
  }

  emit(record: LogRecord): void {
    this.sink.write(this.formatter.format(record));
  }
}
`;

const tsSolution = `import { FORMATS } from './formats';
import { MemorySink, Destination } from './sinks';

type Config = [string, string, string, number?]; // name, min level, format, capacity

export class Logger {
  private destinations = new Map<string, Destination>();
  private failed = 0;

  constructor(configs: Config[]) {
    for (const [name, minLevel, fmt, capacity] of configs) {
      const sink = new MemorySink(capacity);
      this.destinations.set(name, new Destination(minLevel, FORMATS[fmt], sink));
    }
  }

  log(level: string, message: string, now: number): number {
    const record = { t: now, level, msg: message };
    let written = 0;
    for (const destination of this.destinations.values()) {
      if (!destination.accepts(level)) continue;
      try {
        destination.emit(record);
        written += 1;
      } catch {
        this.failed += 1; // never let logging crash the caller
      }
    }
    return written;
  }

  read(name: string): string[] {
    return [...this.destinations.get(name)!.sink.lines];
  }

  failures(): number {
    return this.failed;
  }
}
`;

type Config = [string, string, string] | [string, string, string, number];
type Call = [string, unknown[]];
const run = (configs: Config[], calls: Call[]): [string[], unknown[][]] => [
  ['Logger', ...calls.map((x) => x[0])],
  [[configs], ...calls.map((x) => x[1])],
];
const log = (level: string, msg: string, now: number): Call => ['log', [level, msg, now]];
const read = (name: string): Call => ['read', [name]];
const failures: Call = ['failures', []];

interface Input {
  /** How many lines the file sink can take before it is full. */
  fileCapacity: number;
  /** "LEVEL message" */
  records: string[];
}

const RANK: Record<string, number> = { DEBUG: 10, INFO: 20, WARN: 30, ERROR: 40 };
const parse = (r: string) => {
  const [level, ...rest] = r.trim().split(/\s+/);
  return { level, msg: rest.join(' ') };
};
const configsFor = (cap: number): Config[] => [
  ['console', 'DEBUG', 'text'],
  ['file', 'INFO', 'json', cap],
  ['pager', 'ERROR', 'text'],
];
const callsFor = ({ fileCapacity, records }: Input): Call[] => [
  ...records.map((r, i) => log(parse(r).level, parse(r).msg, i + 1)),
  failures,
];

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'The disk fills up', input: { fileCapacity: 2, records: ['DEBUG cache miss', 'INFO order placed', 'WARN slow query', 'ERROR payment failed', 'INFO retry ok'] } },
    { label: 'Healthy', input: { fileCapacity: 9, records: ['DEBUG boot', 'INFO ready', 'ERROR oops'] } },
  ],
  validate: ({ fileCapacity, records }) => {
    if (!Number.isInteger(fileCapacity) || fileCapacity < 0 || fileCapacity > 20) return 'File capacity must be 0 to 20.';
    if (!Array.isArray(records) || records.length < 1 || records.length > 7) return 'Use 1 to 7 records.';
    return records.every((r) => /^\s*(DEBUG|INFO|WARN|ERROR)\s+\S.{0,20}$/.test(r)) ? null : 'Each record is "LEVEL message", with a short message.';
  },
  args: (input) => run(configsFor(input.fileCapacity), callsFor(input)),
  frames: ({ fileCapacity, records }) => {
    const frames: Frame[] = [];
    const names = ['console', 'file', 'pager'];
    const mins = ['DEBUG', 'INFO', 'ERROR'];
    const formats = ['text', 'json', 'text'];
    const counts = [0, 0, 0];
    const answers: unknown[] = [null];
    let failed = 0;

    const show = (title: string, note: string, code: Frame['code'], line: string, hot: number, tone: Tone) => {
      frames.push({
        title,
        note,
        code,
        panels: [
          { kind: 'text', label: 'What this step produced', value: line || '(nothing)', tone: line ? tone : 'mute' },
          {
            kind: 'grid',
            label: 'Destinations',
            cells: names.map((_, i) => [mins[i], formats[i], counts[i]]),
            rowLabels: names,
            colLabels: ['min level', 'format', 'lines'],
            tones: hot < 0 ? {} : { [`${hot},0`]: tone, [`${hot},2`]: tone },
          },
        ],
        vars: { failed },
      });
    };

    show('Three destinations', `Each has its own threshold and format. The file can take only ${fileCapacity} lines.`, undefined, '', -1, 'idle');
    records.forEach((r, k) => {
      const { level, msg } = parse(r);
      let written = 0;
      show(`${level} "${msg}" arrives`, 'One record is built once and offered to every destination.', { ts: 'const record = { t: now, level, msg: message };', py: 'record = {"t": now, "level": level, "msg": message}' }, `t=${k + 1} ${level} ${msg}`, -1, 'active');
      names.forEach((name, i) => {
        if (RANK[level] < RANK[mins[i]]) {
          show(`${name} skips it`, `${level} is below its minimum, ${mins[i]}. Nothing is formatted.`, { ts: 'if (!destination.accepts(level)) continue;', py: 'if not destination.accepts(level):' }, '', i, 'mute');
          return;
        }
        const line = formats[i] === 'json' ? JSON.stringify({ t: k + 1, level, msg }) : `${k + 1} ${level} ${msg}`;
        if (name === 'file' && counts[i] >= fileCapacity) {
          failed += 1;
          show('The file sink throws', 'Catch it, count it, and carry on. The destinations after this one still get the record.', { ts: 'this.failed += 1; // never let logging crash the caller', py: 'self.failed += 1  # never let logging crash the caller' }, line, i, 'bad');
          return;
        }
        counts[i] += 1;
        written += 1;
        show(`${name} writes it`, `Formatted as ${formats[i]} for this destination.`, { ts: 'destination.emit(record);', py: 'destination.emit(record)' }, line, i, 'done');
      });
      answers.push(written);
    });
    answers.push(failed);
    show('Done', `${failed} write(s) failed, and the caller never saw an exception.`, { ts: 'return this.failed;', py: 'return self.failed' }, '', -1, 'idle');
    frames[frames.length - 1].result = answers;
    return frames;
  },
};

const test = (id: string, name: string, inputDisplay: string, configs: Config[], calls: Call[], expected: unknown[]) => ({
  id,
  name,
  inputDisplay,
  args: run(configs, calls),
  expected: [null, ...expected],
});

const spec: CodingSpec = {
  id: 'low-level-design/problem-breakdowns/logging-service',
  title: 'Logging Service',
  entryFnName: 'Logger',
  defaultLang: 'python',
  io: { className: 'Logger' },
  starterFiles: {
    python: [
      { path: 'formats.py', content: pyFormats },
      { path: 'sinks.py', content: pySinks },
      { path: 'solution.py', content: pySolution },
    ],
    typescript: [
      { path: 'formats.ts', content: tsFormats },
      { path: 'sinks.ts', content: tsSinks },
      { path: 'solution.ts', content: tsSolution },
    ],
  },
  testCases: [
    test('levels', 'Thresholds per destination', 'console DEBUG, file ERROR', [['console', 'DEBUG', 'text'], ['file', 'ERROR', 'text']], [log('DEBUG', 'a', 1), log('ERROR', 'b', 2), read('console'), read('file')], [1, 2, ['1 DEBUG a', '2 ERROR b'], ['2 ERROR b']]),
    test('equal', 'A record at the threshold passes', 'min WARN', [['out', 'WARN', 'text']], [log('INFO', 'a', 1), log('WARN', 'b', 2), read('out')], [0, 1, ['2 WARN b']]),
    test('formats', 'Same record, two formats', 'text and json', [['t', 'INFO', 'text'], ['j', 'INFO', 'json']], [log('INFO', 'say "hi"', 7), read('t'), read('j')], [2, ['7 INFO say "hi"'], ['{"t":7,"level":"INFO","msg":"say \\"hi\\""}']]),
    test('broken', 'A full sink does not stop the others', 'first sink holds 1 line', [['disk', 'INFO', 'text', 1], ['console', 'INFO', 'text']], [log('INFO', 'a', 1), log('INFO', 'b', 2), read('disk'), read('console'), failures], [2, 1, ['1 INFO a'], ['1 INFO a', '2 INFO b'], 1]),
    test('none', 'No destinations', 'empty config', [], [log('ERROR', 'a', 1), failures], [0, 0]),
  ],
  complexity: { bruteForce: 'O(f × d) classes for f formats and d destination types', optimal: 'O(d) per log call, f + d classes' },
  trace,
};

export default spec;
