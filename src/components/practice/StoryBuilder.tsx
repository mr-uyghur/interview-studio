'use client';

import { Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { allGuides } from '@/content/curriculum';
import type { BehavioralStoryRecord } from '@/study-state/repository';
import { useStudyActions, useStudyData } from '../AppProvider';
import { chip, primaryButton, quietButton } from './shared';

export const SIGNALS = ['ownership', 'scope', 'ambiguity', 'conflict', 'leadership', 'growth', 'communication', 'drive', 'judgement'] as const;

const FIELDS = [
  { id: 'context', label: 'Context', hint: 'Who, what was at stake, and why it was hard. Two sentences.', rows: 3, target: [20, 60] },
  { id: 'action', label: 'Actions', hint: 'What you decided and did, in order. This is most of the answer.', rows: 7, target: [80, 200] },
  { id: 'result', label: 'Result', hint: 'What changed. Give a number, or say how you know.', rows: 3, target: [15, 60] },
  { id: 'learning', label: 'Learning', hint: 'What you do differently since.', rows: 2, target: [10, 40] },
] as const;

type Draft = Pick<BehavioralStoryRecord, 'title' | 'context' | 'action' | 'result' | 'learning'> & { id?: string; signals: string[]; companies: string[] };

const EMPTY: Draft = { title: '', context: '', action: '', result: '', learning: '', signals: [], companies: [] };
const list = (json: string): string[] => {
  try {
    const v: unknown = JSON.parse(json);
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

/** Quick checks an interviewer would raise. Advice only; nothing blocks saving. */
function review(d: Draft): string[] {
  const out: string[] = [];
  const we = (d.action.match(/\b(we|our)\b/gi) ?? []).length;
  const i = (d.action.match(/\b(I|my)\b/g) ?? []).length;
  if (words(d.action) > 20 && we > i) out.push(`The actions say "we" ${we} times and "I" ${i} times. Make your own part clear.`);
  if (words(d.result) > 0 && !/\d/.test(d.result)) out.push('The result has no number. Add one, or say how you know it worked.');
  if (words(d.context) > 0 && words(d.context) > words(d.action)) out.push('The context is longer than the actions. Cut the background.');
  const total = words(`${d.context} ${d.action} ${d.result} ${d.learning}`);
  if (total > 420) out.push(`Around ${Math.round(total / 140)} minutes out loud. Aim for two to three.`);
  return out;
}

export function StoryBuilder() {
  const { snapshot } = useStudyData();
  const { saveStory, deleteStory } = useStudyActions();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const companies = useMemo(() => [...new Set(allGuides.map((g) => g.company))], []);

  const coverage = SIGNALS.map((s) => ({ s, n: snapshot.stories.filter((x) => list(x.signalsJson).includes(s)).length }));
  const gaps = coverage.filter((c) => c.n === 0).map((c) => c.s);

  const edit = (s: BehavioralStoryRecord) => {
    setConfirming(false);
    setDraft({ ...s, signals: list(s.signalsJson), companies: list(s.companyFitJson) });
  };
  const toggle = (key: 'signals' | 'companies', v: string) =>
    draft && setDraft({ ...draft, [key]: draft[key].includes(v) ? draft[key].filter((x) => x !== v) : [...draft[key], v] });

  if (draft) {
    const notes = review(draft);
    return (
      <form
        className="not-prose space-y-5 rounded-xl border border-hairline bg-surface p-5 font-sans"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const { id, title, context, action, result, learning } = draft;
          const saved = await saveStory({ id, title, context, action, result, learning, signalsJson: JSON.stringify(draft.signals), companyFitJson: JSON.stringify(draft.companies) });
          setBusy(false);
          if (saved) setDraft(null);
        }}
      >
        <label className="block text-sm font-medium text-ink">
          Title
          <input required maxLength={200} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="The migration nobody wanted" className="mt-1.5 w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm font-normal text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none" />
        </label>
        {FIELDS.map((f) => {
          const n = words(draft[f.id]);
          return (
            <label key={f.id} className="block text-sm font-medium text-ink">
              <span className="flex items-baseline justify-between gap-3">
                {f.label}
                <span className={`font-mono text-xs font-normal tabular-nums ${n > f.target[1] ? 'text-warn' : 'text-ink-muted'}`}>{n} words, aim for {f.target[0]}–{f.target[1]}</span>
              </span>
              <span className="block text-xs font-normal text-ink-muted">{f.hint}</span>
              <textarea rows={f.rows} maxLength={8000} value={draft[f.id]} onChange={(e) => setDraft({ ...draft, [f.id]: e.target.value })} className="mt-1.5 w-full resize-y rounded-lg border border-hairline bg-canvas p-3 text-sm font-normal leading-relaxed text-ink focus:border-accent focus:outline-none" />
            </label>
          );
        })}
        <Pick label="Shows" options={[...SIGNALS]} value={draft.signals} onToggle={(v) => toggle('signals', v)} />
        <Pick label="Good for" options={companies} value={draft.companies} onToggle={(v) => toggle('companies', v)} />
        {notes.length > 0 && (
          <ul className="space-y-1 border-l-2 border-warn pl-3 text-sm text-ink-secondary">{notes.map((n) => <li key={n}>{n}</li>)}</ul>
        )}
        <div className="flex flex-wrap items-center gap-3 border-t border-hairline pt-4">
          <button type="submit" disabled={busy || !draft.title.trim()} className={primaryButton}>{busy ? 'Saving…' : 'Save story'}</button>
          <button type="button" className={quietButton} onClick={() => setDraft(null)}>Cancel</button>
          {draft.id && (
            <button
              type="button"
              className="ml-auto inline-flex items-center gap-1.5 text-sm text-bad hover:underline"
              onClick={async () => {
                if (!confirming) return setConfirming(true);
                await deleteStory(draft.id!);
                setDraft(null);
              }}
            >
              <Trash2 className="h-4 w-4" aria-hidden /> {confirming ? 'Delete for good?' : 'Delete'}
            </button>
          )}
        </div>
      </form>
    );
  }

  return (
    <div className="not-prose space-y-5 font-sans">
      <div className="rounded-xl border border-hairline bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-secondary">
            {snapshot.stories.length === 0
              ? 'No stories yet. Five or six good ones answer most questions.'
              : gaps.length === 0
                ? `${snapshot.stories.length} stories, every signal covered.`
                : `${snapshot.stories.length} ${snapshot.stories.length === 1 ? 'story' : 'stories'}. Nothing yet for ${gaps.slice(0, 3).join(', ')}${gaps.length > 3 ? ` and ${gaps.length - 3} more` : ''}.`}
          </p>
          <button type="button" className={primaryButton} onClick={() => { setConfirming(false); setDraft(EMPTY); }}><Plus className="h-4 w-4" aria-hidden /> New story</button>
        </div>
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Stories per signal">
          {coverage.map(({ s, n }) => (
            <li key={s} className={`rounded-lg px-2.5 py-1 text-xs capitalize ${n ? 'bg-accent-soft text-ink' : 'border border-dashed border-strong text-ink-muted'}`}>{s} <span className="font-mono tabular-nums">{n}</span></li>
          ))}
        </ul>
      </div>
      {snapshot.stories.length > 0 && (
        <ul className="divide-y divide-hairline rounded-xl border border-hairline bg-surface">
          {snapshot.stories.map((s) => (
            <li key={s.id}>
              <button type="button" onClick={() => edit(s)} className="block w-full px-5 py-3.5 text-left transition-colors hover:bg-subtle/50">
                <span className="block text-sm font-medium text-ink">{s.title}</span>
                <span className="block truncate text-xs capitalize text-ink-muted">{list(s.signalsJson).join(', ') || 'no signals chosen'}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Pick({ label, options, value, onToggle }: { label: string; options: string[]; value: string[]; onToggle: (v: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium text-ink">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button key={o} type="button" aria-pressed={value.includes(o)} onClick={() => onToggle(o)} className={`${chip(value.includes(o))} !px-2.5 !py-1 !text-xs capitalize`}>{o}</button>
        ))}
      </div>
    </fieldset>
  );
}
