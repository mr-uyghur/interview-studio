'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { getModuleById } from '@/content/curriculum';
import { getStudyPath, type StudyPath } from '@/content/paths';
import { useStudyData } from './AppProvider';

type Progress = ReturnType<typeof useStudyData>['snapshot']['progress'];

/** A lesson counts once you rated it solid or better. */
const done = (progress: Progress, id: string) => ['solid', 'interview-ready'].includes(progress[id]?.mastery ?? '');

function pathStats(path: StudyPath, progress: Progress) {
  const ids = path.parts.flatMap((p) => p.moduleIds);
  return { total: ids.length, finished: ids.filter((id) => done(progress, id)).length, next: ids.find((id) => !done(progress, id)) };
}

export function PathCard({ path }: { path: StudyPath }) {
  const { snapshot } = useStudyData();
  const { total, finished } = pathStats(path, snapshot.progress);
  return (
    <Link href={`/paths/${path.slug}`} className="group block rounded-xl border border-hairline bg-surface p-5 transition-colors hover:border-strong">
      <span className="flex items-center justify-between gap-3">
        <span className="font-serif text-lg font-medium text-ink group-hover:text-accent">{path.title}</span>
        <span className="font-mono text-xs tabular-nums text-ink-muted">{finished}/{total}</span>
      </span>
      <span className="mt-1 block font-sans text-sm text-ink-secondary">{path.parts.length} parts, in the order to read them</span>
      <span className="mt-3 block h-1.5 overflow-hidden rounded-full bg-subtle"><span className="block h-full bg-accent" style={{ width: `${(finished / total) * 100}%` }} /></span>
    </Link>
  );
}

export function PathView({ slug }: { slug: string }) {
  const { snapshot } = useStudyData();
  const path = getStudyPath(slug)!;
  const { total, finished, next } = pathStats(path, snapshot.progress);
  const nextNode = next ? getModuleById(next) : undefined;
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Link href="/learn" className="inline-flex items-center gap-1.5 font-sans text-sm text-ink-muted hover:text-ink"><ArrowLeft className="h-4 w-4" aria-hidden /> Curriculum</Link>
      <h1 className="mt-4 font-serif text-3xl font-medium tracking-tight text-ink">{path.title}</h1>
      <p className="mt-2 max-w-2xl font-sans text-base leading-relaxed text-ink-secondary">{path.intro}</p>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        {nextNode && (
          <Link href={`/learn/${nextNode.id}`} className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 font-sans text-sm font-semibold text-canvas hover:opacity-90">
            {finished ? 'Continue' : 'Start'}: {nextNode.title} <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        )}
        <span className="font-sans text-sm text-ink-muted">{finished} of {total} lessons rated solid or better</span>
      </div>
      <ol className="mt-10 space-y-10">
        {path.parts.map((part, i) => (
          <li key={part.title}>
            <h2 className="font-sans text-lg font-semibold text-ink"><span className="mr-2 font-mono text-sm text-accent">{i + 1}</span>{part.title}</h2>
            <p className="mt-0.5 font-sans text-sm text-ink-secondary">{part.point}</p>
            <ul className="mt-3 grid gap-x-6 border-t border-hairline sm:grid-cols-2">
              {part.moduleIds.map((id) => {
                const node = getModuleById(id);
                if (!node) return null;
                const ok = done(snapshot.progress, id);
                const seen = (snapshot.progress[id]?.mastery ?? 'unseen') !== 'unseen';
                return (
                  <li key={id} className="border-b border-hairline">
                    <Link href={`/learn/${id}`} className="group flex items-center gap-3 py-2.5 font-sans text-sm text-ink-secondary hover:text-ink">
                      <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${ok ? 'border-ok bg-ok text-canvas' : seen ? 'border-warn' : 'border-strong'}`} role="img" aria-label={ok ? 'Solid' : seen ? 'Needs review' : 'Not started'}>
                        {ok && <Check className="h-3 w-3" aria-hidden />}
                      </span>
                      <span className="group-hover:text-accent">{node.title}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ol>
    </div>
  );
}
