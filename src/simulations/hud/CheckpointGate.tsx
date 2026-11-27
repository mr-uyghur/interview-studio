'use client';

import type { CheckpointQuestion } from '@/content/types';
import { CheckCircle2, HelpCircle, XCircle } from 'lucide-react';
import { useState } from 'react';

export interface CheckpointGateProps {
  question: CheckpointQuestion;
  title?: string;
  unlocked?: boolean;
  onUnlock?: () => void;
}

export function CheckpointGate({
  question,
  title = 'What breaks first?',
  unlocked: controlledUnlocked,
  onUnlock,
}: CheckpointGateProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [internalUnlocked, setInternalUnlocked] = useState(false);

  const isUnlocked = controlledUnlocked ?? internalUnlocked;
  const isCorrect =
    selectedIndex !== null && selectedIndex === question.correctIndex;

  const handleSelect = (idx: number) => {
    setSelectedIndex(idx);
    if (idx === question.correctIndex) {
      setInternalUnlocked(true);
      onUnlock?.();
    }
  };

  return (
    <div className="my-5 rounded-xl border border-cyan-500/25 bg-[#0d1420] p-4 shadow-md shadow-black/25">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-cyan-300 uppercase">
          <HelpCircle className="h-4 w-4 text-cyan-400" />
          <span>Checkpoint — {title}</span>
        </div>
        {isUnlocked ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
            <CheckCircle2 className="h-3 w-3" />
            Unlocked
          </span>
        ) : (
          <span className="rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] text-slate-400">
            Active Recall
          </span>
        )}
      </div>

      <p className="mb-3 text-sm font-medium leading-relaxed text-slate-100">
        {question.prompt}
      </p>

      <div className="space-y-2">
        {question.options.map((option, idx) => {
          const picked = selectedIndex === idx;
          const correctOption = idx === question.correctIndex;
          const showCorrect = (isUnlocked || isCorrect) && correctOption;
          const showWrong = picked && !correctOption;

          return (
            <button
              key={option}
              type="button"
              onClick={() => handleSelect(idx)}
              className={`flex w-full items-start gap-2.5 rounded-lg border px-3 py-2 text-left text-xs leading-relaxed transition ${
                showCorrect
                  ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-100'
                  : showWrong
                    ? 'border-rose-500/60 bg-rose-500/15 text-rose-100'
                    : 'border-slate-800 bg-[#090d14] text-slate-300 hover:border-slate-700 hover:bg-slate-900/90'
              }`}
            >
              <span className="mt-0.5 font-mono text-[11px] font-semibold text-slate-400">
                {String.fromCharCode(65 + idx)}.
              </span>
              <span className="flex-1">{option}</span>
              {showCorrect ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              ) : showWrong ? (
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              ) : null}
            </button>
          );
        })}
      </div>

      {selectedIndex !== null && !isCorrect && !isUnlocked ? (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-rose-500/30 bg-rose-950/25 px-3 py-2 text-xs text-rose-200">
          <span>Not quite — check which bottleneck saturates first.</span>
          <button
            type="button"
            onClick={() => {
              setSelectedIndex(question.correctIndex);
              setInternalUnlocked(true);
              onUnlock?.();
            }}
            className="shrink-0 font-semibold text-cyan-300 underline-offset-2 hover:underline"
          >
            Reveal answer
          </button>
        </div>
      ) : null}

      {isUnlocked || isCorrect ? (
        <div className="mt-3 rounded-lg border border-emerald-500/30 bg-emerald-950/25 px-3 py-2.5 text-xs leading-relaxed text-emerald-100">
          <span className="font-semibold text-emerald-300">Why: </span>
          {question.explanation}
        </div>
      ) : null}
    </div>
  );
}
