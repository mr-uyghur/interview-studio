'use client';

import { Check, Flag } from 'lucide-react';
import { useState } from 'react';
import type { ReviewDrill as Drill } from '@/content/practice/types';
import { useStudyActions, useStudyData } from '../AppProvider';
import { clock, primaryButton, quietButton, useElapsed } from './shared';

const SEVERITY = { blocker: 'text-bad', major: 'text-warn', minor: 'text-ink-muted' } as const;

/** Read a change, flag the lines you would comment on, then see what you missed. */
export function ReviewDrillRunner({ drills }: { drills: Drill[] }) {
  const { snapshot } = useStudyData();
  const { savePractice } = useStudyActions();
  const [drill, setDrill] = useState<Drill | null>(null);
  const [flags, setFlags] = useState<number[]>([]);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [took, setTook] = useState<number | null>(null);
  const elapsed = useElapsed(startedAt);

  const open = (d: Drill) => {
    setDrill(d);
    setFlags([]);
    setTook(null);
    setStartedAt(Date.now());
  };

  if (!drill) {
    return (
      <ul className="grid gap-3 sm:grid-cols-2">
        {drills.map((d) => {
          const last = snapshot.practice.find((s) => s.kind === 'code-review' && s.title === d.title);
          return (
            <li key={d.id}>
              <button type="button" onClick={() => open(d)} className="h-full w-full rounded-xl border border-hairline bg-surface p-5 text-left transition-colors hover:border-strong">
                <span className="flex items-center justify-between font-sans text-xs text-ink-muted">
                  <span>{d.difficulty} · {d.language === 'python' ? 'Python' : 'TypeScript'}</span>
                  {last && <span className="font-mono tabular-nums">last {last.score}%</span>}
                </span>
                <span className="mt-1.5 block font-sans text-base font-semibold text-ink">{d.title}</span>
                <span className="mt-1 block font-sans text-sm leading-relaxed text-ink-secondary">{d.brief}</span>
              </button>
            </li>
          );
        })}
      </ul>
    );
  }

  const done = took !== null;
  const lines = drill.code.replace(/\n$/, '').split('\n');
  const near = (issue: Drill['issues'][number]) => flags.some((f) => issue.lines.includes(f));
  const found = drill.issues.filter(near);
  const stray = flags.filter((f) => !drill.issues.some((i) => i.lines.includes(f)));
  const issueAt = (n: number) => drill.issues.findIndex((i) => i.lines.includes(n));

  const finish = () => {
    const sec = Math.round(elapsed);
    setTook(sec);
    setStartedAt(null);
    void savePractice({
      kind: 'code-review',
      moduleId: null,
      title: drill.title,
      durationSec: sec,
      // Each stray flag costs half an issue, so flagging every line does not pay.
      score: Math.max(0, Math.round(((found.length - stray.length * 0.5) / drill.issues.length) * 100)),
      detailJson: JSON.stringify({ drill: drill.id, flags, found: found.map((i) => i.title) }),
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <h2 className="font-serif text-2xl font-medium text-ink">{drill.title}</h2>
          <p className="mt-1 font-sans text-sm leading-relaxed text-ink-secondary">{drill.brief}</p>
        </div>
        <span className="font-mono text-lg tabular-nums text-ink">{clock(took ?? elapsed)}</span>
      </div>
      <p className="font-sans text-sm text-ink-muted">
        {done ? `You found ${found.length} of ${drill.issues.length}${stray.length ? `, with ${stray.length} flags on fine lines` : ''}.` : 'Select every line you would comment on. The number of problems is not given.'}
      </p>
      <ol className="stage-scope overflow-x-auto rounded-xl border border-hairline bg-canvas py-3">
        {lines.map((text, i) => {
          const n = i + 1;
          const on = flags.includes(n);
          const issue = done ? issueAt(n) : -1;
          return (
            <li key={n}>
              <button
                type="button"
                aria-pressed={on}
                disabled={done || !text.trim()}
                onClick={() => setFlags(on ? flags.filter((f) => f !== n) : [...flags, n])}
                className={`flex w-full min-w-max items-center gap-3 px-3 py-px text-left font-mono text-[13px] leading-6 text-ink enabled:hover:bg-subtle ${issue >= 0 ? (near(drill.issues[issue]) ? 'bg-ok/15' : 'bg-bad/15') : on ? 'bg-warn/15' : ''}`}
              >
                <span className="w-7 shrink-0 select-none text-right text-xs text-ink-muted">{n}</span>
                <span className="w-4 shrink-0">{on && <Flag className="h-3.5 w-3.5 text-warn" aria-label="Flagged" />}</span>
                <span className="whitespace-pre">{text || ' '}</span>
                {issue >= 0 && drill.issues[issue].lines[0] === n && <span className="ml-2 font-sans text-xs font-semibold text-ink-secondary">{issue + 1}</span>}
              </button>
            </li>
          );
        })}
      </ol>
      {!done ? (
        <div className="flex gap-3">
          <button type="button" className={primaryButton} onClick={finish}>Submit review</button>
          <button type="button" className={quietButton} onClick={() => setDrill(null)}>Back</button>
        </div>
      ) : (
        <>
          <ol className="space-y-3">
            {drill.issues.map((issue, i) => (
              <li key={issue.title} className="rounded-xl border border-hairline bg-surface p-4 font-sans text-sm leading-relaxed">
                <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                  <span className="font-mono text-xs text-ink-muted">{i + 1}</span>
                  {issue.title}
                  <span className={`text-xs font-medium ${SEVERITY[issue.severity]}`}>{issue.severity}</span>
                  <span className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-ink-muted">{near(issue) ? <><Check className="h-3.5 w-3.5 text-ok" aria-hidden /> found</> : 'missed'}</span>
                </p>
                <p className="mt-1.5 text-ink-secondary">{issue.why}</p>
                <p className="mt-1.5 text-ink-secondary"><span className="font-medium text-ink">Fix: </span>{issue.fix}</p>
              </li>
            ))}
            {drill.decoys?.filter((d) => flags.includes(d.line)).map((d) => (
              <li key={d.line} className="rounded-xl border border-hairline p-4 font-sans text-sm text-ink-secondary"><span className="font-medium text-ink">Line {d.line} is fine. </span>{d.why}</li>
            ))}
          </ol>
          <div className="flex gap-3">
            <button type="button" className={primaryButton} onClick={() => setDrill(null)}>Pick another</button>
            <button type="button" className={quietButton} onClick={() => open(drill)}>Try again</button>
          </div>
        </>
      )}
    </div>
  );
}
