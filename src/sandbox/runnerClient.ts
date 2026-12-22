import { withHarness, type SpecIO } from './harness';
import { prepareCodeForWorker } from './transpile';
import type {
  ExecutionRunResult,
  SupportedLanguage,
  TestCase,
  VirtualFile,
} from './types';

const EXECUTION_TIMEOUT_MS = 2500;
const PYODIDE_FIRST_BOOT_TIMEOUT_MS = 20000;
const MAX_WORKER_RETRIES = 2;

export type WorkerStatus = 'idle' | 'warming' | 'ready' | 'running' | 'error';

export type WorkerStatusListener = (status: WorkerStatus, error?: string) => void;

interface QueuedRun {
  runId: string;
  code: string;
  entryFnName: string;
  testCases: TestCase[];
  resolve: (result: ExecutionRunResult) => void;
}

interface PendingRun extends QueuedRun {
  timeoutId: ReturnType<typeof setTimeout>;
}

class WorkerSlot {
  private worker: Worker | null = null;
  private status: WorkerStatus = 'idle';
  private statusError: string | undefined;
  private hasCompletedFirstBoot = false;
  private retryCount = 0;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private pending: PendingRun | null = null;
  private queue: QueuedRun[] = [];
  private listeners = new Set<WorkerStatusListener>();

  constructor(private readonly language: SupportedLanguage) {}

  private setStatus(next: WorkerStatus, error?: string): void {
    this.status = next;
    this.statusError = error;
    for (const listener of this.listeners) {
      listener(next, error);
    }
  }

  public subscribe(listener: WorkerStatusListener): () => void {
    this.listeners.add(listener);
    listener(this.status, this.statusError);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private spawn(): Worker {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }

    const worker =
      this.language === 'typescript'
        ? new Worker('/workers/js-worker.js')
        : new Worker('/workers/py-worker.js', { type: 'module' });

    this.setStatus('warming');

    worker.onmessage = (event: MessageEvent) => {
      const data = event.data as
        | { type: 'ready' }
        | { type: 'warmup-error'; error: string }
        | { type: 'result'; runId: string; result: ExecutionRunResult };

      if (data.type === 'ready') {
        this.hasCompletedFirstBoot = true;
        this.retryCount = 0;
        if (!this.pending) {
          this.setStatus('ready');
        }
        return;
      }

      if (data.type === 'warmup-error') {
        this.setStatus('error', data.error);
        return;
      }

      if (data.type === 'result' && this.pending && data.runId === this.pending.runId) {
        const current = this.pending;
        this.pending = null;
        clearTimeout(current.timeoutId);
        this.hasCompletedFirstBoot = true;
        this.retryCount = 0;
        this.setStatus('ready');
        current.resolve(data.result);
        this.drainQueue();
      }
    };

    worker.onerror = (err: ErrorEvent) => {
      const message = err.message || 'Worker crashed unexpectedly.';
      if (this.pending) {
        const current = this.pending;
        this.pending = null;
        clearTimeout(current.timeoutId);
        current.resolve({
          language: this.language,
          passedCount: 0,
          totalCount: current.testCases.length,
          results: [],
          stdout: '',
          totalDurationMs: 0,
          runtimeError: message,
        });
      }

      if (this.retryCount < MAX_WORKER_RETRIES) {
        const attempt = ++this.retryCount;
        const backoffMs = 350 * 2 ** (attempt - 1);
        this.setStatus('warming', `Recovering worker (retry ${attempt}/${MAX_WORKER_RETRIES})...`);
        if (this.worker) {
          this.worker.terminate();
          this.worker = null;
        }
        if (this.retryTimer) clearTimeout(this.retryTimer);
        this.retryTimer = setTimeout(() => {
          this.retryTimer = null;
          if (typeof window !== 'undefined' && typeof Worker !== 'undefined') {
            this.spawn();
            this.drainQueue();
          }
        }, backoffMs);
      } else {
        this.setStatus('error', message);
        this.flushQueueWithError(message);
      }
    };

    this.worker = worker;
    worker.postMessage({ type: 'warmup' });
    return worker;
  }

  public warmup(): void {
    if (typeof window === 'undefined' || typeof Worker === 'undefined') return;
    if (!this.worker && !this.retryTimer && this.status !== 'error') {
      this.spawn();
    }
  }

  private respawnImmediate(): void {
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    if (typeof window !== 'undefined' && typeof Worker !== 'undefined') {
      this.spawn();
    } else {
      this.setStatus('idle');
    }
  }

  private flushQueueWithError(runtimeError: string): void {
    while (this.queue.length > 0) {
      const next = this.queue.shift();
      if (!next) continue;
      next.resolve({
        language: this.language,
        passedCount: 0,
        totalCount: next.testCases.length,
        results: [],
        stdout: '',
        totalDurationMs: 0,
        runtimeError,
      });
    }
  }

  private dispatchRun(item: QueuedRun): void {
    const worker = this.worker ?? this.spawn();
    const timeoutMs =
      this.language === 'python' && (this.status !== 'ready' || !this.hasCompletedFirstBoot)
        ? PYODIDE_FIRST_BOOT_TIMEOUT_MS
        : EXECUTION_TIMEOUT_MS;

    this.setStatus('running');

    const timeoutId = setTimeout(() => {
      if (this.pending?.runId !== item.runId) return;
      this.pending = null;
      this.respawnImmediate();

      item.resolve({
        language: this.language,
        passedCount: 0,
        totalCount: item.testCases.length,
        results: item.testCases.map((tc) => ({
          id: tc.id,
          name: tc.name,
          passed: false,
          inputDisplay: tc.inputDisplay,
          expectedDisplay: JSON.stringify(tc.expected),
          actualDisplay: 'Timed Out',
          durationMs: timeoutMs,
          error: `Execution exceeded ${timeoutMs}ms limit (possible infinite loop). Worker restarted.`,
        })),
        stdout: '',
        totalDurationMs: timeoutMs,
        timedOut: true,
        runtimeError: `Execution timed out after ${timeoutMs}ms. Worker was terminated and restarted.`,
      });

      this.drainQueue();
    }, timeoutMs);

    this.pending = { ...item, timeoutId };

    worker.postMessage({
      type: 'run',
      runId: item.runId,
      code: item.code,
      entryFnName: item.entryFnName,
      testCases: item.testCases,
    });
  }

  private drainQueue(): void {
    if (this.pending || this.queue.length === 0) return;
    const next = this.queue.shift();
    if (next) {
      this.dispatchRun(next);
    }
  }

  public run(
    code: string,
    entryFnName: string,
    testCases: TestCase[]
  ): Promise<ExecutionRunResult> {
    if (typeof window === 'undefined' || typeof Worker === 'undefined') {
      return Promise.resolve({
        language: this.language,
        passedCount: 0,
        totalCount: testCases.length,
        results: [],
        stdout: '',
        totalDurationMs: 0,
        runtimeError: 'Web Workers are unavailable in this environment.',
      });
    }

    // Reset permanent error state on explicit user run retry
    if (this.status === 'error') {
      this.retryCount = 0;
    }

    const runId = `${this.language}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    return new Promise<ExecutionRunResult>((resolve) => {
      const item: QueuedRun = { runId, code, entryFnName, testCases, resolve };
      // Queue concurrent runs sequentially instead of terminating booted Pyodide
      if (this.pending || this.retryTimer) {
        this.queue.push(item);
        return;
      }
      this.dispatchRun(item);
    });
  }

  public dispose(): void {
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    if (this.pending) {
      const current = this.pending;
      this.pending = null;
      clearTimeout(current.timeoutId);
      current.resolve({
        language: this.language,
        passedCount: 0,
        totalCount: current.testCases.length,
        results: [],
        stdout: '',
        totalDurationMs: 0,
        runtimeError: 'Sandbox disposed.',
      });
    }
    this.flushQueueWithError('Sandbox disposed.');
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.retryCount = 0;
    this.hasCompletedFirstBoot = false;
    this.setStatus('idle');
  }
}

class SandboxRunnerClient {
  private readonly jsSlot = new WorkerSlot('typescript');
  private readonly pySlot = new WorkerSlot('python');

  public subscribeStatus(
    language: SupportedLanguage,
    listener: WorkerStatusListener
  ): () => void {
    const slot = language === 'typescript' ? this.jsSlot : this.pySlot;
    return slot.subscribe(listener);
  }

  public warmup(language?: SupportedLanguage): void {
    if (!language || language === 'typescript') {
      this.jsSlot.warmup();
    }
    if (!language || language === 'python') {
      this.pySlot.warmup();
    }
  }

  public dispose(language?: SupportedLanguage): void {
    if (!language || language === 'typescript') {
      this.jsSlot.dispose();
    }
    if (!language || language === 'python') {
      this.pySlot.dispose();
    }
  }

  public async runTests(params: {
    language: SupportedLanguage;
    files: VirtualFile[];
    entryFnName: string;
    testCases: TestCase[];
    io?: SpecIO;
  }): Promise<ExecutionRunResult> {
    const { language, testCases, io } = params;
    const { files, entryFnName } = withHarness(language, params.files, params.entryFnName, io);

    let preparedCode = '';
    try {
      preparedCode = prepareCodeForWorker(language, files);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return {
        language,
        passedCount: 0,
        totalCount: testCases.length,
        results: testCases.map((tc) => ({
          id: tc.id,
          name: tc.name,
          passed: false,
          inputDisplay: tc.inputDisplay,
          expectedDisplay: JSON.stringify(tc.expected),
          actualDisplay: 'Transpile Error',
          durationMs: 0,
          error: message,
        })),
        stdout: '',
        totalDurationMs: 0,
        runtimeError: `Transpilation failed: ${message}`,
      };
    }

    const slot = language === 'typescript' ? this.jsSlot : this.pySlot;
    return slot.run(preparedCode, entryFnName, testCases);
  }
}

export const sandboxRunner = new SandboxRunnerClient();
