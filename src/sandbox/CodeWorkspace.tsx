'use client';

import Editor, { type OnMount } from '@monaco-editor/react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Lock,
  Play,
  Plus,
  RotateCcw,
  Terminal,
  Trash2,
  XCircle,
} from 'lucide-react';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { SpecIO } from './harness';
import { sandboxRunner, type WorkerStatus } from './runnerClient';
import type {
  ExecutionRunResult,
  SupportedLanguage,
  TestCase,
  VirtualFile,
} from './types';

export interface CodeWorkspaceProps {
  moduleId: string;
  filesByLang: Record<SupportedLanguage, VirtualFile[]>;
  entryFnName: string | Record<SupportedLanguage, string>;
  testCases: TestCase[];
  io?: SpecIO;
  /** What Reset goes back to, when that differs from the files first shown. */
  resetFiles?: Record<SupportedLanguage, VirtualFile[]>;
  onFilesChange?: (files: Record<SupportedLanguage, VirtualFile[]>) => void;
  testsStartOpen?: boolean;
  defaultLanguage?: SupportedLanguage;
  activeTraceLine?: number | null;
  onLanguageChange?: (language: SupportedLanguage) => void;
  onSaveSubmission?: (
    language: SupportedLanguage,
    filesJson: string,
    passedCount: number,
    totalCount: number
  ) => Promise<void>;
}

function cloneFilesByLang(
  filesByLang: Record<SupportedLanguage, VirtualFile[]>
): Record<SupportedLanguage, VirtualFile[]> {
  return {
    python: filesByLang.python.map((f) => ({ ...f })),
    typescript: filesByLang.typescript.map((f) => ({ ...f })),
  };
}

type MonacoEditorInstance = Parameters<OnMount>[0];
type MonacoDecorationsCollection = ReturnType<
  MonacoEditorInstance['createDecorationsCollection']
>;

export function CodeWorkspace({
  moduleId,
  filesByLang,
  entryFnName,
  testCases,
  io,
  resetFiles,
  onFilesChange,
  testsStartOpen = true,
  defaultLanguage = 'python',
  activeTraceLine = null,
  onLanguageChange,
  onSaveSubmission,
}: CodeWorkspaceProps) {
  const [language, setLanguage] = useState<SupportedLanguage>(defaultLanguage);
  const [filesState, setFilesState] = useState<
    Record<SupportedLanguage, VirtualFile[]>
  >(() => cloneFilesByLang(filesByLang));
  const [activeFilePath, setActiveFilePath] = useState<string>(
    () =>
      filesByLang[defaultLanguage].find((f) => !f.readOnly)?.path ??
      filesByLang[defaultLanguage][0]?.path ??
      ''
  );
  const [customTests, setCustomTests] = useState<TestCase[]>([]);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customArgsRaw, setCustomArgsRaw] = useState('');
  const [customExpectedRaw, setCustomExpectedRaw] = useState('');
  const [customUnordered, setCustomUnordered] = useState(false);
  const [customError, setCustomError] = useState<string | null>(null);

  const [workerStatus, setWorkerStatus] = useState<WorkerStatus>('idle');
  const [workerError, setWorkerError] = useState<string | undefined>();
  const [isRunning, setIsRunning] = useState(false);
  const [runResult, setRunResult] = useState<ExecutionRunResult | null>(null);
  const [selectedTestId, setSelectedTestId] = useState<string | null>(null);
  const [testsOpen, setTestsOpen] = useState(testsStartOpen);
  const [stdoutOpen, setStdoutOpen] = useState(false);

  const initialModuleRef = useRef(moduleId);
  const [editorReady, setEditorReady] = useState(false);
  const editorRef = useRef<MonacoEditorInstance | null>(null);
  const decorationsRef = useRef<MonacoDecorationsCollection | null>(null);
  const runTestsRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (initialModuleRef.current !== moduleId) {
      initialModuleRef.current = moduleId;
      setFilesState(cloneFilesByLang(filesByLang));
      setActiveFilePath(
        filesByLang[language].find((f) => !f.readOnly)?.path ??
          filesByLang[language][0]?.path ??
          ''
      );
      setCustomTests([]);
      setRunResult(null);
      setSelectedTestId(null);
    }
  }, [moduleId, filesByLang, language]);

  // Subscribe to live worker status + pre-warm active language runtime
  useEffect(() => {
    const unsub = sandboxRunner.subscribeStatus(language, (status, err) => {
      setWorkerStatus(status);
      setWorkerError(err);
    });
    sandboxRunner.warmup(language);
    return unsub;
  }, [language]);

  const activeFiles = filesState[language];
  const activeFile = useMemo(
    () => activeFiles.find((f) => f.path === activeFilePath) ?? activeFiles[0],
    [activeFiles, activeFilePath]
  );

  const allTestCases = useMemo(
    () => [...testCases, ...customTests],
    [testCases, customTests]
  );

  const resolvedEntryFn =
    typeof entryFnName === 'string' ? entryFnName : entryFnName[language];

  const handleLanguageChange = (nextLang: SupportedLanguage) => {
    setLanguage(nextLang);
    setActiveFilePath(
      filesState[nextLang].find((f) => !f.readOnly)?.path ??
        filesState[nextLang][0]?.path ??
        ''
    );
    setRunResult(null);
    setSelectedTestId(null);
    onLanguageChange?.(nextLang);
  };

  const handleCodeChange = (value: string | undefined) => {
    if (!activeFile || activeFile.readOnly) return;
    const updated = value ?? '';
    const next = {
      ...filesState,
      [language]: filesState[language].map((f) =>
        f.path === activeFile.path ? { ...f, content: updated } : f
      ),
    };
    setFilesState(next);
    onFilesChange?.(next);
  };

  const handleReset = () => {
    const next = {
      ...filesState,
      [language]: (resetFiles ?? filesByLang)[language].map((f) => ({ ...f })),
    };
    setFilesState(next);
    onFilesChange?.(next);
    setActiveFilePath(
      filesByLang[language].find((f) => !f.readOnly)?.path ??
        filesByLang[language][0]?.path ??
        ''
    );
    setRunResult(null);
    setSelectedTestId(null);
  };

  const handleRunTests = useCallback(async () => {
    setIsRunning(true);
    setTestsOpen(true);
    try {
      const result = await sandboxRunner.runTests({
        language,
        files: filesState[language],
        entryFnName: resolvedEntryFn,
        testCases: allTestCases,
        io,
      });
      setRunResult(result);
      const firstFailed = result.results.find((r) => !r.passed);
      setSelectedTestId(firstFailed?.id ?? result.results[0]?.id ?? null);
      if (result.stdout.trim().length > 0) {
        setStdoutOpen(true);
      }
      if (onSaveSubmission) {
        void onSaveSubmission(
          language,
          JSON.stringify(filesState[language]),
          result.passedCount,
          result.totalCount
        );
      }
    } finally {
      setIsRunning(false);
    }
  }, [language, filesState, resolvedEntryFn, allTestCases, io, onSaveSubmission]);

  useEffect(() => {
    runTestsRef.current = () => {
      void handleRunTests();
    };
  }, [handleRunTests]);

  // Apply active TraceStep line decoration inside Monaco
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;

    const isPrimarySolution =
      activeFile && !activeFile.readOnly && activeFile.path.startsWith('solution');
    const model = editor.getModel();

    if (!decorationsRef.current) {
      decorationsRef.current = editor.createDecorationsCollection([]);
    }

    if (
      !isPrimarySolution ||
      !activeTraceLine ||
      activeTraceLine < 1 ||
      (model && activeTraceLine > model.getLineCount())
    ) {
      decorationsRef.current.set([]);
      return;
    }

    decorationsRef.current.set([
      {
        range: {
          startLineNumber: activeTraceLine,
          startColumn: 1,
          endLineNumber: activeTraceLine,
          endColumn: 1,
        },
        options: {
          isWholeLine: true,
          className: 'interview-studio-trace-line',
          glyphMarginClassName: 'interview-studio-trace-glyph',
        },
      },
    ]);
  }, [activeTraceLine, activeFile, editorReady]);

  const handleEditorMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    decorationsRef.current = editor.createDecorationsCollection([]);
    // Monaco loads async: re-run the highlight effect for the step already showing.
    setEditorReady(true);
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
      runTestsRef.current();
    });
  };

  const handleAddCustomTest = (e: React.FormEvent) => {
    e.preventDefault();
    setCustomError(null);
    try {
      const parsedArgs = JSON.parse(customArgsRaw) as unknown;
      if (!Array.isArray(parsedArgs)) {
        setCustomError('Args must be a JSON array, e.g. [[1,2,3], 4].');
        return;
      }
      const parsedExpected = JSON.parse(customExpectedRaw) as unknown;
      const newCase: TestCase = {
        id: `custom-${Date.now()}`,
        name: customName.trim() || `Custom #${customTests.length + 1}`,
        inputDisplay: parsedArgs.map((a) => JSON.stringify(a)).join(', '),
        args: parsedArgs,
        expected: parsedExpected,
        unorderedArray: customUnordered,
        isCustom: true,
      };
      setCustomTests((prev) => [...prev, newCase]);
      setCustomName('');
      setCustomArgsRaw('');
      setCustomExpectedRaw('');
      setShowCustomForm(false);
    } catch (err) {
      setCustomError(err instanceof Error ? err.message : 'Invalid JSON in test case.');
    }
  };

  const selectedResult = useMemo(() => {
    if (!runResult || !selectedTestId) return null;
    return runResult.results.find((r) => r.id === selectedTestId) ?? null;
  }, [runResult, selectedTestId]);

  const statusBadge = (() => {
    const prefix = language === 'python' ? 'Pyodide' : 'JS';
    if (workerStatus === 'error') {
      return {
        text: `${prefix} Error`,
        cls: 'border-[#BE123C]/50 bg-[#BE123C]/20 text-[#FDA4AF]',
        title: workerError,
      };
    }
    if (workerStatus === 'warming') {
      return {
        text: `${prefix} Warming up...`,
        cls: 'border-[#B45309]/50 bg-[#B45309]/20 text-[#FDE68A]',
        title: workerError,
      };
    }
    if (workerStatus === 'running') {
      return {
        text: `${prefix} Running...`,
        cls: 'border-accent/50 bg-accent/20 text-[#5EEAD4]',
        title: undefined,
      };
    }
    if (workerStatus === 'ready') {
      return {
        text: `${prefix} Ready`,
        cls: 'border-[#15803D]/50 bg-[#15803D]/20 text-[#86EFAC]',
        title: undefined,
      };
    }
    return {
      text: `${prefix} Idle`,
      cls: 'border-stage-border bg-white/5 text-stage-ink/70',
      title: undefined,
    };
  })();

  return (
    <div
      className="flex min-h-0 flex-1 flex-col bg-stage-bg text-stage-ink"
      onKeyDown={(e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
          e.preventDefault();
          void handleRunTests();
        }
      }}
    >
      <style>{`
        .interview-studio-trace-line {
          background: rgba(15, 118, 110, 0.24) !important;
          border-left: 3px solid #2dd4bf !important;
        }
      `}</style>

      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stage-border bg-[#19202D] px-3 py-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-stage-border bg-stage-bg p-0.5">
            <button
              type="button"
              onClick={() => handleLanguageChange('python')}
              className={`rounded px-2.5 py-0.5 text-xs font-medium transition-colors ${
                language === 'python'
                  ? 'bg-accent text-white'
                  : 'text-stage-ink/70 hover:text-stage-ink'
              }`}
            >
              Python 3.12
            </button>
            <button
              type="button"
              onClick={() => handleLanguageChange('typescript')}
              className={`rounded px-2.5 py-0.5 text-xs font-medium transition-colors ${
                language === 'typescript'
                  ? 'bg-accent text-white'
                  : 'text-stage-ink/70 hover:text-stage-ink'
              }`}
            >
              TypeScript
            </button>
          </div>

          <span
            title={statusBadge.title}
            className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-xs ${statusBadge.cls}`}
          >
            {statusBadge.text}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            disabled={isRunning}
            className="inline-flex items-center gap-1 rounded-md border border-stage-border bg-white/5 px-2.5 py-1 text-xs font-medium text-stage-ink/80 transition-colors hover:bg-white/10 hover:text-stage-ink disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden />
            Reset
          </button>
          <button
            type="button"
            onClick={() => void handleRunTests()}
            disabled={isRunning}
            title="Run tests (Cmd/Ctrl + Enter)"
            className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-accent/90 disabled:opacity-60"
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden />
            <span>{isRunning ? 'Running...' : 'Run Tests'}</span>
            <kbd className="hidden rounded bg-black/25 px-1 font-mono text-xs sm:inline">
              ⌘↵
            </kbd>
          </button>
        </div>
      </div>

      {/* Multi-file Tab Bar */}
      {activeFiles.length > 1 ? (
        <div className="flex items-center gap-1 overflow-x-auto border-b border-stage-border bg-stage-bg px-2 py-1">
          {activeFiles.map((file) => {
            const isActive = activeFile?.path === file.path;
            return (
              <button
                key={file.path}
                type="button"
                onClick={() => setActiveFilePath(file.path)}
                className={`inline-flex items-center gap-1.5 rounded px-2.5 py-0.5 font-mono text-xs transition-colors ${
                  isActive
                    ? 'border border-stage-border bg-[#19202D] text-[#5EEAD4]'
                    : 'border border-transparent text-stage-ink/70 hover:text-stage-ink'
                }`}
              >
                <span>{file.path}</span>
                {file.readOnly ? (
                  <Lock className="h-3 w-3 opacity-60" aria-label="Read-only file" />
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Monaco Editor (fills available workspace pane above the fold at 1440x900) */}
      <div className="relative min-h-[160px] flex-1 max-lg:min-h-[320px] border-b border-stage-border">
        <div className="absolute inset-0">
          <Editor
            height="100%"
          language={language === 'python' ? 'python' : 'typescript'}
          value={activeFile?.content ?? ''}
          onChange={handleCodeChange}
          onMount={handleEditorMount}
          theme="vs-dark"
          options={{
            readOnly: Boolean(activeFile?.readOnly),
            minimap: { enabled: false },
            fontSize: 13,
            fontFamily:
              "'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, monospace",
            lineNumbersMinChars: 3,
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: language === 'python' ? 4 : 2,
            padding: { top: 8, bottom: 8 },
            renderLineHighlight: 'gutter',
          }}
        />
        </div>
      </div>

      {/* Collapsible Compact Test Runner Bottom Drawer */}
      <div className="flex flex-col bg-[#19202D]">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5">
          <button
            type="button"
            onClick={() => setTestsOpen((o) => !o)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stage-ink/85 hover:text-stage-ink"
          >
            {testsOpen ? (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" aria-hidden />
            )}
            <span>Test Suite ({allTestCases.length})</span>
            {runResult ? (
              <span
                className={`ml-1 inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-xs ${
                  runResult.passedCount === runResult.totalCount &&
                  !runResult.runtimeError
                    ? 'border-[#15803D]/50 bg-[#15803D]/20 text-[#86EFAC]'
                    : 'border-[#BE123C]/50 bg-[#BE123C]/20 text-[#FDA4AF]'
                }`}
              >
                {runResult.passedCount}/{runResult.totalCount} ·{' '}
                {runResult.totalDurationMs}ms
              </span>
            ) : null}
            {runResult?.timedOut ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#B45309]/50 bg-[#B45309]/20 px-2 py-0.5 font-mono text-xs text-[#FDE68A]">
                <AlertTriangle className="h-3 w-3" aria-hidden />
                Timeout
              </span>
            ) : null}
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setTestsOpen(true);
                setShowCustomForm((prev) => !prev);
              }}
              className="inline-flex items-center gap-1 rounded border border-stage-border bg-stage-bg px-2 py-0.5 text-xs text-stage-ink/80 hover:text-stage-ink"
            >
              <Plus className="h-3 w-3" aria-hidden />
              Add Case
            </button>
            <button
              type="button"
              onClick={() => {
                setTestsOpen(true);
                setStdoutOpen((prev) => !prev);
              }}
              className="inline-flex items-center gap-1 rounded border border-stage-border bg-stage-bg px-2 py-0.5 text-xs text-stage-ink/80 hover:text-stage-ink"
            >
              <Terminal className="h-3 w-3" aria-hidden />
              stdout
            </button>
          </div>
        </div>

        {testsOpen ? (
          <div className="max-h-56 space-y-2 overflow-y-auto border-t border-stage-border px-3 py-2">
            {runResult?.runtimeError ? (
              <div className="rounded border border-[#BE123C]/50 bg-[#BE123C]/15 px-2.5 py-1.5 font-mono text-xs text-[#FECDD3]">
                {runResult.runtimeError}
              </div>
            ) : null}

            {showCustomForm ? (
              <form
                onSubmit={handleAddCustomTest}
                className="grid gap-2 rounded-lg border border-stage-border bg-stage-bg p-2 text-xs"
              >
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                  <input
                    type="text"
                    placeholder="Label (optional)"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    className="rounded border border-stage-border bg-[#19202D] px-2 py-1 text-stage-ink placeholder:text-stage-ink/40 focus:border-accent focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    placeholder='Args JSON e.g. [[2,7,11], 9]'
                    value={customArgsRaw}
                    onChange={(e) => setCustomArgsRaw(e.target.value)}
                    className="rounded border border-stage-border bg-[#19202D] px-2 py-1 font-mono text-stage-ink placeholder:text-stage-ink/40 focus:border-accent focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Expected JSON e.g. [0, 1]"
                    value={customExpectedRaw}
                    onChange={(e) => setCustomExpectedRaw(e.target.value)}
                    className="rounded border border-stage-border bg-[#19202D] px-2 py-1 font-mono text-stage-ink placeholder:text-stage-ink/40 focus:border-accent focus:outline-none"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-1.5 text-xs text-stage-ink/75">
                    <input
                      type="checkbox"
                      checked={customUnordered}
                      onChange={(e) => setCustomUnordered(e.target.checked)}
                      className="accent-accent"
                    />
                    Order-independent array comparison
                  </label>
                  <div className="flex items-center gap-2">
                    {customError ? (
                      <span className="text-xs text-[#FDA4AF]">{customError}</span>
                    ) : null}
                    <button
                      type="submit"
                      className="rounded bg-accent px-2.5 py-1 text-xs font-semibold text-white hover:bg-accent/90"
                    >
                      Save Case
                    </button>
                  </div>
                </div>
              </form>
            ) : null}

            {/* Accessible Test Case Pills (no nested button inside button/role=button) */}
            <div className="flex flex-wrap gap-1.5">
              {allTestCases.map((tc) => {
                const res = runResult?.results.find((r) => r.id === tc.id);
                const isSelected = selectedTestId === tc.id;

                return (
                  <div
                    key={tc.id}
                    className={`inline-flex items-center rounded-md border text-xs transition-colors ${
                      isSelected
                        ? 'border-accent bg-accent/20 text-white'
                        : res
                          ? res.passed
                            ? 'border-[#15803D]/40 bg-[#15803D]/15 text-[#BBF7D0]'
                            : 'border-[#BE123C]/50 bg-[#BE123C]/20 text-[#FECDD3]'
                          : 'border-stage-border bg-stage-bg text-stage-ink/80'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedTestId(tc.id)}
                      className="inline-flex items-center gap-1.5 px-2 py-1 text-left font-medium"
                    >
                      {res ? (
                        res.passed ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#4ADE80]" aria-hidden />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 shrink-0 text-[#FB7185]" aria-hidden />
                        )
                      ) : (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-stage-ink/40" aria-hidden />
                      )}
                      <span>{tc.name}</span>
                      {res ? (
                        <span className="font-mono text-xs opacity-70">
                          {res.durationMs}ms
                        </span>
                      ) : null}
                    </button>

                    {tc.isCustom ? (
                      <button
                        type="button"
                        onClick={() =>
                          setCustomTests((prev) => prev.filter((item) => item.id !== tc.id))
                        }
                        aria-label={`Remove ${tc.name}`}
                        title="Remove custom test"
                        className="border-l border-stage-border px-1.5 py-1 text-stage-ink/60 hover:text-[#FB7185]"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden />
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>

            {/* Selected Test Diff View */}
            {(() => {
              const activeCase =
                allTestCases.find((tc) => tc.id === selectedTestId) ?? allTestCases[0];
              if (!activeCase) return null;
              const res =
                selectedResult ?? runResult?.results.find((r) => r.id === activeCase.id);

              return (
                <div className="rounded-md border border-stage-border bg-stage-bg px-2.5 py-1.5 font-mono text-xs">
                  <div className="flex flex-wrap gap-x-4 gap-y-0.5">
                    <span className="text-stage-ink/60">
                      Input:{' '}
                      <span className="text-stage-ink">{activeCase.inputDisplay}</span>
                    </span>
                    <span className="text-stage-ink/60">
                      Expected:{' '}
                      <span className="text-[#86EFAC]">
                        {res ? res.expectedDisplay : JSON.stringify(activeCase.expected)}
                      </span>
                    </span>
                    {res ? (
                      <span className="text-stage-ink/60">
                        Actual:{' '}
                        <span className={res.passed ? 'text-[#86EFAC]' : 'text-[#FDA4AF]'}>
                          {res.actualDisplay}
                        </span>
                      </span>
                    ) : null}
                  </div>
                  {res?.error ? (
                    <div className="mt-1 text-[#FDA4AF]">{res.error}</div>
                  ) : null}
                </div>
              );
            })()}

            {stdoutOpen ? (
              <div className="rounded-md border border-stage-border bg-stage-bg p-2 font-mono text-xs">
                <div className="mb-1 text-stage-ink/60">
                  stdout ({runResult?.stdout.length ?? 0} chars)
                </div>
                <pre className="max-h-20 overflow-y-auto whitespace-pre-wrap text-stage-ink/85">
                  {runResult?.stdout.trim() ? runResult.stdout : '(no stdout captured)'}
                </pre>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
