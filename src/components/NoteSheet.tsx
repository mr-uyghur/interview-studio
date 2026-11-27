'use client';

import { useEffect, useMemo, useState } from 'react';
import { Pin, Trash2, X } from 'lucide-react';
import type { LiveLessonStudyCallbacks } from '@/content/lessonContract';

export interface NoteSheetSection {
  id: string;
  title: string;
}

export interface NoteSheetProps {
  open: boolean;
  onClose: () => void;
  moduleTitle: string;
  sections: NoteSheetSection[];
  activeSectionId: string;
  onSelectSection: (sectionId: string) => void;
  notesBySection: LiveLessonStudyCallbacks['notesBySection'];
  onSaveNote: LiveLessonStudyCallbacks['onSaveNote'];
  onDeleteNote: LiveLessonStudyCallbacks['onDeleteNote'];
}

export function NoteSheet({
  open,
  onClose,
  moduleTitle,
  sections,
  activeSectionId,
  onSelectSection,
  notesBySection,
  onSaveNote,
  onDeleteNote,
}: NoteSheetProps) {
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [draft, setDraft] = useState('');
  const [pinned, setPinned] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showAllSections, setShowAllSections] = useState(false);

  const sectionOptions = useMemo(() => {
    const hasGeneral = sections.some((s) => s.id === 'general');
    return hasGeneral
      ? sections
      : [...sections, { id: 'general', title: 'Module Synthesis' }];
  }, [sections]);

  useEffect(() => {
    if (!open) {
      setEditingId(undefined);
      setDraft('');
      setPinned(false);
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const totalNotesCount = useMemo(
    () => Object.values(notesBySection).reduce((sum, list) => sum + list.length, 0),
    [notesBySection]
  );

  const visibleNotes = useMemo(() => {
    if (!showAllSections) {
      return (notesBySection[activeSectionId] ?? []).map((note) => ({
        ...note,
        sectionId: activeSectionId,
      }));
    }
    const items: Array<{
      id: string;
      markdown: string;
      pinnedToQuickRef: boolean;
      updatedAt: string;
      sectionId: string;
    }> = [];
    for (const sec of sectionOptions) {
      for (const note of notesBySection[sec.id] ?? []) {
        items.push({ ...note, sectionId: sec.id });
      }
    }
    for (const [secId, list] of Object.entries(notesBySection)) {
      if (!sectionOptions.some((s) => s.id === secId)) {
        for (const note of list) {
          items.push({ ...note, sectionId: secId });
        }
      }
    }
    return items;
  }, [activeSectionId, notesBySection, sectionOptions, showAllSections]);

  if (!open) return null;

  const sectionTitleMap = new Map(sectionOptions.map((s) => [s.id, s.title]));

  const handleSave = async () => {
    const trimmed = draft.trim();
    if (!trimmed || saving) return;
    setSaving(true);
    try {
      await onSaveNote(activeSectionId, trimmed, pinned, editingId);
      setDraft('');
      setEditingId(undefined);
      setPinned(false);
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (note: {
    id: string;
    sectionId: string;
    markdown: string;
    pinnedToQuickRef: boolean;
  }) => {
    onSelectSection(note.sectionId);
    setEditingId(note.id);
    setDraft(note.markdown);
    setPinned(note.pinnedToQuickRef);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="note-sheet-title"
      className="fixed inset-0 z-50 flex justify-end bg-ink/25 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col border-l border-hairline bg-surface shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-3 border-b border-hairline px-5 py-4">
          <div className="min-w-0">
            <h2
              id="note-sheet-title"
              className="font-serif text-xl font-medium tracking-tight text-ink"
            >
              Margin Notes
            </h2>
            <p className="mt-0.5 truncate text-xs text-ink-muted">
              {moduleTitle} · {totalNotesCount} saved
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close margin notes"
            className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-subtle hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </header>

        <div className="border-b border-hairline bg-subtle/60 px-5 py-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="note-section-select" className="text-xs font-medium text-ink-secondary">
              Section
            </label>
            <button
              type="button"
              onClick={() => setShowAllSections((prev) => !prev)}
              className="text-xs font-medium text-accent hover:underline"
            >
              {showAllSections
                ? 'Active section only'
                : `View all sections (${totalNotesCount})`}
            </button>
          </div>

          <select
            id="note-section-select"
            value={activeSectionId}
            onChange={(e) => {
              onSelectSection(e.target.value);
              setEditingId(undefined);
            }}
            className="w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-xs font-medium text-ink focus:border-accent focus:outline-none"
          >
            {sectionOptions.map((sec) => {
              const count = (notesBySection[sec.id] ?? []).length;
              return (
                <option key={sec.id} value={sec.id}>
                  {sec.title}
                  {count > 0 ? ` (${count})` : ''}
                </option>
              );
            })}
          </select>
        </div>

        {/* Note Composer */}
        <div className="border-b border-hairline px-5 py-4 space-y-3">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={4}
            placeholder="Write a concise markdown note, tradeoff, or edge-case reminder..."
            className="w-full rounded-lg border border-hairline bg-canvas px-3 py-2.5 text-sm leading-relaxed text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-ink-secondary">
              <input
                type="checkbox"
                checked={pinned}
                onChange={(e) => setPinned(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-strong accent-lens"
              />
              <Pin className="h-3.5 w-3.5 text-lens" aria-hidden />
              <span>Pin to Quick Refs</span>
            </label>

            <div className="flex items-center gap-2">
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(undefined);
                    setDraft('');
                    setPinned(false);
                  }}
                  className="rounded-lg px-3 py-1.5 text-xs font-medium text-ink-muted hover:bg-subtle hover:text-ink"
                >
                  Cancel
                </button>
              )}
              <button
                type="button"
                disabled={saving || draft.trim().length === 0}
                onClick={() => void handleSave()}
                className="rounded-lg bg-accent px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-45"
              >
                {saving ? 'Saving...' : editingId ? 'Update Note' : 'Save Note'}
              </button>
            </div>
          </div>
        </div>

        {/* Saved Notes List */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {visibleNotes.length === 0 ? (
            <p className="py-6 text-center text-xs leading-relaxed text-ink-muted">
              No notes saved for{' '}
              <span className="font-medium text-ink-secondary">
                {showAllSections
                  ? 'this lesson'
                  : sectionTitleMap.get(activeSectionId) ?? activeSectionId}
              </span>{' '}
              yet.
            </p>
          ) : (
            <ul className="divide-y divide-hairline">
              {visibleNotes.map((note) => (
                <li key={note.id} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2 text-xs text-ink-muted">
                      {showAllSections && (
                        <span className="truncate font-medium text-ink-secondary">
                          {sectionTitleMap.get(note.sectionId) ?? note.sectionId}
                        </span>
                      )}
                      {note.pinnedToQuickRef && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-lens-soft px-2 py-0.5 text-xs font-medium text-lens">
                          <Pin className="h-3 w-3" aria-hidden />
                          Pinned
                        </span>
                      )}
                      <span className="font-mono text-xs">
                        {new Date(note.updatedAt).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(note)}
                        className="rounded px-2 py-1 text-xs font-medium text-ink-secondary hover:bg-subtle hover:text-ink"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void onSaveNote(
                            note.sectionId,
                            note.markdown,
                            !note.pinnedToQuickRef,
                            note.id
                          )
                        }
                        className={`rounded px-2 py-1 text-xs font-medium transition-colors ${
                          note.pinnedToQuickRef
                            ? 'text-lens hover:bg-lens-soft/60'
                            : 'text-ink-muted hover:bg-subtle hover:text-ink'
                        }`}
                      >
                        {note.pinnedToQuickRef ? 'Unpin' : 'Pin'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDeleteNote(note.id)}
                        aria-label="Delete note"
                        className="rounded p-1.5 text-ink-muted hover:bg-bad/10 hover:text-bad"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </div>
                  </div>
                  <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-ink-secondary">
                    {note.markdown}
                  </pre>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}
