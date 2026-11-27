'use client';

export type StripTone = 'neutral' | 'accent' | 'ok' | 'warn' | 'bad';
export type StageTheme = 'dark' | 'paper';

export interface TelemetryMetric {
  label: string;
  value: string;
  tone?: StripTone;
}

export interface TelemetryStripProps {
  metrics: TelemetryMetric[];
  theme?: StageTheme;
  statusText?: string;
  statusTone?: StripTone;
}

const DARK_TONE: Record<StripTone, string> = {
  neutral: 'text-stage-ink',
  accent: 'text-[#5EEAD4]',
  ok: 'text-[#4ADE80]',
  warn: 'text-[#FBBF24]',
  bad: 'text-[#FB7185]',
};

const PAPER_TONE: Record<StripTone, string> = {
  neutral: 'text-ink',
  accent: 'text-accent',
  ok: 'text-ok',
  warn: 'text-warn',
  bad: 'text-bad',
};

const DOT_COLOR: Record<StripTone, string> = {
  neutral: 'bg-ink-muted',
  accent: 'bg-accent',
  ok: 'bg-ok',
  warn: 'bg-warn',
  bad: 'bg-bad',
};

export function TelemetryStrip({
  metrics,
  theme = 'paper',
  statusText,
  statusTone = 'neutral',
}: TelemetryStripProps) {
  const isDark = theme === 'dark';
  const toneMap = isDark ? DARK_TONE : PAPER_TONE;

  return (
    <div
      className={`flex min-h-[32px] flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b px-3 py-1 text-xs ${
        isDark
          ? 'border-stage-border bg-stage-bg/90 text-stage-ink'
          : 'border-hairline bg-subtle/60 text-ink'
      }`}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {metrics.slice(0, 3).map((m) => {
          const tone = m.tone ?? 'neutral';
          return (
            <div key={m.label} className="flex items-center gap-1.5">
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${DOT_COLOR[tone]}`}
                aria-hidden
              />
              <span
                className={
                  isDark ? 'text-stage-ink/70' : 'text-ink-muted'
                }
              >
                {m.label}
              </span>
              <span
                className={`font-mono font-semibold tabular-nums ${toneMap[tone]}`}
              >
                {m.value}
              </span>
            </div>
          );
        })}
      </div>

      {statusText ? (
        <span
          className={`truncate text-xs font-medium ${toneMap[statusTone]}`}
          title={statusText}
        >
          {statusText}
        </span>
      ) : null}
    </div>
  );
}
