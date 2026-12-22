'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Compass,
  ExternalLink,
} from 'lucide-react';
import { useStudyActions, useStudyData } from '@/components/AppProvider';
import { MasteryChip } from '@/components/MasteryChip';
import { getCuratedModules, getTrackSummary, normalizeGuide } from '@/content/curriculum';
import type { CuratedModuleRef, GuidePlaybook } from '@/content/types';

const TIER_LABEL: Record<CuratedModuleRef['tier'], string> = {
  'must-know': 'Must-know',
  'high-frequency': 'High-frequency',
  'role-specific': 'Role-specific',
};

const TIER_CLASS: Record<CuratedModuleRef['tier'], string> = {
  'must-know': 'bg-lens-soft text-lens',
  'high-frequency': 'bg-accent-soft text-accent',
  'role-specific': 'bg-subtle text-ink-secondary',
};

export function GuideDetailClient({ guide: rawGuide }: { guide: GuidePlaybook }) {
  const guide = useMemo(() => normalizeGuide(rawGuide), [rawGuide]);
  const { snapshot } = useStudyData();
  const { updatePreferences } = useStudyActions();
  const [plannedOpen, setPlannedOpen] = useState(false);

  const isActive = snapshot.preferences.activeGuideSlug === guide.slug;

  const curated = useMemo(() => getCuratedModules(guide), [guide]);
  const authoredCurated = useMemo(
    () => curated.filter((item) => item.node.status === 'live'),
    [curated]
  );
  const plannedCurated = useMemo(
    () => curated.filter((item) => item.node.status !== 'live'),
    [curated]
  );

  return (
    <div className="mx-auto max-w-[1040px] px-4 py-10 sm:px-6 space-y-10">
      <div>
        <Link
          href="/guides"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
          <span>All Company Playbooks</span>
        </Link>
      </div>

      {/* Header */}
      <header className="rounded-xl border border-hairline bg-surface p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-lens-soft px-2.5 py-0.5 font-medium text-lens">
                <Compass className="h-3.5 w-3.5" aria-hidden />
                {guide.company} · {guide.level} ({guide.defaultLevelBar} bar)
              </span>

              <span
                className={`rounded-full px-2.5 py-0.5 font-medium ${
                  guide.calibrationStatus === 'verified'
                    ? 'bg-accent-soft text-accent'
                    : 'bg-subtle text-ink-secondary'
                }`}
              >
                {guide.calibrationStatus === 'verified'
                  ? 'Matches the public guide'
                  : 'General outline'}
              </span>

              {guide.asOf && (
                <span className="font-mono text-xs text-ink-muted">
                  As of {guide.asOf}
                </span>
              )}
            </div>

            <h1 className="font-serif text-3xl font-medium leading-tight tracking-tight text-ink">
              {guide.title}
            </h1>

            <p className="font-sans text-[1.03125rem] leading-[1.7] text-ink-secondary">
              {guide.summary}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void updatePreferences({ activeGuideSlug: guide.slug })}
            className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium transition-colors ${
              isActive
                ? 'bg-accent-soft text-ok'
                : 'bg-accent text-white hover:bg-accent/90'
            }`}
          >
            {isActive && <CheckCircle2 className="h-4 w-4" aria-hidden />}
            <span>{isActive ? 'Active Target Lens' : 'Set as Target Lens'}</span>
          </button>
        </div>

        <div className="grid gap-6 border-t border-hairline pt-5 sm:grid-cols-2">
          <div>
            <h2 className="text-xs font-semibold text-ink-muted">
              Loop &amp; Round Focus
            </h2>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {guide.roundFocus.map((focus) => (
                <span
                  key={focus}
                  className="rounded-md bg-subtle px-2.5 py-1 text-xs text-ink-secondary"
                >
                  {focus}
                </span>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-xs font-semibold text-ink-muted">
              Tracks to study first
            </h2>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {guide.priorityTracks.map((track) => (
                <Link
                  key={track}
                  href={`/learn/${track}`}
                  className="rounded-md bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent hover:opacity-85"
                >
                  {getTrackSummary(track)?.title ?? track}
                </Link>
              ))}
            </div>
          </div>
        </div>

        {guide.sources.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 border-t border-hairline pt-4 text-xs text-ink-muted">
            <span className="font-medium text-ink-secondary">Sources:</span>
            {guide.sources.map((src) => (
              <a
                key={src}
                href={src}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-accent hover:underline"
              >
                <span className="max-w-[260px] truncate">{src.replace(/^https?:\/\//, '')}</span>
                <ExternalLink className="h-3 w-3 shrink-0" aria-hidden />
              </a>
            ))}
          </div>
        )}
      </header>

      {/* Loop Stages */}
      {guide.loopStages.length > 0 && (
        <section className="space-y-4">
          <div>
            <h2 className="font-serif text-2xl font-medium text-ink">
              Interview loop rounds
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Round-by-round format, grading signals, and common down-level red flags.
            </p>
          </div>

          <div className="divide-y divide-hairline rounded-xl border border-hairline bg-surface">
            {guide.loopStages.map((stage) => (
              <article key={stage.name} className="p-6 space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                  <div className="min-w-0 space-y-1">
                    <h3 className="font-serif text-xl font-medium text-ink">
                      {stage.name}
                    </h3>
                    <p className="text-sm leading-relaxed text-ink-secondary">
                      {stage.format}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 rounded-full bg-subtle px-2.5 py-1 font-mono text-ink-secondary">
                      <Clock className="h-3 w-3" aria-hidden />
                      {stage.durationMin}m
                    </span>
                    <span className="rounded-full bg-subtle px-2.5 py-1 text-ink-secondary">
                      {stage.count}
                    </span>
                  </div>
                </div>

                <div className="grid gap-5 border-t border-hairline pt-4 sm:grid-cols-2">
                  <div>
                    <h4 className="text-xs font-semibold text-ok">
                      Strong grading signals
                    </h4>
                    <ul className="mt-2 space-y-1.5">
                      {stage.gradingSignals.map((sig) => (
                        <li
                          key={sig}
                          className="flex items-start gap-2 text-xs leading-relaxed text-ink-secondary"
                        >
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-ok" aria-hidden />
                          <span>{sig}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-bad">
                      Red flags
                    </h4>
                    <ul className="mt-2 space-y-1.5">
                      {stage.redFlags.map((flag) => (
                        <li
                          key={flag}
                          className="flex items-start gap-2 text-xs leading-relaxed text-ink-secondary"
                        >
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-bad" aria-hidden />
                          <span>{flag}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Behavioral Rubric & Track Variants */}
      {(guide.behavioralRubric || (guide.trackVariants && guide.trackVariants.length > 0)) && (
        <div className="grid gap-6 md:grid-cols-2">
          {guide.behavioralRubric && (
            <section className="rounded-xl border border-hairline bg-surface p-6 space-y-3">
              <h2 className="font-serif text-xl font-medium text-ink">
                Behavioral rubric
              </h2>
              <p className="text-xs font-medium text-accent">
                {guide.behavioralRubric.framework}
              </p>
              <ul className="space-y-2 border-t border-hairline pt-3">
                {guide.behavioralRubric.keySignals.map((sig) => (
                  <li
                    key={sig}
                    className="flex items-start gap-2 text-xs leading-relaxed text-ink-secondary"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden />
                    <span>{sig}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {guide.trackVariants && guide.trackVariants.length > 0 && (
            <section className="rounded-xl border border-hairline bg-surface p-6 space-y-3">
              <h2 className="font-serif text-xl font-medium text-ink">
                Track variants
              </h2>
              <ul className="divide-y divide-hairline border-t border-hairline">
                {guide.trackVariants.map((variant) => (
                  <li key={variant.name} className="py-3 first:pt-3 last:pb-0">
                    <h3 className="text-sm font-semibold text-ink">
                      {variant.name}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                      {variant.description}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {/* Ready to Study Now (Authored) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-serif text-2xl font-medium text-ink">
              Lessons for this loop ({authoredCurated.length})
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Lessons that match the {guide.company} {guide.level} loop.
            </p>
          </div>
        </div>

        {authoredCurated.length === 0 ? (
          <div className="rounded-xl border border-hairline bg-surface p-6 text-sm text-ink-secondary">
            No lessons are mapped to this playbook yet. Browse them all in{' '}
            <Link href="/learn" className="font-medium text-accent hover:underline">
              Curriculum
            </Link>
            .
          </div>
        ) : (
          <ul className="divide-y divide-hairline rounded-xl border border-hairline bg-surface">
            {authoredCurated.map(({ ref, node }) => {
              const mastery = snapshot.progress[node.id]?.mastery ?? 'unseen';
              return (
                <li key={node.id}>
                  <Link
                    href={`/learn/${node.id}`}
                    className="group flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-subtle/50"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-medium text-ink group-hover:text-accent">
                          {node.title}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${TIER_CLASS[ref.tier]}`}
                        >
                          {TIER_LABEL[ref.tier]}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-ink-secondary">
                        {ref.whyAsked}
                      </p>
                      {ref.levelBarNote && (
                        <p className="text-xs text-ink-muted">
                          Level bar: {ref.levelBarNote}
                        </p>
                      )}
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

      {/* Planned High-Frequency Topics */}
      {plannedCurated.length > 0 && (
        <section className="rounded-xl border border-hairline bg-surface">
          <button
            type="button"
            aria-expanded={plannedOpen}
            onClick={() => setPlannedOpen((prev) => !prev)}
            className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-subtle/40"
          >
            <div className="flex items-center gap-2.5">
              {plannedOpen ? (
                <ChevronDown className="h-4 w-4 text-ink-muted" aria-hidden />
              ) : (
                <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden />
              )}
              <span className="font-serif text-lg font-medium text-ink">
                Planned high-frequency topics ({plannedCurated.length})
              </span>
            </div>
            <span className="text-xs text-ink-muted">
              {plannedOpen ? 'Hide' : 'Show'}
            </span>
          </button>

          {plannedOpen && (
            <ul className="divide-y divide-hairline border-t border-hairline">
              {plannedCurated.map(({ ref, node }) => (
                <li key={node.id}>
                  <Link
                    href={`/learn/${node.id}`}
                    className="group flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-subtle/50"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-ink-secondary group-hover:text-ink">
                          {node.title}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${TIER_CLASS[ref.tier]}`}
                        >
                          {TIER_LABEL[ref.tier]}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-ink-muted">
                        {ref.whyAsked}
                      </p>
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
  );
}
