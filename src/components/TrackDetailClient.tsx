'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Compass,
  Search,
} from 'lucide-react';
import { useStudyData } from '@/components/AppProvider';
import { MasteryChip } from '@/components/MasteryChip';
import { allTracks, getCuratedModules } from '@/content/curriculum';
import type { CurriculumNode, TrackSummary } from '@/content/types';

export function TrackDetailClient({
  track,
  modules,
}: {
  track: TrackSummary;
  modules: CurriculumNode[];
}) {
  const { snapshot, activeGuide } = useStudyData();
  const [selectedSection, setSelectedSection] = useState<string>('all');
  const [activePlanOnly, setActivePlanOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [roadmapOpen, setRoadmapOpen] = useState(false);

  const curatedIds = useMemo(() => {
    if (!activeGuide) return new Set<string>();
    return new Set(getCuratedModules(activeGuide).map((c) => c.node.id));
  }, [activeGuide]);

  const sections = useMemo(() => {
    const seen = new Set<string>();
    for (const m of modules) seen.add(m.section);
    return Array.from(seen);
  }, [modules]);

  const { authoredModules, plannedModules } = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = modules.filter((mod) => {
      if (selectedSection !== 'all' && mod.section !== selectedSection) return false;
      if (activePlanOnly && activeGuide) {
        const isMatch =
          curatedIds.has(mod.id) || mod.companyTags.includes(activeGuide.slug);
        if (!isMatch) return false;
      }
      if (q) {
        const hay = `${mod.title} ${mod.section} ${mod.slug}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return {
      authoredModules: filtered.filter((m) => m.status === 'live'),
      plannedModules: filtered.filter((m) => m.status !== 'live'),
    };
  }, [activeGuide, activePlanOnly, curatedIds, modules, search, selectedSection]);

  const allAuthoredInTrack = useMemo(
    () => modules.filter((m) => m.status === 'live'),
    [modules]
  );

  const studiedCount = allAuthoredInTrack.filter((m) => {
    const p = snapshot.progress[m.id];
    return p && p.mastery !== 'unseen';
  }).length;

  const readyCount = allAuthoredInTrack.filter((m) => {
    const p = snapshot.progress[m.id];
    return p && (p.mastery === 'solid' || p.mastery === 'interview-ready');
  }).length;

  const groupedAuthored = useMemo(() => {
    const map = new Map<string, CurriculumNode[]>();
    for (const mod of authoredModules) {
      const list = map.get(mod.section) ?? [];
      list.push(mod);
      map.set(mod.section, list);
    }
    return Array.from(map.entries());
  }, [authoredModules]);

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-8 lg:flex-row">
        {/* Left Track & Section Sidebar */}
        <aside className="lg:w-64 lg:shrink-0">
          <div className="lg:sticky lg:top-20 space-y-6">
            <div>
              <Link
                href="/learn"
                className="inline-flex items-center gap-1.5 px-2 text-xs font-medium text-ink-muted hover:text-ink"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
                <span>All Tracks</span>
              </Link>

              <nav aria-label="Tracks" className="mt-3 space-y-0.5">
                {allTracks.map((t) => (
                  <Link
                    key={t.id}
                    href={`/learn/${t.id}`}
                    className={`block rounded-lg px-2.5 py-2 text-sm transition-colors ${
                      t.id === track.id
                        ? 'bg-subtle font-medium text-ink'
                        : 'text-ink-secondary hover:bg-subtle/60 hover:text-ink'
                    }`}
                  >
                    {t.title}
                  </Link>
                ))}
              </nav>
            </div>

            {sections.length > 0 && (
              <div className="border-t border-hairline pt-4">
                <h2 className="px-2 text-xs font-semibold text-ink-muted">
                  Sections in {track.title}
                </h2>
                <div className="mt-2 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => setSelectedSection('all')}
                    className={`flex w-full items-center rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                      selectedSection === 'all'
                        ? 'bg-accent-soft font-medium text-accent'
                        : 'text-ink-secondary hover:bg-subtle/60 hover:text-ink'
                    }`}
                  >
                    All sections
                  </button>
                  {sections.map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setSelectedSection(sec)}
                      className={`flex w-full items-center rounded-lg px-2.5 py-1.5 text-left text-xs capitalize transition-colors ${
                        selectedSection === sec
                          ? 'bg-accent-soft font-medium text-accent'
                          : 'text-ink-secondary hover:bg-subtle/60 hover:text-ink'
                      }`}
                    >
                      {sec.replace(/-/g, ' ')}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Main Column */}
        <div className="min-w-0 flex-1 space-y-6">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-hairline pb-6">
            <div className="max-w-2xl space-y-2">
              <h1 className="font-serif text-3xl font-medium tracking-tight text-ink">
                {track.title}
              </h1>
              <p className="text-sm leading-relaxed text-ink-secondary">
                {track.description}
              </p>
            </div>

            <div className="rounded-xl bg-subtle px-4 py-3 text-right">
              <div className="font-mono text-sm font-medium tabular-nums text-ink">
                {studiedCount} / {allAuthoredInTrack.length}{' '}
                <span className="font-sans text-xs font-normal text-ink-secondary">
                  authored
                </span>
              </div>
              <div className="text-xs text-ink-muted">
                {readyCount} ready · {modules.length - allAuthoredInTrack.length} planned
              </div>
            </div>
          </header>

          {/* Search & Active Plan Toggle */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[220px] flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-muted"
                aria-hidden
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Filter ${track.title} lessons...`}
                className="w-full rounded-lg border border-hairline bg-surface py-2 pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
              />
            </div>

            {activeGuide && (
              <button
                type="button"
                aria-pressed={activePlanOnly}
                onClick={() => setActivePlanOnly((prev) => !prev)}
                className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                  activePlanOnly
                    ? 'border-lens/40 bg-lens-soft text-lens'
                    : 'border-hairline bg-surface text-ink-secondary hover:border-strong hover:text-ink'
                }`}
              >
                <Compass className="h-3.5 w-3.5 text-lens" aria-hidden />
                <span>Active Plan Only ({activeGuide.company})</span>
              </button>
            )}
          </div>

          {/* Authored Lessons Grouped by Section */}
          {groupedAuthored.length === 0 ? (
            <div className="rounded-xl border border-hairline bg-surface p-8 text-center">
              <p className="text-sm text-ink-secondary">
                No authored lessons in this view yet.
              </p>
              {plannedModules.length > 0 && (
                <button
                  type="button"
                  onClick={() => setRoadmapOpen(true)}
                  className="mt-3 text-xs font-medium text-accent hover:underline"
                >
                  Inspect {plannedModules.length} planned syllabus topics below
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {groupedAuthored.map(([sectionName, sectionMods]) => (
                <section key={sectionName} className="space-y-2.5">
                  <h2 className="font-serif text-xl font-medium capitalize text-ink">
                    {sectionName.replace(/-/g, ' ')}
                  </h2>

                  <ul className="divide-y divide-hairline rounded-xl border border-hairline bg-surface">
                    {sectionMods.map((mod) => {
                      const mastery = snapshot.progress[mod.id]?.mastery ?? 'unseen';
                      const isPlanMatch =
                        activeGuide &&
                        (curatedIds.has(mod.id) ||
                          mod.companyTags.includes(activeGuide.slug));

                      return (
                        <li key={mod.id}>
                          <Link
                            href={`/learn/${mod.id}`}
                            className="group flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-subtle/50"
                          >
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-base font-medium text-ink group-hover:text-accent">
                                  {mod.title}
                                </span>
                                {isPlanMatch && (
                                  <span className="rounded-full bg-lens-soft px-2 py-0.5 text-xs font-medium text-lens">
                                    Target match
                                  </span>
                                )}
                              </div>
                              <div className="font-mono text-xs text-ink-muted">
                                {mod.readingMinutes ?? mod.estimatedMinutes} min
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-3">
                              <MasteryChip mastery={mastery} />
                              <ArrowRight
                                className="h-4 w-4 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent"
                                aria-hidden
                              />
                            </div>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          )}

          {/* Collapsed Planned Syllabus Roadmap */}
          {plannedModules.length > 0 && (
            <section className="rounded-xl border border-hairline bg-surface">
              <button
                type="button"
                aria-expanded={roadmapOpen}
                onClick={() => setRoadmapOpen((prev) => !prev)}
                className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-subtle/40"
              >
                <div className="flex items-center gap-2.5">
                  {roadmapOpen ? (
                    <ChevronDown className="h-4 w-4 text-ink-muted" aria-hidden />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden />
                  )}
                  <span className="font-serif text-lg font-medium text-ink">
                    Full Syllabus Roadmap ({plannedModules.length} planned)
                  </span>
                </div>
                <span className="text-xs text-ink-muted">
                  {roadmapOpen ? 'Hide' : 'Show'}
                </span>
              </button>

              {roadmapOpen && (
                <ul className="divide-y divide-hairline border-t border-hairline">
                  {plannedModules.map((mod) => (
                    <li key={mod.id}>
                      <Link
                        href={`/learn/${mod.id}`}
                        className="group flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-subtle/50"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-ink-secondary group-hover:text-ink">
                            {mod.title}
                          </div>
                          <div className="text-xs capitalize text-ink-muted">
                            {mod.section.replace(/-/g, ' ')}
                          </div>
                        </div>
                        <span className="shrink-0 text-xs text-ink-muted">
                          Planned
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
