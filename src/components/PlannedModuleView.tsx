import Link from 'next/link';
import { ArrowLeft, ArrowRight, Clock, ExternalLink } from 'lucide-react';
import { getModuleById } from '@/content/curriculum';
import type { CurriculumNode } from '@/content/types';

export interface PlannedModuleViewProps {
  node: CurriculumNode;
  trackTitle?: string;
  authoredInTrack?: CurriculumNode[];
}

export function PlannedModuleView({
  node,
  trackTitle,
  authoredInTrack = [],
}: PlannedModuleViewProps) {
  const outlineSections =
    node.publicOutline.length > 0
      ? node.publicOutline
      : ['Core Framework & Mechanics', 'Key Tradeoffs', 'Edge Cases'];

  const resolvedPrereqs = node.prerequisites
    .map((pid) => ({ id: pid, mod: getModuleById(pid) }))
    .filter((item) => Boolean(item.mod));

  return (
    <div className="mx-auto max-w-measure px-4 py-10 sm:px-6 sm:py-12">
      <nav
        aria-label="Breadcrumb"
        className="mb-4 flex flex-wrap items-center gap-2 text-xs text-ink-muted"
      >
        <Link href="/learn" className="hover:text-ink">
          Curriculum
        </Link>
        <span aria-hidden>/</span>
        <Link href={`/learn/${node.track}`} className="hover:text-ink">
          {trackTitle ?? node.track}
        </Link>
        <span aria-hidden>/</span>
        <span className="capitalize text-ink-secondary">
          {node.section.replace(/-/g, ' ')}
        </span>
      </nav>

      <header className="border-b border-hairline pb-7">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-subtle px-2.5 py-1 text-xs font-medium text-ink-secondary">
            Planned syllabus
          </span>
          <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
            <Clock className="h-3.5 w-3.5" aria-hidden />
            ~{node.estimatedMinutes} min
          </span>
        </div>

        <h1 className="font-serif text-[2rem] font-medium leading-[1.2] tracking-tight text-ink">
          {node.title}
        </h1>

        <p className="mt-3 font-sans text-[1.03125rem] leading-[1.7] text-ink-secondary">
          This interactive chapter is on the curriculum roadmap and has not been authored locally yet. Review the syllabus outline below or open the external reference while studying live chapters in this track.
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <a
            href={node.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-accent/90"
          >
            <span>Open Hello Interview Source</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </a>

          <Link
            href={`/learn/${node.track}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-surface px-3.5 py-2 text-xs font-medium text-ink-secondary transition-colors hover:border-strong hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
            <span>Back to {trackTitle ?? node.track}</span>
          </Link>
        </div>
      </header>

      <section className="mt-8">
        <h2 className="font-serif text-xl font-medium text-ink">
          Planned syllabus outline
        </h2>
        <ol className="mt-4 divide-y divide-hairline rounded-xl border border-hairline bg-surface">
          {outlineSections.map((heading, idx) => (
            <li
              key={heading}
              className="flex items-baseline gap-4 px-5 py-3.5 text-sm leading-relaxed text-ink-secondary"
            >
              <span className="font-mono text-xs text-ink-muted">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <span className="font-medium text-ink">{heading}</span>
            </li>
          ))}
        </ol>
      </section>

      {resolvedPrereqs.length > 0 && (
        <section className="mt-8">
          <h2 className="font-serif text-lg font-medium text-ink">
            Prerequisites
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {resolvedPrereqs.map(({ id, mod }) =>
              mod ? (
                <Link
                  key={id}
                  href={`/learn/${mod.id}`}
                  className="rounded-lg border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:border-strong hover:text-accent"
                >
                  {mod.title}
                </Link>
              ) : null
            )}
          </div>
        </section>
      )}

      {authoredInTrack.length > 0 && (
        <section className="mt-10 border-t border-hairline pt-8">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-serif text-xl font-medium text-ink">
              Authored lessons in {trackTitle ?? node.track}
            </h2>
            <Link
              href={`/learn/${node.track}`}
              className="text-xs font-medium text-accent hover:underline"
            >
              View all
            </Link>
          </div>
          <ul className="mt-4 divide-y divide-hairline rounded-xl border border-hairline bg-surface">
            {authoredInTrack.slice(0, 6).map((mod) => (
              <li key={mod.id}>
                <Link
                  href={`/learn/${mod.id}`}
                  className="group flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-subtle/50"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-ink group-hover:text-accent">
                      {mod.title}
                    </div>
                    <div className="text-xs capitalize text-ink-muted">
                      {mod.section.replace(/-/g, ' ')} ·{' '}
                      {mod.readingMinutes ?? mod.estimatedMinutes} min
                    </div>
                  </div>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent"
                    aria-hidden
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
