'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Command } from 'cmdk';
import {
  BookOpen,
  Compass,
  FileText,
  Layers,
  Pin,
  Search,
  StickyNote,
  X,
} from 'lucide-react';
import { allGuides, allModules, getModuleById } from '@/content/curriculum';
import { QUICK_REFERENCES } from '@/content/quick-references';
import { useStudyData, useUi } from './AppProvider';

function fuzzyScore(haystack: string, query: string): number {
  if (!query) return 1;
  const h = haystack.toLowerCase();
  const q = query.toLowerCase().trim();
  if (!q) return 1;
  if (h === q) return 100;
  if (h.startsWith(q)) return 80;
  if (h.includes(q)) return 60;

  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.length > 1 && tokens.every((t) => h.includes(t))) {
    return 45;
  }

  let qi = 0;
  for (let i = 0; i < h.length && qi < q.length; i++) {
    if (h[i] === q[qi]) qi++;
  }
  return qi === q.length ? 20 : 0;
}

const GROUP_HEADING_CLASS =
  'mb-2 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-ink-muted';

export function CommandPalette() {
  const router = useRouter();
  const { snapshot } = useStudyData();
  const { commandPaletteOpen, setCommandPaletteOpen } = useUi();
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!commandPaletteOpen) {
      setQuery('');
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCommandPaletteOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commandPaletteOpen, setCommandPaletteOpen]);

  const results = useMemo(() => {
    const trimmed = query.trim();

    const authoredLessons = allModules
      .filter((mod) => mod.status === 'live')
      .map((mod) => ({
        mod,
        score: fuzzyScore(
          `${mod.title} ${mod.track} ${mod.section} ${mod.slug} ${mod.companyTags.join(' ')}`,
          trimmed
        ),
      }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, trimmed ? 12 : 8)
      .map((item) => item.mod);

    const plannedSyllabus = allModules
      .filter((mod) => mod.status !== 'live')
      .map((mod) => ({
        mod,
        score: fuzzyScore(
          `${mod.title} ${mod.track} ${mod.section} ${mod.slug} ${mod.companyTags.join(' ')}`,
          trimmed
        ),
      }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, trimmed ? 12 : 4)
      .map((item) => item.mod);

    const matchedGuides = allGuides
      .map((guide) => ({
        guide,
        score: fuzzyScore(
          `${guide.title} ${guide.company} ${guide.level} ${guide.slug} ${guide.summary}`,
          trimmed
        ),
      }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, trimmed ? 10 : 4)
      .map((item) => item.guide);

    const matchedRefs = QUICK_REFERENCES.map((ref) => ({
      ref,
      score: fuzzyScore(
        `${ref.title} ${ref.category} ${ref.summary} ${ref.rows.map((r) => `${r.label} ${r.value}`).join(' ')}`,
        trimmed
      ),
    }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((item) => item.ref);

    // Prioritize pinned notes when query is empty, otherwise match across all notes.
    const notePool = trimmed
      ? snapshot.notes
      : snapshot.notes.filter((n) => n.pinnedToQuickRef);
    const matchedNotes = notePool
      .map((note) => {
        const mod = getModuleById(note.moduleId);
        const title = mod?.title ?? note.moduleId;
        const base = fuzzyScore(`${title} ${note.sectionId} ${note.markdown}`, trimmed);
        return {
          note,
          moduleTitle: title,
          score: base > 0 && note.pinnedToQuickRef ? base + 5 : base,
        };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);

    return {
      authoredLessons,
      plannedSyllabus,
      matchedGuides,
      matchedRefs,
      matchedNotes,
    };
  }, [query, snapshot.notes]);

  if (!commandPaletteOpen) return null;

  const navigate = (href: string) => {
    setCommandPaletteOpen(false);
    router.push(href);
  };

  const hasResults =
    results.authoredLessons.length > 0 ||
    results.plannedSyllabus.length > 0 ||
    results.matchedGuides.length > 0 ||
    results.matchedRefs.length > 0 ||
    results.matchedNotes.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-ink/25 px-4 pt-16 backdrop-blur-[1px]"
      onClick={() => setCommandPaletteOpen(false)}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-hairline bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="Global Search" shouldFilter={false}>
          <div className="flex items-center gap-3 border-b border-hairline px-4 py-3">
            <Search className="h-4 w-4 shrink-0 text-accent" aria-hidden />
            <Command.Input
              autoFocus
              value={query}
              onValueChange={setQuery}
              placeholder="Search authored lessons, planned syllabus, guides, or pinned notes..."
              className="w-full bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(false)}
              className="rounded-lg p-1 text-ink-muted hover:bg-subtle hover:text-ink"
              aria-label="Close search"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>

          <Command.List className="max-h-[460px] overflow-y-auto p-2 text-sm">
            {!hasResults && (
              <div className="py-10 text-center text-xs text-ink-muted">
                No matching lessons, guides, quick references, or notes found.
              </div>
            )}

            {results.authoredLessons.length > 0 && (
              <Command.Group heading="Authored Lessons" className={GROUP_HEADING_CLASS}>
                {results.authoredLessons.map((mod) => (
                  <Command.Item
                    key={mod.id}
                    value={`authored-${mod.id}`}
                    onSelect={() => navigate(`/learn/${mod.id}`)}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-ink aria-selected:bg-accent-soft aria-selected:text-ink"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <BookOpen className="h-4 w-4 shrink-0 text-accent" aria-hidden />
                      <div className="min-w-0 truncate">
                        <span className="font-medium">{mod.title}</span>
                        <span className="ml-2 text-xs text-ink-muted">
                          {mod.track} / {mod.section}
                        </span>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent">
                        Authored
                      </span>
                      <span className="font-mono text-xs text-ink-muted">
                        {mod.readingMinutes ?? mod.estimatedMinutes}m
                      </span>
                    </div>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {results.plannedSyllabus.length > 0 && (
              <Command.Group heading="Planned Syllabus" className={GROUP_HEADING_CLASS}>
                {results.plannedSyllabus.map((mod) => (
                  <Command.Item
                    key={mod.id}
                    value={`planned-${mod.id}`}
                    onSelect={() => navigate(`/learn/${mod.id}`)}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-ink-secondary aria-selected:bg-subtle aria-selected:text-ink"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Layers className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden />
                      <div className="min-w-0 truncate">
                        <span className="font-medium">{mod.title}</span>
                        <span className="ml-2 text-xs text-ink-muted">
                          {mod.track} / {mod.section}
                        </span>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-subtle px-2 py-0.5 text-xs text-ink-muted">
                      Planned
                    </span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {results.matchedGuides.length > 0 && (
              <Command.Group heading="Guides" className={GROUP_HEADING_CLASS}>
                {results.matchedGuides.map((guide) => (
                  <Command.Item
                    key={guide.slug}
                    value={`guide-${guide.slug}`}
                    onSelect={() => navigate(`/guides/${guide.slug}`)}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-ink aria-selected:bg-lens-soft/60"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Compass className="h-4 w-4 shrink-0 text-lens" aria-hidden />
                      <span className="truncate font-medium">{guide.title}</span>
                    </div>
                    <span className="shrink-0 rounded-full bg-lens-soft px-2 py-0.5 text-xs font-medium uppercase text-lens">
                      {guide.defaultLevelBar}
                    </span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {results.matchedRefs.length > 0 && (
              <Command.Group heading="Quick References" className={GROUP_HEADING_CLASS}>
                {results.matchedRefs.map((ref) => (
                  <Command.Item
                    key={ref.id}
                    value={`ref-${ref.id}`}
                    onSelect={() => navigate(`/quick-references#${ref.id}`)}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-ink aria-selected:bg-subtle"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <FileText className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden />
                      <span className="truncate font-medium">{ref.title}</span>
                    </div>
                    <span className="shrink-0 text-xs text-ink-muted">{ref.category}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {results.matchedNotes.length > 0 && (
              <Command.Group heading="Pinned Notes" className={GROUP_HEADING_CLASS}>
                {results.matchedNotes.map(({ note, moduleTitle }) => (
                  <Command.Item
                    key={note.id}
                    value={`note-${note.id}`}
                    onSelect={() => navigate(`/learn/${note.moduleId}`)}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-ink aria-selected:bg-subtle"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <StickyNote className="h-4 w-4 shrink-0 text-accent" aria-hidden />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-medium text-ink">
                          {moduleTitle}{' '}
                          <span className="font-mono text-ink-muted">#{note.sectionId}</span>
                        </div>
                        <div className="truncate text-xs text-ink-secondary">{note.markdown}</div>
                      </div>
                    </div>
                    {note.pinnedToQuickRef && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-lens-soft px-2 py-0.5 text-xs font-medium text-lens">
                        <Pin className="h-3 w-3" aria-hidden />
                        Pinned
                      </span>
                    )}
                  </Command.Item>
                ))}
              </Command.Group>
            )}
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
