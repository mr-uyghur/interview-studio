'use client';

import { Maximize2, Minimize2, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import {
  TelemetryStrip,
  type StageTheme,
  type StripTone,
  type TelemetryMetric,
} from './TelemetryStrip';

export interface StageFrameProps {
  /** 'dark' for Slate Observatory 3D figures; 'paper' for Warm Paper 2D figures. */
  theme?: StageTheme;
  /** Tier 1 guided toolbar: keep to 1-2 controls relevant to the active preset. */
  toolbarControls?: ReactNode;
  /** Tier 1 KPI strip: 2-3 primary metrics. */
  metrics: TelemetryMetric[];
  statusText?: string;
  statusTone?: StripTone;
  /** Tier 2 Parameters drawer content (manual sliders, overrides, etc.). */
  parametersContent?: ReactNode;
  onReset?: () => void;
  cinemaMode?: boolean;
  onToggleCinema?: () => void;
  children: ReactNode;
}

export function StageFrame({
  theme = 'paper',
  toolbarControls,
  metrics,
  statusText,
  statusTone = 'neutral',
  parametersContent,
  onReset,
  cinemaMode = false,
  onToggleCinema,
  children,
}: StageFrameProps) {
  const [paramsOpen, setParamsOpen] = useState(false);
  const isDark = theme === 'dark';

  const shellClass = isDark
    ? 'bg-stage-bg text-stage-ink'
    : 'bg-surface text-ink';
  const barClass = isDark
    ? 'border-stage-border bg-stage-bg'
    : 'border-hairline bg-surface';
  const btnClass = isDark
    ? 'border-stage-border bg-white/5 text-stage-ink/85 hover:bg-white/10 hover:text-stage-ink'
    : 'border-hairline bg-subtle text-ink-secondary hover:border-strong hover:text-ink';
  const activeBtnClass = isDark
    ? 'border-accent/60 bg-accent/20 text-[#5EEAD4]'
    : 'border-accent/50 bg-accent-soft text-accent';

  return (
    <div className={`relative flex h-full w-full flex-col overflow-hidden ${shellClass}`}>
      {/* Tier 1: Compact 36px Guided Toolbar */}
      <div
        className={`flex min-h-[36px] flex-wrap items-center justify-between gap-2 border-b px-3 py-1 ${barClass}`}
      >
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {toolbarControls}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {parametersContent ? (
            <button
              type="button"
              onClick={() => setParamsOpen((prev) => !prev)}
              aria-expanded={paramsOpen}
              className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2 text-xs font-medium transition-colors ${
                paramsOpen ? activeBtnClass : btnClass
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden />
              <span>Parameters</span>
            </button>
          ) : null}

          {onToggleCinema ? (
            <button
              type="button"
              onClick={onToggleCinema}
              aria-label={cinemaMode ? 'Exit cinema mode' : 'Enter cinema mode'}
              className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2 text-xs font-medium transition-colors ${btnClass}`}
            >
              {cinemaMode ? (
                <Minimize2 className="h-3.5 w-3.5" aria-hidden />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" aria-hidden />
              )}
              <span>{cinemaMode ? 'Exit' : 'Cinema'}</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Tier 1: Compact 32px KPI Strip */}
      <TelemetryStrip
        metrics={metrics}
        theme={theme}
        statusText={statusText}
        statusTone={statusTone}
      />

      {/* Stage Viewport + Optional Tier 2 Parameters Drawer */}
      <div className="relative min-h-0 flex-1">
        {children}

        {paramsOpen && parametersContent ? (
          <div
            role="region"
            aria-label="Simulation parameters"
            className={`absolute top-2 right-2 z-20 max-h-[calc(100%-1rem)] w-80 max-w-[calc(100%-1rem)] overflow-y-auto rounded-xl border p-3 shadow-lg ${
              isDark
                ? 'border-stage-border bg-[#19202D] text-stage-ink'
                : 'border-hairline bg-surface text-ink'
            }`}
          >
            <div
              className={`mb-2.5 flex items-center justify-between border-b pb-2 ${
                isDark ? 'border-stage-border' : 'border-hairline'
              }`}
            >
              <span className="text-xs font-semibold">Parameters</span>
              <div className="flex items-center gap-1.5">
                {onReset ? (
                  <button
                    type="button"
                    onClick={onReset}
                    className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs font-medium transition-colors ${btnClass}`}
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden />
                    Reset
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setParamsOpen(false)}
                  aria-label="Close parameters"
                  className={`rounded p-1 transition-colors ${
                    isDark
                      ? 'text-stage-ink/70 hover:bg-white/10 hover:text-stage-ink'
                      : 'text-ink-muted hover:bg-subtle hover:text-ink'
                  }`}
                >
                  <X className="h-3.5 w-3.5" aria-hidden />
                </button>
              </div>
            </div>

            <div className="space-y-3 text-xs">{parametersContent}</div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
