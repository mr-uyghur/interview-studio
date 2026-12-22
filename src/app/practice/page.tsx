'use client';

import Link from 'next/link';
import { ArrowRight, BookOpen, Boxes, Bot, Building2, MessageCircle, SearchCode, Zap } from 'lucide-react';
import { useStudyData } from '@/components/AppProvider';
import { clock } from '@/components/practice/shared';
import { practiceSurfaces } from '@/content/curriculum';

const ICONS: Record<string, typeof Zap> = {
  'system-design': Building2,
  'low-level-design': Boxes,
  'ai-coding': Bot,
  'code-review': SearchCode,
  behavioral: MessageCircle,
  quiz: Zap,
};

export default function PracticeHubPage() {
  const { snapshot } = useStudyData();
  const recent = snapshot.practice.slice(0, 8);
  return (
    <div className="mx-auto max-w-[1180px] space-y-10 px-4 py-10 sm:px-6">
      <header className="max-w-2xl">
        <h1 className="font-serif text-3xl font-medium tracking-tight text-ink">Practice</h1>
        <p className="mt-2 font-sans text-base leading-relaxed text-ink-secondary">
          Timed rounds with your own notes and an honest self-score. Nobody grades you here, so the comparison with the lesson afterwards is the point.
        </p>
      </header>

      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {practiceSurfaces.map((s) => {
          const Icon = ICONS[s.slug] ?? Zap;
          const runs = snapshot.practice.filter((p) => p.kind === s.slug);
          return (
            <li key={s.slug}>
              <Link href={`/practice/${s.slug}`} className="group flex h-full flex-col rounded-xl border border-hairline bg-surface p-5 transition-colors hover:border-strong">
                <Icon className="h-5 w-5 text-accent" aria-hidden />
                <span className="mt-3 font-serif text-xl font-medium text-ink group-hover:text-accent">{s.title}</span>
                <span className="mt-1 flex-1 font-sans text-sm leading-relaxed text-ink-secondary">{s.description}</span>
                <span className="mt-4 flex items-center justify-between font-sans text-xs text-ink-muted">
                  <span>{runs.length ? `${runs.length} done, best ${Math.max(...runs.map((r) => r.score))}%` : 'Not tried yet'}</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <Link href="/practice/stories" className="group flex items-center gap-4 rounded-xl border border-hairline bg-surface p-5 transition-colors hover:border-strong">
        <BookOpen className="h-5 w-5 shrink-0 text-accent" aria-hidden />
        <span className="flex-1">
          <span className="block font-sans text-base font-semibold text-ink group-hover:text-accent">Your stories</span>
          <span className="block font-sans text-sm text-ink-secondary">
            {snapshot.stories.length ? `${snapshot.stories.length} written. The behavioral mock shows them while you answer.` : 'Write the five or six you will reuse in every behavioral round.'}
          </span>
        </span>
        <ArrowRight className="h-4 w-4 text-ink-muted" aria-hidden />
      </Link>

      {recent.length > 0 && (
        <section>
          <h2 className="font-serif text-2xl font-medium text-ink">Recent</h2>
          <ul className="mt-3 divide-y divide-hairline rounded-xl border border-hairline bg-surface">
            {recent.map((r) => (
              <li key={r.id} className="flex items-center gap-4 px-5 py-3 font-sans text-sm">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-ink">{r.title}</span>
                  <span className="block text-xs text-ink-muted">{practiceSurfaces.find((s) => s.slug === r.kind)?.title} · {new Date(r.updatedAt).toLocaleDateString('en-GB')}</span>
                </span>
                <span className="font-mono text-xs tabular-nums text-ink-muted">{clock(r.durationSec)}</span>
                <span className="w-12 text-right font-mono tabular-nums text-ink">{r.score}%</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
