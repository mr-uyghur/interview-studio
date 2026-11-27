'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BellRing,
  BookOpen,
  Compass,
  Pin,
} from 'lucide-react';
import { useStudyData } from '@/components/AppProvider';
import { MasteryChip } from '@/components/MasteryChip';
import {
  allModules,
  allTracks,
  getCuratedModules,
  getModuleById,
} from '@/content/curriculum';
import { isDueForReview } from '@/study-state/spacedRepetition';

export default function DashboardPage() {
  const { snapshot, activeGuide, isLoading } = useStudyData();

  const authoredModules = useMemo(
    () => allModules.filter((m) => m.status === 'live'),
    []
  );
  const plannedCount = allModules.length - authoredModules.length;

  const dueModules = useMemo(() => {
    const now = new Date();
    return Object.values(snapshot.progress)
      .filter((rec) => rec.mastery !== 'unseen' && isDueForReview(rec.nextReviewAt, now))
      .sort((a, b) => (a.nextReviewAt ?? '').localeCompare(b.nextReviewAt ?? ''))
      .map((rec) => ({
        record: rec,
        module: getModuleById(rec.moduleId),
      }))
      .filter(
        (item): item is { record: typeof item.record; module: NonNullable<typeof item.module> } =>
          Boolean(item.module && item.module.status === 'live')
      );
  }, [snapshot.progress]);

  const upcomingReviews = useMemo(() => {
    return Object.values(snapshot.progress)
      .filter((rec) => rec.mastery !== 'unseen' && rec.nextReviewAt)
      .sort((a, b) => (a.nextReviewAt ?? '').localeCompare(b.nextReviewAt ?? ''))
      .map((rec) => ({
        record: rec,
        module: getModuleById(rec.moduleId),
      }))
      .filter(
        (item): item is { record: typeof item.record; module: NonNullable<typeof item.module> } =>
          Boolean(item.module && item.module.status === 'live')
      )
      .slice(0, 4);
  }, [snapshot.progress]);

  const nextUpInPlan = useMemo(() => {
    const curated = activeGuide ? getCuratedModules(activeGuide) : [];
    const curatedAuthored = curated.filter((c) => c.node.status === 'live');

    const unstartedCurated = curatedAuthored.find((c) => {
      const m = snapshot.progress[c.node.id]?.mastery ?? 'unseen';
      return m === 'unseen' || m === 'shaky';
    });
    if (unstartedCurated) {
      return {
        node: unstartedCurated.node,
        why: unstartedCurated.ref.whyAsked,
      };
    }

    if (curatedAuthored[0]) {
      return {
        node: curatedAuthored[0].node,
        why: curatedAuthored[0].ref.whyAsked,
      };
    }

    const fallback =
      authoredModules.find((m) => (snapshot.progress[m.id]?.mastery ?? 'unseen') === 'unseen') ??
      authoredModules[0];
    if (!fallback) return null;
    return {
      node: fallback,
      why: 'Core authored lesson ready to study.',
    };
  }, [activeGuide, authoredModules, snapshot.progress]);

  const pinnedNotes = useMemo(() => {
    const pinned = snapshot.notes.filter((n) => n.pinnedToQuickRef);
    return (pinned.length > 0 ? pinned : snapshot.notes).slice(0, 6);
  }, [snapshot.notes]);

  const trackStats = useMemo(() => {
    return allTracks.map((track) => {
      const mods = allModules.filter((m) => m.track === track.id);
      const authored = mods.filter((m) => m.status === 'live');
      const planned = mods.length - authored.length;
      let studied = 0;
      let ready = 0;
      for (const m of authored) {
        const p = snapshot.progress[m.id];
        if (p && p.mastery !== 'unseen') {
          studied++;
          if (p.mastery === 'interview-ready' || p.mastery === 'solid') {
            ready++;
          }
        }
      }
      return {
        track,
        authoredTotal: authored.length,
        plannedTotal: planned,
        studied,
        ready,
      };
    });
  }, [snapshot.progress]);

  const totalAuthoredStudied = trackStats.reduce((acc, t) => acc + t.studied, 0);
  const totalAuthoredReady = trackStats.reduce((acc, t) => acc + t.ready, 0);

  return (
    <div className="mx-auto max-w-[1180px] px-4 py-10 sm:px-6 space-y-10">
      {/* Today's Study Session + Active Target */}
      <section className="rounded-xl border border-hairline bg-surface p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
              <Compass className="h-3.5 w-3.5 text-lens" aria-hidden />
              <span>Today&apos;s Study Session</span>
              {activeGuide && (
                <>
                  <span aria-hidden>·</span>
                  <span className="rounded-full bg-lens-soft px-2.5 py-0.5 font-medium text-lens">
                    {activeGuide.company} {activeGuide.level} ({activeGuide.defaultLevelBar})
                  </span>
                </>
              )}
            </div>

            <h1 className="font-serif text-3xl font-medium leading-tight tracking-tight text-ink">
              {activeGuide?.title ?? 'Personal Study Workspace'}
            </h1>

            <p className="font-sans text-[1.03125rem] leading-[1.7] text-ink-secondary">
              {activeGuide?.summary ??
                'Focus on authored interactive chapters calibrated to your target interview loop.'}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/guides"
                className="rounded-lg bg-subtle px-3.5 py-2 text-xs font-medium text-ink-secondary transition-colors hover:bg-hairline/70 hover:text-ink"
              >
                Change Target
              </Link>
              {activeGuide && (
                <Link
                  href={`/guides/${activeGuide.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-subtle px-3.5 py-2 text-xs font-medium text-ink-secondary transition-colors hover:bg-hairline/70 hover:text-ink"
                >
                  <span>View Loop</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              )}
            </div>
          </div>

          <div className="flex flex-col items-start gap-1 rounded-xl bg-subtle px-5 py-4 sm:items-end">
            <span className="text-xs font-medium text-ink-muted">
              Authored Mastery
            </span>
            <div className="font-serif text-2xl font-medium tabular-nums text-ink">
              {totalAuthoredStudied} / {authoredModules.length}{' '}
              <span className="font-sans text-sm font-normal text-ink-secondary">
                authored
              </span>
            </div>
            <div className="text-xs text-ink-muted">
              <span className="font-medium text-ok">{totalAuthoredReady} solid or ready</span>
              <span className="ml-1.5">({plannedCount} planned)</span>
            </div>
          </div>
        </div>

        {/* Next Up in Plan CTA */}
        {nextUpInPlan && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-hairline pt-6">
            <div className="min-w-0 max-w-2xl space-y-1">
              <div className="text-xs font-semibold text-accent">
                Next up in your plan
              </div>
              <div className="font-serif text-xl font-medium text-ink">
                {nextUpInPlan.node.title}
              </div>
              <p className="text-sm leading-relaxed text-ink-secondary">
                {nextUpInPlan.why}
              </p>
            </div>

            <Link
              href={`/learn/${nextUpInPlan.node.id}`}
              className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent/90"
            >
              <span>Start lesson</span>
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        )}
      </section>

      {/* Due for Review & Pinned Notes */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-hairline bg-surface p-6 lg:col-span-6">
          <div className="flex items-center justify-between gap-3 border-b border-hairline pb-4">
            <div className="flex items-center gap-2">
              <BellRing className="h-4 w-4 text-lens" aria-hidden />
              <h2 className="font-serif text-xl font-medium text-ink">
                Due for review
              </h2>
            </div>
            <span className="rounded-full bg-subtle px-2.5 py-0.5 font-mono text-xs text-ink-secondary">
              {dueModules.length} due
            </span>
          </div>

          <div className="mt-4">
            {isLoading ? (
              <p className="py-4 text-xs text-ink-muted">
                Loading review schedule...
              </p>
            ) : dueModules.length > 0 ? (
              <ul className="divide-y divide-hairline">
                {dueModules.slice(0, 6).map(({ record, module }) => (
                  <li key={module.id}>
                    <Link
                      href={`/learn/${module.id}`}
                      className="group flex items-center justify-between gap-3 py-3 transition-colors hover:text-accent"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-ink group-hover:text-accent">
                          {module.title}
                        </div>
                        <div className="text-xs text-ink-muted">
                          {module.track}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <MasteryChip mastery={record.mastery} />
                        <ArrowRight className="h-3.5 w-3.5 text-ink-muted" aria-hidden />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="space-y-4">
                <p className="text-sm leading-relaxed text-ink-secondary">
                  No authored lessons are overdue right now. Rate mastery at the end of a lesson to schedule spaced-repetition reviews.
                </p>
                {upcomingReviews.length > 0 && (
                  <div className="border-t border-hairline pt-3">
                    <div className="mb-2 text-xs font-medium text-ink-muted">
                      Upcoming scheduled reviews
                    </div>
                    <ul className="divide-y divide-hairline">
                      {upcomingReviews.map(({ record, module }) => (
                        <li key={module.id}>
                          <Link
                            href={`/learn/${module.id}`}
                            className="flex items-center justify-between gap-3 py-2 text-sm hover:text-accent"
                          >
                            <span className="truncate text-ink">{module.title}</span>
                            <span className="shrink-0 font-mono text-xs text-ink-muted">
                              {record.nextReviewAt
                                ? new Date(record.nextReviewAt).toLocaleDateString()
                                : ''}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-hairline bg-surface p-6 lg:col-span-6">
          <div className="flex items-center justify-between gap-3 border-b border-hairline pb-4">
            <div className="flex items-center gap-2">
              <Pin className="h-4 w-4 text-lens" aria-hidden />
              <h2 className="font-serif text-xl font-medium text-ink">
                Pinned notes
              </h2>
            </div>
            <Link
              href="/quick-references"
              className="text-xs font-medium text-accent hover:underline"
            >
              Open Quick Refs
            </Link>
          </div>

          <div className="mt-4">
            {pinnedNotes.length === 0 ? (
              <p className="py-4 text-sm leading-relaxed text-ink-secondary">
                No margin notes pinned yet. Open any authored lesson, click{' '}
                <span className="font-medium text-ink">Notes</span>, and check{' '}
                <span className="font-medium text-ink">Pin to Quick Refs</span>.
              </p>
            ) : (
              <ul className="divide-y divide-hairline">
                {pinnedNotes.map((note) => {
                  const mod = getModuleById(note.moduleId);
                  return (
                    <li key={note.id}>
                      <Link
                        href={`/learn/${note.moduleId}`}
                        className="group block py-3 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-medium text-ink group-hover:text-accent">
                            {mod?.title ?? note.moduleId}
                          </span>
                          {note.pinnedToQuickRef && (
                            <Pin className="h-3.5 w-3.5 shrink-0 text-lens" aria-hidden />
                          )}
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                          {note.markdown}
                        </p>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* Authored Modules & Track Progress */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl font-medium tracking-tight text-ink">
              Authored modules &amp; track progress
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              {authoredModules.length} authored lessons ready to study today{' '}
              <span className="text-ink-muted">({plannedCount} planned across 7 tracks)</span>
            </p>
          </div>
          <Link
            href="/learn"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
          >
            <span>Explore curriculum</span>
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>

        <div className="divide-y divide-hairline rounded-xl border border-hairline bg-surface">
          {trackStats.map(
            ({ track, authoredTotal, plannedTotal, studied, ready }) => {
              const pct =
                authoredTotal > 0 ? Math.round((studied / authoredTotal) * 100) : 0;
              return (
                <Link
                  key={track.id}
                  href={`/learn/${track.id}`}
                  className="group flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-subtle/50"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2.5">
                      <BookOpen className="h-4 w-4 shrink-0 text-accent" aria-hidden />
                      <h3 className="font-serif text-lg font-medium text-ink group-hover:text-accent">
                        {track.title}
                      </h3>
                    </div>
                    <p className="text-xs leading-relaxed text-ink-secondary">
                      {track.description}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-5">
                    <div className="text-right">
                      {authoredTotal > 0 ? (
                        <>
                          <div className="font-mono text-sm font-medium tabular-nums text-ink">
                            {studied} / {authoredTotal}{' '}
                            <span className="font-sans text-xs font-normal text-ink-secondary">
                              authored
                            </span>
                          </div>
                          <div className="text-xs text-ink-muted">
                            {ready} ready · {plannedTotal} planned
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="text-xs font-medium text-ink-muted">
                            0 authored
                          </div>
                          <div className="text-xs text-ink-muted">
                            {plannedTotal} planned
                          </div>
                        </>
                      )}
                    </div>

                    {authoredTotal > 0 && (
                      <div className="hidden w-20 sm:block">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-subtle">
                          <div
                            className="h-full rounded-full bg-accent transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    )}

                    <ArrowRight
                      className="h-4 w-4 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent"
                      aria-hidden
                    />
                  </div>
                </Link>
              );
            }
          )}
        </div>
      </section>
    </div>
  );
}
