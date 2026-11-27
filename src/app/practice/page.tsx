'use client';

import Link from 'next/link';
import { ArrowRight, ExternalLink, Target } from 'lucide-react';
import { useStudyData } from '@/components/AppProvider';
import { allModules, practiceSurfaces } from '@/content/curriculum';

export default function PracticeHubPage() {
  const { snapshot, activeGuide } = useStudyData();
  const authoredModules = allModules.filter((m) => m.status === 'live');
  const submissionCount = snapshot.submissions.length;
  const storyCount = snapshot.stories.length;

  return (
    <div className="mx-auto max-w-[1180px] px-4 py-10 sm:px-6 space-y-10">
      <header className="flex flex-wrap items-start justify-between gap-6 rounded-xl border border-hairline bg-surface p-6 sm:p-8">
        <div className="max-w-2xl space-y-2.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-accent">
            <Target className="h-3.5 w-3.5" aria-hidden />
            <span>Practice &amp; Assessment Roadmap</span>
          </div>
          <h1 className="font-serif text-3xl font-medium tracking-tight text-ink">
            Timed mock interviews &amp; drills
          </h1>
          <p className="font-sans text-[1.03125rem] leading-[1.7] text-ink-secondary">
            Dedicated timed assessment modes planned for future expansion
            {activeGuide
              ? `, aligned with your active ${activeGuide.company} (${activeGuide.level}) target.`
              : '.'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-subtle px-4 py-3 text-center">
            <div className="text-xs text-ink-muted">Code Runs Saved</div>
            <div className="mt-0.5 font-mono text-lg font-semibold text-ink">
              {submissionCount}
            </div>
          </div>
          <div className="rounded-xl bg-subtle px-4 py-3 text-center">
            <div className="text-xs text-ink-muted">CARL Stories</div>
            <div className="mt-0.5 font-mono text-lg font-semibold text-ink">
              {storyCount}
            </div>
          </div>
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {practiceSurfaces.map((surface, idx) => (
          <article
            key={surface.slug}
            className="flex flex-col justify-between rounded-xl border border-hairline bg-surface p-5 space-y-4"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
                <span>Mode 0{idx + 1}</span>
                <span className="rounded-full bg-subtle px-2.5 py-0.5">
                  Planned
                </span>
              </div>
              <h2 className="font-serif text-xl font-medium text-ink">
                {surface.title}
              </h2>
              <p className="text-xs leading-relaxed text-ink-secondary">
                {surface.description}
              </p>
            </div>

            <div className="flex items-center justify-between border-t border-hairline pt-3 text-xs">
              <span className="text-ink-muted">Future runner</span>
              <a
                href={surface.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
              >
                <span>Reference</span>
                <ExternalLink className="h-3 w-3" aria-hidden />
              </a>
            </div>
          </article>
        ))}
      </section>

      <section className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="font-serif text-2xl font-medium text-ink">
            Authored lessons available now ({authoredModules.length})
          </h2>
          <Link href="/learn" className="text-xs font-medium text-accent hover:underline">
            Browse all
          </Link>
        </div>

        <ul className="divide-y divide-hairline rounded-xl border border-hairline bg-surface">
          {authoredModules.slice(0, 8).map((mod) => (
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
                    {mod.track.replace(/-/g, ' ')} · {mod.section.replace(/-/g, ' ')}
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
    </div>
  );
}
