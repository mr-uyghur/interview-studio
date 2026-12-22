export type SupportedLanguage = 'typescript' | 'python';

export interface VirtualFile {
  path: string;
  content: string;
  readOnly?: boolean;
}

export interface TestCase {
  id: string;
  name: string;
  inputDisplay: string;
  args: unknown[];
  expected: unknown;
  /** true: any order at every depth. 'outer': only the top level, so pairs and rows keep their order. */
  unorderedArray?: boolean | 'outer';
  /** For in-place mutating functions (void/None return), compare this arg index after call. */
  inPlaceArgIndex?: number;
  isCustom?: boolean;
}

export interface TestCaseResult {
  id: string;
  name: string;
  passed: boolean;
  inputDisplay: string;
  expectedDisplay: string;
  actualDisplay: string;
  durationMs: number;
  error?: string;
}

export interface ExecutionRunResult {
  language: SupportedLanguage;
  passedCount: number;
  totalCount: number;
  results: TestCaseResult[];
  stdout: string;
  totalDurationMs: number;
  timedOut?: boolean;
  runtimeError?: string;
}

export interface TracePointer {
  name: string;
  index: number;
  color: 'cyan' | 'amber' | 'emerald' | 'rose';
}

export interface TraceHighlight {
  index: number;
  tone: 'neutral' | 'active' | 'match' | 'eliminated' | 'water';
}

export interface TraceStep {
  stepIndex: number;
  title: string;
  invariant: string;
  /** 1-based lines to highlight in the coding spec's `solution` starter files. */
  tsLine: number;
  pyLine: number;
  array: number[];
  pointers: TracePointer[];
  highlights?: TraceHighlight[];
  waterHeights?: number[];
  leftMax?: number[];
  rightMax?: number[];
  auxMetrics?: Record<string, string | number>;
  foundTriplets?: number[][];
  eliminatedCells?: Array<{ r: number; c: number }>;
  opCount: number;
}

export interface TraceGenerator<TInput> {
  id: string;
  validateInput: (raw: string) => { ok: true; parsed: TInput } | { ok: false; error: string };
  generate: (input: TInput) => TraceStep[];
}
