'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Compass } from 'lucide-react';
import { useStudyActions, useStudyData } from '@/components/AppProvider';
import { allGuides } from '@/content/curriculum';
import type { GuidePlaybook } from '@/content/types';

export default function GuidesIndexPage() {
  const { snapshot } = useStudyData();
  const { updatePreferences } = useStudyActions();
  const activeSlug = snapshot.preferences.activeGuideSlug;

  const groupedByCompany = useMemo(() => {
    const map = new Map<string, GuidePlaybook[]>();
    for (const guide of allGuides) {
      const list = map.get(guide.company) ?? [];
      list.push(guide);
      map.set(guide.company, list);
    }
    return Array.from(map.entries());
  }, []);

  return (
    <div className="mx-auto max-w-[1180px] px-4 py-10 sm:px-6 space-y-10">
      <header className="max-w-2xl border-b border-hairline pb-6">
        <div className="mb-2 flex items-center gap-2 text-xs font-medium text-lens">
          <Compass className="h-3.5 w-3.5" aria-hidden />
          <span>Company &amp; Level Playbooks ({allGuides.length})</span>
        </div>
        <h1 className="font-serif text-3xl font-medium tracking-tight text-ink">
          Interview loops &amp; calibration targets
        </h1>
        <p className="mt-2 font-sans text-[1.03125rem] leading-[1.7] text-ink-secondary">
          Select an active target lens to calibrate level expectations, highlight matching lessons across the curriculum, and anchor your daily study plan.
        </p>
      </header>

      <div className="space-y-8">
        {groupedByCompany.map(([company, guides]) => (
          <section key={company} className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-serif text-2xl font-medium text-ink">
                {company}
              </h2>
              <span className="text-xs text-ink-muted">
                {guides.length} level{guides.length > 1 ? 's' : ''}
              </span>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {guides.map((guide) => {
                const isActive = guide.slug === activeSlug;

                return (
                  <article
                    key={guide.slug}
                    className={`flex flex-col justify-between rounded-xl border p-5 transition-colors ${
                      isActive
                        ? 'border-lens bg-surface'
                        : 'border-hairline bg-surface hover:border-strong'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full bg-lens-soft px-2.5 py-0.5 text-xs font-medium text-lens">
                          {guide.level} · {guide.defaultLevelBar}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            guide.calibrationStatus === 'verified'
                              ? 'bg-accent-soft text-accent'
                              : 'bg-subtle text-ink-muted'
                          }`}
                        >
                          {guide.calibrationStatus === 'verified'
                            ? 'Verified'
                            : 'General'}
                        </span>
                      </div>

                      <div>
                        <Link
                          href={`/guides/${guide.slug}`}
                          className="font-serif text-lg font-medium text-ink hover:text-accent"
                        >
                          {guide.title}
                        </Link>
                        <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-ink-secondary">
                          {guide.summary}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {guide.roundFocus.slice(0, 4).map((focus) => (
                          <span
                            key={focus}
                            className="rounded-md bg-subtle px-2 py-0.5 text-xs text-ink-secondary"
                          >
                            {focus}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-2 border-t border-hairline pt-3.5">
                      <button
                        type="button"
                        onClick={() =>
                          void updatePreferences({ activeGuideSlug: guide.slug })
                        }
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                          isActive
                            ? 'bg-accent-soft text-ok'
                            : 'bg-subtle text-ink-secondary hover:bg-hairline/70 hover:text-ink'
                        }`}
                      >
                        {isActive && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />}
                        <span>{isActive ? 'Active Target' : 'Set as Target'}</span>
                      </button>

                      <Link
                        href={`/guides/${guide.slug}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                      >
                        <span>View loop</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
