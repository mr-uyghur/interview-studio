'use client';

import type { CodingSpec } from '@/content/specs/types';
import { ArrayPointerViz } from '@/simulations/flow/ArrayPointerViz';
import { useEffect, useState } from 'react';
import { CodeWorkspace } from './CodeWorkspace';
import { sandboxRunner } from './runnerClient';
import type { SupportedLanguage } from './types';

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

export function CodingWorkspacePanel({
  moduleId,
  spec,
  defaultLanguage,
  onSaveSubmission,
}: CodingWorkspacePanelProps) {
  const initialLang: SupportedLanguage =
    defaultLanguage ?? spec.defaultLang ?? 'python';
  const [language, setLanguage] = useState<SupportedLanguage>(initialLang);
  const [activeTraceLine, setActiveTraceLine] = useState<number | null>(null);
  const [vizCollapsed, setVizCollapsed] = useState(false);

  // Route-leave cleanup for Web Workers / Pyodide
  useEffect(() => {
    return () => {
      sandboxRunner.dispose();
    };
  }, []);

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-stage-border bg-stage-bg text-stage-ink">
      <ArrayPointerViz
        traceGeneratorId={spec.traceGeneratorId}
        initialInput={spec.defaultInput}
        inputLabel={spec.inputLabel}
        inputPlaceholder={spec.inputPlaceholder}
        activeLanguage={language}
        onActiveLineChange={setActiveTraceLine}
        theme="dark"
        compact
        collapsed={vizCollapsed}
        onToggleCollapse={() => setVizCollapsed((c) => !c)}
        enableKeyboard
      />

      <CodeWorkspace
        moduleId={moduleId}
        filesByLang={spec.starterFiles}
        entryFnName={spec.entryFnName}
        testCases={spec.testCases}
        defaultLanguage={initialLang}
        activeTraceLine={activeTraceLine}
        onLanguageChange={setLanguage}
        onSaveSubmission={onSaveSubmission}
      />
    </div>
  );
}
