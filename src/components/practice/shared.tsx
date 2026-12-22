'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';

export const primaryButton =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2 font-sans text-sm font-semibold text-canvas transition-opacity hover:opacity-90 disabled:opacity-40';
export const quietButton =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-hairline bg-surface px-3.5 py-2 font-sans text-sm font-medium text-ink-secondary transition-colors hover:border-strong hover:text-ink disabled:opacity-40';
export const chip = (on: boolean) =>
  `rounded-lg px-3 py-1.5 font-sans text-sm font-medium transition-colors ${on ? 'bg-accent text-canvas' : 'bg-subtle text-ink-secondary hover:text-ink'}`;

export function PracticeShell({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Link href="/practice" className="inline-flex items-center gap-1.5 font-sans text-sm text-ink-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Practice
      </Link>
      <h1 className="mt-4 font-serif text-3xl font-medium tracking-tight text-ink">{title}</h1>
      <p className="mb-8 mt-2 max-w-2xl font-sans text-base leading-relaxed text-ink-secondary">{intro}</p>
      {children}
    </div>
  );
}

export function clock(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Seconds since `startedAt`, ticking while it is set. */
export function useElapsed(startedAt: number | null): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (startedAt === null) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [startedAt]);
  return startedAt === null ? 0 : Math.max(0, (now - startedAt) / 1000);
}

export function shuffled<T>(list: readonly T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeLocal(key: string, value: unknown): void {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode or full storage: the session still works, it just will not survive a reload.
  }
}
