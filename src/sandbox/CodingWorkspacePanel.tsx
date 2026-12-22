'use client';

import { loadCodingSpec } from '@/content/specs/registry';
import type { CodingSpec } from '@/content/specs/types';
import { TracePlayer } from '@/visuals/algo/TracePlayer';
import { locateLine, type Frame } from '@/visuals/algo/types';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CodeWorkspace } from './CodeWorkspace';
import { sandboxRunner } from './runnerClient';
import { makeStub } from './stub';
import type { SupportedLanguage, VirtualFile } from './types';

export interface CodingWorkspacePanelProps {
  moduleId: string;
  spec: CodingSpec;
  defaultLanguage?: SupportedLanguage;
  onSaveSubmission?: (
    language: SupportedLanguage,
    filesJson: string,
    passedCount: number,
    totalCount: number
  ) => Promise<void>;
}

type Mode = 'solution' | 'practice';
type View = 'both' | 'animation' | 'code';
type FilesByLang = Record<SupportedLanguage, VirtualFile[]>;

const isSolutionFile = (f: VirtualFile) => f.path.startsWith('solution');
const draftKey = (moduleId: string) => `studio:draft:${moduleId}`;

function buildStubs(spec: CodingSpec): FilesByLang {
  const entry = spec.io?.className ?? spec.entryFnName;
  const forLang = (lang: SupportedLanguage) =>
    spec.starterFiles[lang].map((f) =>
      isSolutionFile(f)
        ? spec.stub?.[lang]
          ? { ...f, content: spec.stub[lang]! }
          : makeStub(lang, f, entry)
        : f
    );
  return { python: forLang('python'), typescript: forLang('typescript') };
}

function loadDraft(moduleId: string, stubs: FilesByLang): FilesByLang {
  try {
    const raw = window.localStorage.getItem(draftKey(moduleId));
    if (!raw) return stubs;
    const saved = JSON.parse(raw) as Partial<Record<SupportedLanguage, string>>;
    const merge = (lang: SupportedLanguage) =>
      stubs[lang].map((f) => (isSolutionFile(f) && saved[lang] ? { ...f, content: saved[lang]! } : f));
    return { python: merge('python'), typescript: merge('typescript') };
  } catch {
    return stubs;
  }
}

export function CodingWorkspacePanel({
  moduleId,
  spec,
  defaultLanguage,
  onSaveSubmission,
}: CodingWorkspacePanelProps) {
  const initialLang: SupportedLanguage = defaultLanguage ?? spec.defaultLang ?? 'python';
  const [language, setLanguage] = useState<SupportedLanguage>(initialLang);
  const [mode, setMode] = useState<Mode>('solution');
  const [view, setView] = useState<View>('both');
  // The page only receives plain data, so the animation (functions) is loaded here.
  const [trace, setTrace] = useState<CodingSpec['trace'] | null>(null);
  useEffect(() => {
    let live = true;
    loadCodingSpec(spec.id).then((full) => live && setTrace(() => full?.trace ?? undefined));
    return () => {
      live = false;
    };
  }, [spec.id]);
  const hasTrace = trace !== undefined;
  const [frame, setFrame] = useState<Frame | null>(null);

  // Route-leave cleanup for Web Workers / Pyodide
  useEffect(() => () => sandboxRunner.dispose(), []);

  const stubs = useMemo(() => buildStubs(spec), [spec]);
  const practiceFiles = useMemo(
    () => (mode === 'practice' ? loadDraft(moduleId, stubs) : stubs),
    [mode, moduleId, stubs]
  );

  const saveDraft = useCallback(
    (files: FilesByLang) => {
      const pick = (lang: SupportedLanguage) => {
        const text = files[lang].find(isSolutionFile)?.content;
        return text === stubs[lang].find(isSolutionFile)?.content ? undefined : text;
      };
      try {
        window.localStorage.setItem(
          draftKey(moduleId),
          JSON.stringify({ python: pick('python'), typescript: pick('typescript') })
        );
      } catch {
        // Private mode or a full store: the draft just lives until the page closes.
      }
    },
    [moduleId, stubs]
  );

  const traceLine = useMemo(() => {
    if (mode !== 'solution' || !frame?.code) return null;
    const file = spec.starterFiles[language].find(isSolutionFile);
    return file ? locateLine(file.content, language === 'python' ? frame.code.py : frame.code.ts) : null;
  }, [frame, language, mode, spec]);

  const tab = (active: boolean) =>
    `rounded px-2.5 py-1 font-sans text-xs font-medium transition-colors ${
      active ? 'bg-accent text-canvas' : 'text-ink-secondary hover:text-ink'
    }`;

  return (
    <div className="stage-scope flex h-full flex-col overflow-hidden bg-canvas text-ink">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-surface px-3 py-1.5">
        <div className="inline-flex rounded-md border border-hairline p-0.5" role="group" aria-label="Code shown">
          <button type="button" aria-pressed={mode === 'solution'} className={tab(mode === 'solution')} onClick={() => setMode('solution')}>
            Solution
          </button>
          <button type="button" aria-pressed={mode === 'practice'} className={tab(mode === 'practice')} onClick={() => setMode('practice')}>
            Solve it yourself
          </button>
        </div>
        {hasTrace && (
          <div className="inline-flex rounded-md border border-hairline p-0.5" role="group" aria-label="Workspace layout">
            {(['both', 'animation', 'code'] as const).map((v) => (
              <button key={v} type="button" aria-pressed={view === v} className={tab(view === v)} onClick={() => setView(v)}>
                {v === 'both' ? 'Split' : v === 'animation' ? 'Animation' : 'Code'}
              </button>
            ))}
          </div>
        )}
      </div>

      {hasTrace && (
        <div
          className={`flex min-h-0 flex-col border-b border-hairline ${
            view === 'code' ? 'hidden' : view === 'animation' ? 'flex-1' : 'h-[52%] max-lg:h-[460px]'
          }`}
        >
          {trace && <TracePlayer trace={trace} compact globalKeys onFrame={setFrame} />}
        </div>
      )}

      <div className={`min-h-0 flex-1 flex-col ${hasTrace && view === 'animation' ? 'hidden' : 'flex'}`}>
        <CodeWorkspace
          key={mode}
          moduleId={moduleId}
          filesByLang={mode === 'practice' ? practiceFiles : spec.starterFiles}
          resetFiles={mode === 'practice' ? stubs : undefined}
          entryFnName={spec.entryFnName}
          io={spec.io}
          testCases={spec.testCases}
          defaultLanguage={language}
          activeTraceLine={traceLine}
          onLanguageChange={setLanguage}
          onFilesChange={mode === 'practice' ? saveDraft : undefined}
          onSaveSubmission={mode === 'practice' ? onSaveSubmission : undefined}
          testsStartOpen={mode === 'practice' || !hasTrace}
        />
      </div>
    </div>
  );
}
