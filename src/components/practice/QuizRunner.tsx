'use client';

import { Inline } from '@/visuals/Inline';
import Link from 'next/link';
import { Check, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useStudyActions, useStudyData } from '../AppProvider';
import { chip, primaryButton, quietButton, readLocal, shuffled, writeLocal } from './shared';

export interface QuizQuestion {
  /** moduleId#sectionId */
  id: string;
  moduleId: string;
  moduleTitle: string;
  track: string;
  trackTitle: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const MISSED = 'studio:quiz:missed';
type Pool = 'mixed' | 'review' | 'missed';

interface Asked {
  q: QuizQuestion;
  /** Original option indexes in the order shown. */
  order: number[];
  picked: number | null;
}

export function QuizRunner({ questions }: { questions: QuizQuestion[] }) {
  const { snapshot } = useStudyData();
  const { savePractice } = useStudyActions();
  const [track, setTrack] = useState('all');
  const [pool, setPool] = useState<Pool>('mixed');
  const [length, setLength] = useState(10);
  const [missed, setMissed] = useState<string[]>([]);
  const [round, setRound] = useState<Asked[] | null>(null);
  const [at, setAt] = useState(0);
  const [startedAt, setStartedAt] = useState(0);

  useEffect(() => setMissed(readLocal<string[]>(MISSED, [])), []);

  const tracks = useMemo(() => [...new Map(questions.map((q) => [q.track, q.trackTitle]))], [questions]);
  const available = useMemo(() => {
    const now = new Date().toISOString();
    return questions.filter((q) => {
      if (track !== 'all' && q.track !== track) return false;
      if (pool === 'missed') return missed.includes(q.id);
      if (pool === 'review') {
        const p = snapshot.progress[q.moduleId];
        return p && (p.mastery === 'shaky' || (p.nextReviewAt !== null && p.nextReviewAt <= now));
      }
      return true;
    });
  }, [questions, track, pool, missed, snapshot.progress]);

  const start = () => {
    setRound(shuffled(available).slice(0, length).map((q) => ({ q, order: shuffled(q.options.map((_, i) => i)), picked: null })));
    setAt(0);
    setStartedAt(Date.now());
  };

  const current = round?.[at];
  const right = round?.filter((r) => r.picked === r.q.correctIndex).length ?? 0;
  const finished = round !== null && at >= round.length;

  const pick = (option: number) => {
    if (!round || !current || current.picked !== null) return;
    setRound(round.map((r, i) => (i === at ? { ...r, picked: option } : r)));
    const good = option === current.q.correctIndex;
    const next = good ? missed.filter((m) => m !== current.q.id) : [...new Set([...missed, current.q.id])];
    setMissed(next);
    writeLocal(MISSED, next);
  };

  const advance = () => {
    if (!round) return;
    if (at + 1 === round.length) {
      const label = track === 'all' ? 'Mixed quiz' : `${tracks.find(([id]) => id === track)?.[1]} quiz`;
      void savePractice({
        kind: 'quiz',
        moduleId: null,
        title: label,
        durationSec: Math.round((Date.now() - startedAt) / 1000),
        score: Math.round((right / round.length) * 100),
        detailJson: JSON.stringify({ missed: round.filter((r) => r.picked !== r.q.correctIndex).map((r) => r.q.id) }),
      });
    }
    setAt(at + 1);
  };

  useEffect(() => {
    if (!current) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const n = 'abcdef'.indexOf(e.key.toLowerCase());
      const i = n >= 0 ? n : Number(e.key) - 1;
      if (current.picked === null && i >= 0 && i < current.order.length) pick(current.order[i]);
      else if (current.picked !== null && e.key === 'Enter' && !(e.target instanceof HTMLElement && e.target.closest('a,button'))) advance();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!round) {
    return (
      <div className="space-y-6 rounded-xl border border-hairline bg-surface p-6">
        <Choice label="Topic">
          {[['all', 'Everything'] as [string, string], ...tracks].map(([id, title]) => (
            <button key={id} type="button" aria-pressed={track === id} className={chip(track === id)} onClick={() => setTrack(id)}>{title}</button>
          ))}
        </Choice>
        <Choice label="Questions">
          {([['mixed', 'Any'], ['review', 'Due or shaky lessons'], ['missed', `Missed before (${missed.length})`]] as const).map(([id, title]) => (
            <button key={id} type="button" aria-pressed={pool === id} className={chip(pool === id)} onClick={() => setPool(id)}>{title}</button>
          ))}
        </Choice>
        <Choice label="Length">
          {[5, 10, 20].map((n) => (
            <button key={n} type="button" aria-pressed={length === n} className={chip(length === n)} onClick={() => setLength(n)}>{n}</button>
          ))}
        </Choice>
        <div className="flex flex-wrap items-center gap-4 border-t border-hairline pt-5">
          <button type="button" className={primaryButton} disabled={available.length === 0} onClick={start}>Start</button>
          <span className="font-sans text-sm text-ink-muted">
            {available.length > 0
              ? `${available.length} questions to draw from`
              : pool === 'review'
                ? 'Nothing is due. Rate a lesson as "Needs review" to see it here.'
                : pool === 'missed'
                  ? 'No missed questions. Nice.'
                  : 'No questions here yet.'}
          </span>
        </div>
      </div>
    );
  }

  if (finished) {
    const wrong = round.filter((r) => r.picked !== r.q.correctIndex);
    return (
      <div className="space-y-6">
        <div className="rounded-xl border border-hairline bg-surface p-6">
          <p className="font-serif text-4xl font-medium text-ink">{right} of {round.length}</p>
          <p className="mt-1 font-sans text-sm text-ink-secondary">
            {wrong.length === 0 ? 'All correct.' : `${wrong.length} to look at again. They are saved under "Missed before".`}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" className={primaryButton} onClick={start} disabled={available.length === 0}>Another round</button>
            <button type="button" className={quietButton} onClick={() => setRound(null)}>Change settings</button>
          </div>
        </div>
        {wrong.length > 0 && (
          <ul className="divide-y divide-hairline rounded-xl border border-hairline bg-surface">
            {wrong.map(({ q }) => (
              <li key={q.id} className="space-y-1.5 px-6 py-4 font-sans text-sm">
                <p className="font-medium text-ink"><Inline>{q.prompt}</Inline></p>
                <p className="text-ink-secondary"><Check className="mr-1 inline h-4 w-4 text-ok" aria-label="Correct answer" /><Inline>{q.options[q.correctIndex]}</Inline></p>
                <Link href={`/learn/${q.moduleId}`} className="inline-block text-accent hover:underline">{q.moduleTitle}</Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  const { q, order, picked } = current!;
  return (
    <div className="rounded-xl border border-hairline bg-surface p-6">
      <div className="flex items-center justify-between font-sans text-xs text-ink-muted">
        <span>{q.moduleTitle}</span>
        <span className="tabular-nums">{at + 1} / {round.length} · {right} right</span>
      </div>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-subtle" aria-hidden>
        <div className="h-full bg-accent transition-all" style={{ width: `${((at + (picked === null ? 0 : 1)) / round.length) * 100}%` }} />
      </div>
      <h2 className="mt-5 font-sans text-lg font-semibold leading-snug text-ink"><Inline>{q.prompt}</Inline></h2>
      <ul className="mt-4 space-y-2">
        {order.map((o, i) => {
          const isRight = o === q.correctIndex;
          const shown = picked !== null && (isRight || o === picked);
          return (
            <li key={o}>
              <button
                type="button"
                disabled={picked !== null}
                onClick={() => pick(o)}
                className={`flex w-full items-start gap-3 rounded-lg border px-4 py-3 text-left font-sans text-sm transition-colors ${
                  shown ? (isRight ? 'border-ok text-ink' : 'border-bad text-ink') : 'border-hairline text-ink-secondary enabled:hover:border-strong enabled:hover:text-ink'
                }`}
              >
                <span className="font-mono text-xs leading-5 text-ink-muted">{'ABCDEF'[i]}</span>
                <span className="flex-1"><Inline>{q.options[o]}</Inline></span>
                {shown && (isRight ? <Check className="h-4 w-4 shrink-0 text-ok" aria-label="Correct" /> : <X className="h-4 w-4 shrink-0 text-bad" aria-label="Your answer, wrong" />)}
              </button>
            </li>
          );
        })}
      </ul>
      {picked !== null && (
        <div className="mt-5 border-t border-hairline pt-4" aria-live="polite">
          <p className="font-sans text-sm leading-relaxed text-ink-secondary"><Inline>{q.explanation}</Inline></p>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <button type="button" className={primaryButton} onClick={advance} autoFocus>{at + 1 === round.length ? 'See result' : 'Next'}</button>
            <Link href={`/learn/${q.moduleId}`} className="font-sans text-sm text-accent hover:underline">Open the lesson</Link>
          </div>
        </div>
      )}
    </div>
  );
}

function Choice({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-2 font-sans text-sm font-medium text-ink">{label}</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label={label}>{children}</div>
    </div>
  );
}
