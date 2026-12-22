'use client';

import Link from 'next/link';
import { Dices, Lightbulb, Pause, Play, Zap } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { BehavioralQuestion, MockKind } from '@/content/practice/types';
import type { LessonCard } from '@/content/mdx';
import { useStudyActions, useStudyData } from '../AppProvider';
import { chip, clock, primaryButton, quietButton, readLocal, shuffled, writeLocal } from './shared';

export interface MockProblem {
  id: string;
  title: string;
  group: string;
  levels: LessonCard['levels'];
}

interface Running {
  problemId: string;
  phase: number;
  /** Seconds already spent per phase, not counting the running stretch. */
  spent: number[];
  /** When the clock was last started; null while paused. */
  since: number | null;
  notes: string[];
  curveballs: string[];
  stage: 'work' | 'score';
}

const LEVELS = [['mid', 'Mid-level'], ['senior', 'Senior'], ['staff', 'Staff']] as const;

/** Timed practice without an interviewer: phases, notes, surprises, then an honest self-score. */
export function MockRunner({ mock, problems, questions = [] }: { mock: MockKind; problems: MockProblem[]; questions?: BehavioralQuestion[] }) {
  const { activeGuide, snapshot } = useStudyData();
  const { savePractice } = useStudyActions();
  const draftKey = `studio:mock:${mock.slug}`;
  const [run, setRun] = useState<Running | null>(null);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [saved, setSaved] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [nudge, setNudge] = useState(-1);
  const [level, setLevel] = useState<'mid' | 'senior' | 'staff'>('mid');
  const [search, setSearch] = useState('');

  useEffect(() => {
    // Resume after a reload, with the clock stopped.
    const draft = readLocal<Running | null>(draftKey, null);
    if (draft && Array.isArray(draft.spent) && draft.spent.length === mock.phases.length) setRun({ ...draft, since: null });
  }, [draftKey, mock.phases.length]);
  useEffect(() => {
    if (activeGuide) setLevel(activeGuide.defaultLevelBar);
  }, [activeGuide]);
  useEffect(() => {
    if (run && !saved) writeLocal(draftKey, run);
  }, [run, saved, draftKey]);
  useEffect(() => {
    if (!run?.since) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [run?.since]);

  const question = questions.find((q) => q.id === run?.problemId);
  const problem = problems.find((p) => p.id === run?.problemId);
  const title = question?.question ?? problem?.title ?? '';
  const spentIn = (i: number) => (run ? run.spent[i] + (run.since && i === run.phase ? Math.max(0, now - run.since) / 1000 : 0) : 0);
  const total = run ? run.spent.reduce((n, _, i) => n + spentIn(i), 0) : 0;
  const planned = mock.phases.reduce((n, p) => n + p.minutes, 0);

  const begin = (id: string) => {
    setNow(Date.now());
    setRun({ problemId: id, phase: 0, spent: mock.phases.map(() => 0), since: Date.now(), notes: mock.phases.map(() => ''), curveballs: [], stage: 'work' });
    setScores({});
    setSaved(false);
    setNudge(-1);
  };
  /** Banks the running stretch into the current phase. */
  const bank = (r: Running) => r.spent.map((s, i) => (r.since && i === r.phase ? s + (Date.now() - r.since) / 1000 : s));
  const goTo = (phase: number) => {
    if (!run) return;
    setNow(Date.now());
    setRun({ ...run, spent: bank(run), phase, since: run.since ? Date.now() : null });
    setNudge(-1);
  };
  const toggle = () => {
    if (!run) return;
    setNow(Date.now());
    setRun(run.since ? { ...run, spent: bank(run), since: null } : { ...run, since: Date.now() });
  };
  const leave = () => {
    writeLocal(draftKey, null);
    setRun(null);
  };

  const pool = useMemo(
    () => (question ? question.followUps : mock.curveballs).filter((c) => !run?.curveballs.includes(c)),
    [question, mock.curveballs, run?.curveballs]
  );

  if (!run) {
    const list = questions.length
      ? questions.map((q) => ({ id: q.id, title: q.question, group: q.signals.join(', ') }))
      : problems;
    const shown = list.filter((p) => `${p.title} ${p.group}`.toLowerCase().includes(search.trim().toLowerCase()));
    return (
      <div className="space-y-6">
        <ol className="flex flex-wrap gap-x-5 gap-y-2 font-sans text-sm text-ink-secondary">
          {mock.phases.map((p) => (
            <li key={p.title}><span className="font-medium text-ink">{p.title}</span> {p.minutes} min</li>
          ))}
          <li className="text-ink-muted">{planned} min in total</li>
        </ol>
        {list.length === 0 ? (
          <p className="rounded-xl border border-hairline bg-surface p-6 font-sans text-sm text-ink-secondary">No problems yet.</p>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" className={primaryButton} onClick={() => begin(shuffled(list)[0].id)}>
                <Dices className="h-4 w-4" aria-hidden /> Surprise me
              </button>
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="or find one" aria-label="Find a problem" className="min-w-0 flex-1 rounded-lg border border-hairline bg-surface px-3 py-2 font-sans text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none" />
            </div>
            <ul className="divide-y divide-hairline rounded-xl border border-hairline bg-surface">
              {shown.map((p) => {
                const done = snapshot.practice.find((s) => s.kind === mock.slug && s.title === p.title);
                return (
                  <li key={p.id}>
                    <button type="button" onClick={() => begin(p.id)} className="flex w-full items-center justify-between gap-4 px-5 py-3 text-left transition-colors hover:bg-subtle/50">
                      <span className="min-w-0">
                        <span className="block font-sans text-sm font-medium text-ink">{p.title}</span>
                        <span className="block font-sans text-xs capitalize text-ink-muted">{p.group}</span>
                      </span>
                      {done && <span className="shrink-0 font-mono text-xs tabular-nums text-ink-muted">last {done.score}%</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    );
  }

  if (run.stage === 'score') {
    const given = mock.rubric.filter((r) => scores[r.id]);
    const score = given.length ? Math.round((given.reduce((n, r) => n + scores[r.id], 0) / (given.length * 4)) * 100) : 0;
    const bar = problem?.levels[level] ?? [];
    return (
      <div className="space-y-8">
        <div>
          <h2 className="font-serif text-2xl font-medium text-ink">{title}</h2>
          <p className="mt-1 font-sans text-sm text-ink-muted">{clock(total)} of {planned}:00 planned</p>
        </div>

        <section className="space-y-3">
          <h3 className="font-sans text-base font-semibold text-ink">Score yourself honestly</h3>
          {mock.rubric.map((r) => (
            <fieldset key={r.id} className="rounded-xl border border-hairline bg-surface p-4">
              <legend className="sr-only">{r.title}</legend>
              <p className="mb-2 font-sans text-sm font-medium text-ink" aria-hidden>{r.title}</p>
              <div className="grid gap-2 sm:grid-cols-4">
                {r.levels.map((text, i) => {
                  const on = scores[r.id] === i + 1;
                  return (
                    <button key={text} type="button" disabled={saved} aria-pressed={on} onClick={() => setScores({ ...scores, [r.id]: i + 1 })} className={`rounded-lg border p-2.5 text-left font-sans text-xs leading-snug transition-colors ${on ? 'border-accent bg-accent-soft text-ink' : 'border-hairline text-ink-secondary hover:border-strong'}`}>
                      <span className="block font-mono font-semibold">{i + 1}</span>
                      {text}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </section>

        {(bar.length > 0 || question) && (
          <section className="rounded-xl border border-hairline bg-surface p-5">
            {question ? (
              <>
                <h3 className="font-sans text-base font-semibold text-ink">What they were listening for</h3>
                <p className="mt-2 font-sans text-sm leading-relaxed text-ink-secondary">{question.listeningFor}</p>
                <p className="mt-2 font-sans text-sm leading-relaxed text-ink-secondary"><span className="font-medium text-ink">Common trap: </span>{question.trap}</p>
              </>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-sans text-base font-semibold text-ink">Did your answer cover this?</h3>
                  <div className="flex gap-1.5" role="group" aria-label="Level">
                    {LEVELS.map(([id, label]) => (
                      <button key={id} type="button" aria-pressed={level === id} className={chip(level === id)} onClick={() => setLevel(id)}>{label}</button>
                    ))}
                  </div>
                </div>
                <ul className="mt-3 space-y-2">
                  {bar.map((b) => (
                    <li key={b}><label className="flex items-start gap-2.5 font-sans text-sm leading-relaxed text-ink-secondary"><input type="checkbox" className="mt-1 accent-accent" />{b}</label></li>
                  ))}
                </ul>
              </>
            )}
          </section>
        )}

        <Notes mock={mock} run={run} spentIn={spentIn} />

        <div className="flex flex-wrap items-center gap-3 border-t border-hairline pt-5">
          {saved ? (
            <span className="font-sans text-sm text-ink" role="status">Saved with {score}%.</span>
          ) : (
            <button
              type="button"
              className={primaryButton}
              disabled={given.length < mock.rubric.length}
              onClick={async () => {
                const ok = await savePractice({
                  kind: mock.slug,
                  moduleId: problem?.id ?? null,
                  title,
                  durationSec: Math.round(total),
                  score,
                  detailJson: JSON.stringify({ scores, notes: run.notes, curveballs: run.curveballs, spent: run.spent.map(Math.round) }),
                });
                if (ok) {
                  setSaved(true);
                  writeLocal(draftKey, null);
                }
              }}
            >
              Save result
            </button>
          )}
          {problem && <Link href={`/learn/${problem.id}`} className={quietButton}>Compare with the lesson</Link>}
          <button type="button" className={quietButton} onClick={leave}>{saved ? 'New mock' : 'Discard'}</button>
        </div>
      </div>
    );
  }

  const phase = mock.phases[run.phase];
  const left = phase.minutes * 60 - spentIn(run.phase);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h2 className="max-w-2xl font-serif text-2xl font-medium leading-snug text-ink">{title}</h2>
        <div className="flex items-center gap-3">
          <span className="font-mono text-sm tabular-nums text-ink-muted">{clock(total)} / {planned}:00</span>
          <button type="button" onClick={toggle} className={quietButton}>
            {run.since ? <Pause className="h-4 w-4" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}
            {run.since ? 'Pause' : 'Resume'}
          </button>
        </div>
      </div>

      <ol className="flex gap-1.5">
        {mock.phases.map((p, i) => {
          const share = Math.min(1, spentIn(i) / (p.minutes * 60));
          const over = spentIn(i) > p.minutes * 60;
          return (
            <li key={p.title} style={{ flexGrow: Math.sqrt(p.minutes) }} className="min-w-0 basis-0">
              <button type="button" onClick={() => goTo(i)} aria-current={i === run.phase ? 'step' : undefined} className="block w-full text-left">
                <span className="block h-1.5 overflow-hidden rounded-full bg-subtle"><span className={`block h-full ${over ? 'bg-warn' : 'bg-accent'}`} style={{ width: `${share * 100}%` }} /></span>
                <span className={`mt-1.5 block truncate font-sans text-xs ${i === run.phase ? 'font-semibold text-ink' : 'text-ink-muted'}`}>{p.title}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="rounded-xl border border-hairline bg-surface p-5">
        <div className="flex items-start justify-between gap-4">
          <p className="font-sans text-base leading-relaxed text-ink">{phase.goal}</p>
          <span className={`shrink-0 font-mono text-xl font-semibold tabular-nums ${left < 0 ? 'text-warn' : 'text-ink'}`} aria-label={left < 0 ? 'Over time' : 'Time left in this phase'}>
            {left < 0 ? `+${clock(-left)}` : clock(left)}
          </span>
        </div>
        {nudge >= 0 && (
          <ul className="mt-3 space-y-1.5 border-l-2 border-accent pl-3 font-sans text-sm text-ink-secondary">
            {phase.nudges.slice(0, nudge + 1).map((n) => <li key={n}>{n}</li>)}
          </ul>
        )}
        <textarea
          key={run.phase}
          value={run.notes[run.phase]}
          onChange={(e) => setRun({ ...run, notes: run.notes.map((n, i) => (i === run.phase ? e.target.value : n)) })}
          rows={9}
          aria-label={`Notes for ${phase.title}`}
          placeholder={question ? 'Say it out loud first. Then write down what you actually said.' : 'Talk out loud. Write what you would put on the whiteboard.'}
          className="mt-4 w-full resize-y rounded-lg border border-hairline bg-canvas p-3 font-mono text-sm leading-relaxed text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={quietButton} disabled={nudge + 1 >= phase.nudges.length} onClick={() => setNudge(nudge + 1)}>
            <Lightbulb className="h-4 w-4" aria-hidden /> I am stuck
          </button>
          <button type="button" className={quietButton} disabled={pool.length === 0} onClick={() => setRun({ ...run, curveballs: [shuffled(pool)[0], ...run.curveballs] })}>
            <Zap className="h-4 w-4" aria-hidden /> {question ? 'Ask me a follow-up' : 'Throw me a curveball'}
          </button>
          <span className="flex-1" />
          {run.phase + 1 < mock.phases.length ? (
            <button type="button" className={primaryButton} onClick={() => goTo(run.phase + 1)}>Next: {mock.phases[run.phase + 1].title}</button>
          ) : (
            <button type="button" className={primaryButton} onClick={() => setRun({ ...run, spent: bank(run), since: null, stage: 'score' })}>Finish and score</button>
          )}
        </div>
      </div>

      {run.curveballs.length > 0 && (
        <ul className="space-y-2" aria-live="polite">
          {run.curveballs.map((c, i) => (
            <li key={c} className={`rounded-lg border px-4 py-3 font-sans text-sm ${i === 0 ? 'border-warn text-ink' : 'border-hairline text-ink-muted'}`}>{c}</li>
          ))}
        </ul>
      )}
      {question && snapshot.stories.length > 0 && (
        <details className="rounded-xl border border-hairline bg-surface p-4 font-sans text-sm">
          <summary className="cursor-pointer font-medium text-ink">Your stories ({snapshot.stories.length})</summary>
          <ul className="mt-3 space-y-1 text-ink-secondary">{snapshot.stories.map((s) => <li key={s.id}>{s.title}</li>)}</ul>
        </details>
      )}
      <button type="button" onClick={leave} className="font-sans text-xs text-ink-muted hover:text-ink">Stop and discard</button>
    </div>
  );
}

function Notes({ mock, run, spentIn }: { mock: MockKind; run: Running; spentIn: (i: number) => number }) {
  if (run.notes.every((n) => !n.trim())) return null;
  return (
    <section className="space-y-3">
      <h3 className="font-sans text-base font-semibold text-ink">Your notes</h3>
      {mock.phases.map((p, i) =>
        run.notes[i].trim() ? (
          <div key={p.title} className="rounded-xl border border-hairline bg-surface p-4">
            <p className="font-sans text-xs text-ink-muted">{p.title} · {clock(spentIn(i))}</p>
            <pre className="mt-1.5 whitespace-pre-wrap font-mono text-sm leading-relaxed text-ink-secondary">{run.notes[i]}</pre>
          </div>
        ) : null
      )}
    </section>
  );
}
