'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { BookMarked, Pin, StickyNote, Trash2 } from 'lucide-react';
import { useStudyActions, useStudyData } from '@/components/AppProvider';
import { getModuleById } from '@/content/curriculum';
import { QUICK_REFERENCES } from '@/content/quick-references';

export default function QuickReferencesPage() {
  const { snapshot } = useStudyData();
  const { saveNote, deleteNote } = useStudyActions();
  const [pinnedOnly, setPinnedOnly] = useState(false);

  const pinnedCount = useMemo(
    () => snapshot.notes.filter((n) => n.pinnedToQuickRef).length,
    [snapshot.notes]
  );

  const groupedNotes = useMemo(() => {
    const filtered = pinnedOnly
      ? snapshot.notes.filter((n) => n.pinnedToQuickRef)
      : snapshot.notes;

    const map = new Map<string, typeof filtered>();
    for (const note of filtered) {
      const list = map.get(note.moduleId) ?? [];
      list.push(note);
      map.set(note.moduleId, list);
    }
    return Array.from(map.entries());
  }, [pinnedOnly, snapshot.notes]);

  return (
    <div className="mx-auto max-w-[1040px] px-4 py-10 sm:px-6 space-y-10">
      <header className="max-w-2xl border-b border-hairline pb-6">
        <div className="mb-2 flex items-center gap-2 text-xs font-medium text-accent">
          <BookMarked className="h-3.5 w-3.5" aria-hidden />
          <span>Reference Sheets &amp; Margin Notes</span>
        </div>
        <h1 className="font-serif text-3xl font-medium tracking-tight text-ink">
          Quick references &amp; pinned notes
        </h1>
        <p className="mt-2 font-sans text-[1.03125rem] leading-[1.7] text-ink-secondary">
          Latency envelopes, capacity formulas, delivery cadence, pattern triggers, and your persisted lesson notes.
        </p>
      </header>

      {/* Reference Sheets */}
      <section aria-label="Reference sheets" className="space-y-8">
        {QUICK_REFERENCES.map((card) => (
          <article
            key={card.id}
            id={card.id}
            className="scroll-mt-20 rounded-xl border border-hairline bg-surface p-6 space-y-4"
          >
            <div>
              <div className="text-xs font-medium text-accent">{card.category}</div>
              <h2 className="mt-1 font-serif text-2xl font-medium text-ink">
                {card.title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                {card.summary}
              </p>
            </div>

            <div className="overflow-x-auto border-t border-hairline pt-2">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-hairline text-xs font-semibold text-ink-muted">
                    <th scope="col" className="py-2.5 pr-4">
                      Item
                    </th>
                    <th scope="col" className="py-2.5 pr-4">
                      Anchor / Formula
                    </th>
                    <th scope="col" className="py-2.5">
                      Engineering Note
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {card.rows.map((row) => (
                    <tr key={row.label} className="align-top">
                      <td className="py-2.5 pr-4 font-medium text-ink whitespace-nowrap">
                        {row.label}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-xs text-accent whitespace-nowrap">
                        {row.value}
                      </td>
                      <td className="py-2.5 text-xs leading-relaxed text-ink-secondary">
                        {row.detail}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {card.callout && (
              <div className="rounded-lg border-l-[3px] border-l-lens bg-lens-soft px-4 py-3 text-xs leading-relaxed text-ink-secondary">
                {card.callout}
              </div>
            )}
          </article>
        ))}
      </section>

      {/* User's Margin Notes Rollup */}
      <section aria-label="Personal margin notes" className="space-y-4 border-t border-hairline pt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <StickyNote className="h-4 w-4 text-accent" aria-hidden />
            <h2 className="font-serif text-2xl font-medium text-ink">
              Your margin notes ({snapshot.notes.length})
            </h2>
          </div>

          <div className="inline-flex rounded-lg bg-subtle p-1">
            <button
              type="button"
              onClick={() => setPinnedOnly(false)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                !pinnedOnly
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              All Notes ({snapshot.notes.length})
            </button>
            <button
              type="button"
              onClick={() => setPinnedOnly(true)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                pinnedOnly
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Pinned Only ({pinnedCount})
            </button>
          </div>
        </div>

        {groupedNotes.length === 0 ? (
          <div className="rounded-xl border border-hairline bg-surface p-6 text-sm leading-relaxed text-ink-secondary">
            No {pinnedOnly ? 'pinned ' : ''}margin notes yet. Open any authored lesson, click{' '}
            <span className="font-medium text-ink">Notes</span>, and save a reminder—changes sync to SQLite and{' '}
            <code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-xs text-ink">
              data/backups/notes-rollup.md
            </code>
            .
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {groupedNotes.map(([moduleId, notes]) => {
              const mod = getModuleById(moduleId);
              return (
                <article
                  key={moduleId}
                  className="rounded-xl border border-hairline bg-surface p-5 space-y-3"
                >
                  <div className="flex items-baseline justify-between gap-2 border-b border-hairline pb-2.5">
                    <Link
                      href={`/learn/${moduleId}`}
                      className="font-serif text-lg font-medium text-ink hover:text-accent"
                    >
                      {mod?.title ?? moduleId}
                    </Link>
                    <span className="font-mono text-xs text-ink-muted">
                      {notes.length}
                    </span>
                  </div>

                  <ul className="divide-y divide-hairline">
                    {notes.map((note) => (
                      <li key={note.id} className="py-3 first:pt-1 last:pb-0">
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                          <span className="font-mono text-xs text-ink-muted">
                            #{note.sectionId}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                void saveNote(
                                  note.moduleId,
                                  note.sectionId,
                                  note.markdown,
                                  !note.pinnedToQuickRef,
                                  note.id
                                )
                              }
                              className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium ${
                                note.pinnedToQuickRef
                                  ? 'bg-lens-soft text-lens'
                                  : 'text-ink-muted hover:bg-subtle hover:text-ink'
                              }`}
                            >
                              <Pin className="h-3 w-3" aria-hidden />
                              {note.pinnedToQuickRef ? 'Pinned' : 'Pin'}
                            </button>
                            <button
                              type="button"
                              onClick={() => void deleteNote(note.id)}
                              aria-label="Delete note"
                              className="rounded p-1 text-ink-muted hover:bg-bad/10 hover:text-bad"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden />
                            </button>
                          </div>
                        </div>
                        <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-ink-secondary">
                          {note.markdown}
                        </pre>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
