'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronDown, ChevronRight, Compass, Search } from 'lucide-react';
import { useStudyData } from '@/components/AppProvider';
import { PathCard } from '@/components/PathView';
import { MasteryChip } from '@/components/MasteryChip';
import { allModules, allTracks, getCuratedModules } from '@/content/curriculum';
import { STUDY_PATHS } from '@/content/paths';
import type { TrackId } from '@/content/types';

export default function LearnExplorerPage() {
  const { snapshot, activeGuide } = useStudyData();
  const [selectedTrack, setSelectedTrack] = useState<'all' | TrackId>('all');
  const [selectedSection, setSelectedSection] = useState<string>('all');
  const [activePlanOnly, setActivePlanOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [roadmapOpen, setRoadmapOpen] = useState(false);

  const curatedIds = useMemo(() => {
    if (!activeGuide) return new Set<string>();
    return new Set(getCuratedModules(activeGuide).map((c) => c.node.id));
  }, [activeGuide]);

  const trackAuthoredCounts = useMemo(() => {
    const counts = new Map<TrackId, { authored: number; total: number }>();
    for (const track of allTracks) {
      counts.set(track.id, { authored: 0, total: 0 });
    }
    for (const mod of allModules) {
      const entry = counts.get(mod.track);
      if (!entry) continue;
      entry.total += 1;
      if (mod.status === 'live') entry.authored += 1;
    }
    return counts;
  }, []);

  const sectionsForSelectedTrack = useMemo(() => {
    if (selectedTrack === 'all') return [];
    const seen = new Set<string>();
    for (const mod of allModules) {
      if (mod.track === selectedTrack) seen.add(mod.section);
    }
    return Array.from(seen);
  }, [selectedTrack]);

  const { authoredList, plannedList } = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = allModules.filter((mod) => {
      if (selectedTrack !== 'all' && mod.track !== selectedTrack) return false;
      if (selectedSection !== 'all' && mod.section !== selectedSection) return false;
      if (activePlanOnly && activeGuide) {
        const isMatch =
          curatedIds.has(mod.id) || mod.companyTags.includes(activeGuide.slug);
        if (!isMatch) return false;
      }
      if (q) {
        const hay =
          `${mod.title} ${mod.section} ${mod.track} ${mod.slug} ${mod.companyTags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return {
      authoredList: filtered.filter((m) => m.status === 'live'),
      plannedList: filtered.filter((m) => m.status !== 'live'),
    };
  }, [
    activeGuide,
    activePlanOnly,
    curatedIds,
    search,
    selectedSection,
    selectedTrack,
  ]);

  const totalAuthored = useMemo(
    () => allModules.filter((m) => m.status === 'live').length,
    []
  );

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-8 lg:flex-row">
        {/* Hello-Interview-style Left Track & Section Sidebar */}
        <aside className="lg:w-64 lg:shrink-0">
          <div className="lg:sticky lg:top-20 space-y-6">
            <div>
              <h2 className="px-2 text-xs font-semibold text-ink-muted">
                Tracks
              </h2>
              <nav aria-label="Curriculum tracks" className="mt-2 space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTrack('all');
                    setSelectedSection('all');
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
                    selectedTrack === 'all'
                      ? 'bg-subtle font-medium text-ink'
                      : 'text-ink-secondary hover:bg-subtle/60 hover:text-ink'
                  }`}
                >
                  <span>All Tracks</span>
                  <span className="font-mono text-xs text-ink-muted">
                    {totalAuthored}
                  </span>
                </button>

                {allTracks.map((track) => {
                  const counts = trackAuthoredCounts.get(track.id);
                  const active = selectedTrack === track.id;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => {
                        setSelectedTrack(track.id);
                        setSelectedSection('all');
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
                        active
                          ? 'bg-subtle font-medium text-ink'
                          : 'text-ink-secondary hover:bg-subtle/60 hover:text-ink'
                      }`}
                    >
                      <span className="truncate">{track.title}</span>
                      <span className="ml-2 shrink-0 font-mono text-xs text-ink-muted">
                        {counts?.authored ?? 0}
                      </span>
                    </button>
                  );
                })}
              </nav>
            </div>

            {sectionsForSelectedTrack.length > 0 && (
              <div className="border-t border-hairline pt-4">
                <h3 className="px-2 text-xs font-semibold text-ink-muted">
                  Sections
                </h3>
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
                  {sectionsForSelectedTrack.map((sec) => (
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

        {/* Main Linear Content Column */}
        <div className="min-w-0 flex-1 space-y-6">
          <header className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-6">
            <div>
              <h1 className="font-serif text-3xl font-medium tracking-tight text-ink">
                {selectedTrack === 'all'
                  ? 'Curriculum'
                  : allTracks.find((t) => t.id === selectedTrack)?.title ?? 'Curriculum'}
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                {authoredList.length} authored lesson{authoredList.length === 1 ? '' : 's'} matching your filters
                {plannedList.length > 0 && (
                  <span className="text-ink-muted">
                    {' '}· {plannedList.length} planned on roadmap
                  </span>
                )}
              </p>
            </div>

            {selectedTrack !== 'all' && (
              <Link
                href={`/learn/${selectedTrack}`}
                className="text-xs font-medium text-accent hover:underline"
              >
                Open track overview
              </Link>
            )}
          </header>

          {!search && selectedSection === 'all' && ['all', 'system-design', 'code'].includes(selectedTrack) && (
            <div className="grid gap-4 sm:grid-cols-2">
              {STUDY_PATHS.map((path) => <PathCard key={path.slug} path={path} />)}
            </div>
          )}

          {/* Search + Active Plan Only Toggle */}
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
                placeholder="Filter lessons by title, section, or topic..."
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
                <span>
                  Active Plan Only ({activeGuide.company} {activeGuide.level})
                </span>
              </button>
            )}
          </div>

          {/* Authored Lessons Linear List */}
          <section aria-label="Authored lessons">
            {authoredList.length === 0 ? (
              <div className="rounded-xl border border-hairline bg-surface p-8 text-center">
                <p className="text-sm text-ink-secondary">
                  No authored lessons match these filters yet.
                </p>
                {plannedList.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setRoadmapOpen(true)}
                    className="mt-3 text-xs font-medium text-accent hover:underline"
                  >
                    Browse {plannedList.length} planned syllabus topics below
                  </button>
                )}
              </div>
            ) : (
              <ul className="divide-y divide-hairline rounded-xl border border-hairline bg-surface">
                {authoredList.map((mod) => {
                  const mastery = snapshot.progress[mod.id]?.mastery ?? 'unseen';
                  const isPlanMatch =
                    activeGuide &&
                    (curatedIds.has(mod.id) ||
                      mod.companyTags.includes(activeGuide.slug));

                  return (
                    <li key={mod.id}>
                      <Link
                        href={`/learn/${mod.id}`}
                        className="group flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-subtle/50"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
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
                          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                            <span className="capitalize">
                              {mod.track.replace(/-/g, ' ')} · {mod.section.replace(/-/g, ' ')}
                            </span>
                            <span aria-hidden>·</span>
                            <span className="font-mono">
                              {mod.readingMinutes ?? mod.estimatedMinutes}m
                            </span>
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
            )}
          </section>

          {/* Collapsed Planned Syllabus Roadmap */}
          {plannedList.length > 0 && (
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
                    Full Syllabus Roadmap ({plannedList.length} planned)
                  </span>
                </div>
                <span className="text-xs text-ink-muted">
                  {roadmapOpen ? 'Hide' : 'Show'}
                </span>
              </button>

              {roadmapOpen && (
                <ul className="divide-y divide-hairline border-t border-hairline">
                  {plannedList.map((mod) => (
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
                            {mod.track.replace(/-/g, ' ')} · {mod.section.replace(/-/g, ' ')}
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
