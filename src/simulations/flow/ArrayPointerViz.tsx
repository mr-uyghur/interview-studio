'use client';

import {
  getTraceGenerator,
  TRACE_PRESETS,
} from '@/sandbox/traces';
import type {
  SupportedLanguage,
  TracePointer,
  TraceStep,
} from '@/sandbox/types';
import { motion } from 'framer-motion';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Grid2x2,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';

export interface ArrayPointerVizProps {
  traceGeneratorId: string;
  initialInput?: string;
  inputLabel?: string;
  inputPlaceholder?: string;
  activeLanguage?: SupportedLanguage;
  onActiveLineChange?: (line: number | null) => void;
  theme?: 'dark' | 'paper';
  compact?: boolean;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  enableKeyboard?: boolean;
}

const POINTER_DARK: Record<TracePointer['color'], string> = {
  cyan: 'border-[#2DD4BF]/50 bg-[#0F766E]/30 text-[#99F6E4]',
  amber: 'border-[#FBBF24]/50 bg-[#B45309]/30 text-[#FDE68A]',
  emerald: 'border-[#4ADE80]/50 bg-[#15803D]/30 text-[#BBF7D0]',
  rose: 'border-[#FB7185]/50 bg-[#BE123C]/30 text-[#FECDD3]',
};

const POINTER_PAPER: Record<TracePointer['color'], string> = {
  cyan: 'border-accent/40 bg-accent-soft text-accent',
  amber: 'border-lens/40 bg-lens-soft text-lens',
  emerald: 'border-ok/40 bg-ok/15 text-ok',
  rose: 'border-bad/40 bg-bad/15 text-bad',
};

const CELL_DARK = {
  neutral: 'border-stage-border bg-[#1B2230] text-stage-ink',
  active: 'border-[#2DD4BF]/70 bg-[#0F766E]/25 text-white',
  match: 'border-[#4ADE80]/70 bg-[#15803D]/25 text-[#DCFCE7]',
  eliminated: 'border-stage-border/50 bg-[#0F131B] text-[#64748B] line-through',
  water: 'border-[#38BDF8]/60 bg-[#0284C7]/20 text-[#BAE6FD]',
};

const CELL_PAPER = {
  neutral: 'border-hairline bg-surface text-ink',
  active: 'border-accent bg-accent-soft text-ink',
  match: 'border-ok bg-ok/15 text-ok',
  eliminated: 'border-hairline bg-subtle text-ink-muted line-through',
  water: 'border-accent/50 bg-accent-soft/70 text-accent',
};

export function ArrayPointerViz({
  traceGeneratorId,
  initialInput,
  inputLabel = 'Input',
  inputPlaceholder,
  activeLanguage = 'python',
  onActiveLineChange,
  theme = 'paper',
  compact = false,
  collapsed = false,
  onToggleCollapse,
  enableKeyboard = true,
}: ArrayPointerVizProps) {
  const generator = useMemo(
    () => getTraceGenerator(traceGeneratorId),
    [traceGeneratorId]
  );
  const presets = useMemo(
    () => TRACE_PRESETS[traceGeneratorId] ?? TRACE_PRESETS['two-sum-sorted'],
    [traceGeneratorId]
  );
  const startingRaw = initialInput ?? presets[0]?.rawInput ?? '';

  const [draftInput, setDraftInput] = useState(startingRaw);
  const [appliedInput, setAppliedInput] = useState(startingRaw);
  const [inputError, setInputError] = useState<string | null>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showInputBar, setShowInputBar] = useState(false);
  const [showMatrix, setShowMatrix] = useState(false);

  // Reset when problem/generator or initialInput changes
  useEffect(() => {
    const nextRaw = initialInput ?? presets[0]?.rawInput ?? '';
    setDraftInput(nextRaw);
    setAppliedInput(nextRaw);
    setInputError(null);
    setStepIdx(0);
    setIsPlaying(false);
    setShowMatrix(false);
  }, [traceGeneratorId, initialInput, presets]);

  const { steps } = useMemo(() => {
    const check = generator.validateInput(appliedInput);
    if (!check.ok) {
      const fallback = generator.validateInput(presets[0]?.rawInput ?? '');
      return {
        steps: fallback.ok ? (generator.generate(fallback.parsed) as TraceStep[]) : [],
      };
    }
    return { steps: generator.generate(check.parsed) as TraceStep[] };
  }, [generator, appliedInput, presets]);

  const safeStepIdx = Math.min(stepIdx, Math.max(0, steps.length - 1));
  const currentStep = steps[safeStepIdx];

  // Emit active Monaco trace line whenever step or language changes
  useEffect(() => {
    if (!onActiveLineChange) return;
    if (!currentStep) {
      onActiveLineChange(null);
      return;
    }
    const line =
      activeLanguage === 'python' ? currentStep.pyLine : currentStep.tsLine;
    onActiveLineChange(line > 0 ? line : null);
  }, [activeLanguage, currentStep, onActiveLineChange]);

  useEffect(() => {
    if (!isPlaying || steps.length <= 1) return;
    const timer = setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= steps.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 700);
    return () => clearInterval(timer);
  }, [isPlaying, steps.length]);

  // Keyboard step controls (ArrowLeft / ArrowRight / Space)
  useEffect(() => {
    if (!enableKeyboard || collapsed || steps.length <= 1) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          target.isContentEditable ||
          target.closest('.monaco-editor')
        ) {
          return;
        }
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIsPlaying(false);
        setStepIdx((prev) => Math.max(0, prev - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setIsPlaying(false);
        setStepIdx((prev) => Math.min(steps.length - 1, prev + 1));
      } else if (e.key === ' ') {
        e.preventDefault();
        setStepIdx((prev) => (prev >= steps.length - 1 ? 0 : prev));
        setIsPlaying((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enableKeyboard, collapsed, steps.length]);

  const handleDraftChange = (val: string) => {
    setDraftInput(val);
    const check = generator.validateInput(val);
    if (!check.ok) {
      setInputError(check.error);
    } else {
      setInputError(null);
      setAppliedInput(val);
      setStepIdx(0);
      setIsPlaying(false);
    }
  };

  const applyPreset = (rawInput: string) => {
    setDraftInput(rawInput);
    setInputError(null);
    setAppliedInput(rawInput);
    setStepIdx(0);
    setIsPlaying(false);
  };

  const isDark = theme === 'dark';
  const ptrMap = isDark ? POINTER_DARK : POINTER_PAPER;
  const cellMap = isDark ? CELL_DARK : CELL_PAPER;

  const borderCls = isDark ? 'border-stage-border' : 'border-hairline';
  const surfaceCls = isDark
    ? 'bg-stage-bg text-stage-ink'
    : 'bg-surface text-ink';
  const subBarCls = isDark ? 'bg-[#19202D]' : 'bg-subtle/70';
  const btnCls = isDark
    ? 'bg-white/5 text-stage-ink/80 hover:bg-white/10 hover:text-stage-ink'
    : 'bg-subtle text-ink-secondary hover:bg-hairline/60 hover:text-ink';

  if (collapsed) {
    return (
      <div
        className={`flex h-9 items-center justify-between border-b px-3 text-xs ${borderCls} ${subBarCls} ${isDark ? 'text-stage-ink' : 'text-ink'}`}
      >
        <div className="flex items-center gap-2">
          <span className="font-semibold">Pointer Trace</span>
          {currentStep ? (
            <span className={isDark ? 'text-stage-ink/65' : 'text-ink-muted'}>
              Step {safeStepIdx + 1}/{steps.length} · {currentStep.title}
            </span>
          ) : null}
        </div>
        {onToggleCollapse ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium transition-colors ${btnCls}`}
          >
            <ChevronDown className="h-3.5 w-3.5" aria-hidden />
            Show Trace
          </button>
        ) : null}
      </div>
    );
  }

  if (!currentStep) return null;

  const toneByIndex = new Map<number, keyof typeof CELL_DARK>();
  for (const h of currentStep.highlights ?? []) {
    toneByIndex.set(h.index, h.tone);
  }

  const pointersByIndex = new Map<number, TracePointer[]>();
  for (const ptr of currentStep.pointers) {
    const list = pointersByIndex.get(ptr.index) ?? [];
    list.push(ptr);
    pointersByIndex.set(ptr.index, list);
  }

  const isRainWater = traceGeneratorId === 'trapping-rain-water';
  const isContainerWater = traceGeneratorId === 'container-with-most-water';
  const supportsPairMatrix =
    (traceGeneratorId === 'two-sum-sorted' || traceGeneratorId === 'two-sum') &&
    currentStep.array.length <= 12;

  const maxBarHeight =
    isRainWater || isContainerWater
      ? Math.max(
          1,
          ...currentStep.array.map(
            (h, i) => h + (currentStep.waterHeights?.[i] ?? 0)
          )
        )
      : 1;

  const barScalePx = compact ? 52 : 112;
  const eliminatedSet = new Set(
    (currentStep.eliminatedCells ?? []).map((c) => `${c.r},${c.c}`)
  );
  const activeL = currentStep.pointers.find((p) => p.name === 'L')?.index;
  const activeR = currentStep.pointers.find((p) => p.name === 'R')?.index;

  return (
    <div className={`flex flex-col border-b ${borderCls} ${surfaceCls}`}>
      {/* Compact Stepper Header (36px) */}
      <div
        className={`flex min-h-[36px] flex-wrap items-center justify-between gap-2 border-b px-3 py-1 ${borderCls} ${subBarCls}`}
      >
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setStepIdx(0);
            }}
            aria-label="Reset trace"
            title="Reset"
            className={`rounded p-1 transition-colors ${btnCls}`}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setStepIdx((p) => Math.max(0, p - 1));
            }}
            disabled={safeStepIdx === 0}
            aria-label="Previous step (Left arrow)"
            title="Previous (←)"
            className={`rounded p-1 transition-colors disabled:opacity-40 ${btnCls}`}
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => {
              if (safeStepIdx >= steps.length - 1) setStepIdx(0);
              setIsPlaying((p) => !p);
            }}
            aria-label={isPlaying ? 'Pause trace' : 'Play trace (Space)'}
            className="inline-flex h-6 items-center gap-1 rounded bg-accent px-2 text-xs font-medium text-white transition-colors hover:bg-accent/90"
          >
            {isPlaying ? (
              <Pause className="h-3 w-3" aria-hidden />
            ) : (
              <Play className="h-3 w-3 fill-current" aria-hidden />
            )}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setStepIdx((p) => Math.min(steps.length - 1, p + 1));
            }}
            disabled={safeStepIdx >= steps.length - 1}
            aria-label="Next step (Right arrow)"
            title="Next (→)"
            className={`rounded p-1 transition-colors disabled:opacity-40 ${btnCls}`}
          >
            <ChevronRight className="h-3.5 w-3.5" aria-hidden />
          </button>
          <span
            className={`ml-1 font-mono text-xs tabular-nums ${
              isDark ? 'text-stage-ink/70' : 'text-ink-muted'
            }`}
          >
            {safeStepIdx + 1}/{steps.length}
          </span>
        </div>

        <div className="hidden min-w-0 flex-1 items-center gap-2 truncate text-xs md:flex">
          <span className="truncate font-medium">{currentStep.title}</span>
        </div>

        <div className="flex items-center gap-1.5">
          {supportsPairMatrix ? (
            <button
              type="button"
              onClick={() => setShowMatrix((m) => !m)}
              className={`inline-flex h-6 items-center gap-1 rounded px-2 text-xs transition-colors ${btnCls}`}
            >
              <Grid2x2 className="h-3 w-3" aria-hidden />
              <span>Matrix</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => setShowInputBar((s) => !s)}
            className={`inline-flex h-6 items-center gap-1 rounded px-2 text-xs transition-colors ${btnCls}`}
          >
            <SlidersHorizontal className="h-3 w-3" aria-hidden />
            <span>Input</span>
          </button>

          {onToggleCollapse ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse trace strip"
              className={`inline-flex h-6 items-center gap-1 rounded px-1.5 text-xs transition-colors ${btnCls}`}
            >
              <ChevronUp className="h-3.5 w-3.5" aria-hidden />
            </button>
          ) : null}
        </div>
      </div>

      {/* Collapsible Input & Presets Bar */}
      {showInputBar ? (
        <div
          className={`space-y-1.5 border-b px-3 py-2 text-xs ${borderCls} ${subBarCls}`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <label className="font-mono text-xs opacity-75">{inputLabel}</label>
            <input
              type="text"
              value={draftInput}
              onChange={(e) => handleDraftChange(e.target.value)}
              placeholder={inputPlaceholder}
              aria-label="Trace custom input"
              className={`min-w-[200px] flex-1 rounded border px-2 py-1 font-mono text-xs focus:outline-none ${
                isDark
                  ? 'border-stage-border bg-stage-bg text-stage-ink focus:border-accent'
                  : 'border-hairline bg-surface text-ink focus:border-accent'
              } ${inputError ? 'border-bad' : ''}`}
            />
          </div>
          {inputError ? (
            <p className="font-mono text-xs text-bad">{inputError}</p>
          ) : null}
          <div className="flex flex-wrap gap-1.5">
            {presets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.rawInput)}
                className={`rounded border px-2 py-0.5 font-mono text-xs ${
                  appliedInput.trim() === preset.rawInput.trim()
                    ? 'border-accent bg-accent/20 text-accent'
                    : btnCls
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* Visual Strip (~104px in compact mode) */}
      <div
        className={`flex flex-col justify-center gap-1.5 px-3 ${
          compact ? 'min-h-[102px] py-2' : 'min-h-[160px] py-3'
        }`}
      >
        {/* Water + Stone Column Mode (Trapping Rain Water & Container) */}
        {isRainWater || isContainerWater ? (
          <div className="flex items-end justify-center gap-1.5 overflow-x-auto pt-4">
            {currentStep.array.map((h, idx) => {
              const water = isRainWater
                ? (currentStep.waterHeights?.[idx] ?? 0)
                : 0;
              const ptrs = pointersByIndex.get(idx) ?? [];
              const barPx = Math.max(4, Math.round((h / maxBarHeight) * barScalePx));
              const waterPx = Math.round((water / maxBarHeight) * barScalePx);
              const isInContainer =
                isContainerWater &&
                activeL !== undefined &&
                activeR !== undefined &&
                idx > activeL &&
                idx < activeR;

              return (
                <div
                  key={idx}
                  className="flex min-w-[26px] flex-col items-center justify-end"
                >
                  {ptrs.length > 0 ? (
                    <div className="mb-0.5 flex gap-0.5">
                      {ptrs.map((ptr) => (
                        <motion.span
                          key={ptr.name}
                          layout
                          className={`rounded border px-1 font-mono text-xs font-semibold ${ptrMap[ptr.color]}`}
                        >
                          {ptr.name}
                        </motion.span>
                      ))}
                    </div>
                  ) : null}

                  <div className="flex w-6 flex-col justify-end overflow-hidden rounded-t">
                    {water > 0 ? (
                      <div
                        style={{ height: Math.max(10, waterPx) }}
                        className="flex w-full items-center justify-center border-x border-t border-[#38BDF8]/60 bg-[#38BDF8]/35 font-mono text-xs font-semibold text-[#BAE6FD]"
                      >
                        {water}
                      </div>
                    ) : null}
                    <div
                      style={{ height: barPx }}
                      className={`flex w-full items-end justify-center pb-0.5 font-mono text-xs font-semibold ${
                        ptrs.length > 0
                          ? 'bg-accent text-white'
                          : isInContainer
                            ? isDark
                              ? 'bg-[#0F766E]/45 text-stage-ink'
                              : 'bg-accent-soft text-accent'
                            : isDark
                              ? 'bg-[#334155] text-stage-ink'
                              : 'bg-strong text-ink'
                      }`}
                    >
                      {h}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Array Tape Mode */
          <div className="flex flex-wrap items-end justify-center gap-1.5">
            {currentStep.array.map((val, idx) => {
              const ptrs = pointersByIndex.get(idx) ?? [];
              const tone = toneByIndex.get(idx) ?? 'neutral';
              return (
                <div key={idx} className="flex flex-col items-center gap-0.5">
                  <div className="flex min-h-[20px] items-center gap-0.5">
                    {ptrs.map((ptr) => (
                      <motion.span
                        key={ptr.name}
                        layout
                        className={`rounded border px-1.5 font-mono text-xs font-semibold ${ptrMap[ptr.color]}`}
                      >
                        {ptr.name}
                      </motion.span>
                    ))}
                  </div>
                  <div
                    className={`flex h-9 min-w-[36px] items-center justify-center rounded-md border px-2 font-mono text-xs font-semibold transition-colors ${cellMap[tone]}`}
                  >
                    {val}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Optional Pair Matrix Drawer for Two Sum Sorted */}
        {showMatrix && supportsPairMatrix ? (
          <div className={`mt-1 overflow-x-auto border-t pt-2 ${borderCls}`}>
            <div
              className="inline-grid gap-1"
              style={{
                gridTemplateColumns: `28px repeat(${currentStep.array.length}, minmax(26px, 1fr))`,
              }}
            >
              <div />
              {currentStep.array.map((v, c) => (
                <div key={`c-${c}`} className="text-center font-mono text-xs opacity-60">
                  {v}
                </div>
              ))}
              {currentStep.array.map((rv, r) => (
                <React.Fragment key={`r-${r}`}>
                  <div className="flex items-center justify-end pr-1 font-mono text-xs opacity-60">
                    {rv}
                  </div>
                  {currentStep.array.map((_, c) => {
                    if (r >= c) {
                      return <div key={`${r}-${c}`} className="h-6 w-6 rounded opacity-20" />;
                    }
                    const isCur = activeL === r && activeR === c;
                    const isElim = eliminatedSet.has(`${r},${c}`);
                    return (
                      <div
                        key={`${r}-${c}`}
                        className={`flex h-6 w-6 items-center justify-center rounded border font-mono text-xs ${
                          isCur
                            ? 'border-accent bg-accent/25 font-bold'
                            : isElim
                              ? 'border-bad/30 bg-bad/15 text-bad'
                              : borderCls
                        }`}
                      >
                        {isElim ? '×' : currentStep.array[r] + currentStep.array[c]}
                      </div>
                    );
                  })}
                </React.Fragment>
              ))}
            </div>
          </div>
        ) : null}

        {/* Invariant + Key Metric Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <p
            className={`min-w-0 flex-1 truncate ${
              isDark ? 'text-stage-ink/80' : 'text-ink-secondary'
            }`}
            title={currentStep.invariant}
          >
            {currentStep.invariant}
          </p>
          <div className="flex shrink-0 items-center gap-1.5 font-mono text-xs">
            {currentStep.foundTriplets && currentStep.foundTriplets.length > 0 ? (
              <span className="rounded border border-ok/40 bg-ok/15 px-1.5 py-0.5 text-ok">
                {currentStep.foundTriplets.map((t) => `[${t.join(',')}]`).join(' ')}
              </span>
            ) : null}
            {Object.entries(currentStep.auxMetrics ?? {})
              .slice(0, 2)
              .map(([k, v]) => (
                <span
                  key={k}
                  className={`rounded border px-1.5 py-0.5 ${borderCls} ${
                    isDark ? 'text-stage-ink/85' : 'text-ink-secondary'
                  }`}
                >
                  {k}: {String(v)}
                </span>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
