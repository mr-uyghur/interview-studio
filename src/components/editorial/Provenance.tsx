'use client';

import { BadgeCheck, CircleDashed } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { LessonFrontmatter } from '@/content/types';

type Data = NonNullable<LessonFrontmatter['provenance']>;

const SUMMARY: Record<Data['status'], string> = {
  confirmed: 'Checked against Hello Interview',
  partial: 'Partly checked against Hello Interview',
  unconfirmed: 'Not confirmed against Hello Interview',
};

/** States how far a lesson was checked against the source, and what could not be. */
export function Provenance({ data }: { data?: Data }) {
  const [open, setOpen] = useState(false);
  if (!data) return null;
  const ok = data.status === 'confirmed' && data.unconfirmed.length === 0;
  const Icon = ok ? BadgeCheck : CircleDashed;
  const n = data.unconfirmed.length;
  return (
    <div className="mt-3 font-sans text-xs text-ink-muted">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} disabled={n === 0} className="inline-flex items-center gap-1.5 text-left enabled:hover:text-ink">
        <Icon className={`h-3.5 w-3.5 shrink-0 ${ok ? 'text-ok' : 'text-warn'}`} aria-hidden />
        <span>
          {SUMMARY[data.status]}
          {n > 0 && <span className="underline decoration-dotted underline-offset-2"> · {n} {n === 1 ? 'point' : 'points'} unconfirmed</span>}
        </span>
      </button>
      {open && (
        <ul className="mt-2 space-y-1.5 border-l-2 border-warn/50 pl-3 leading-relaxed">
          {data.unconfirmed.map((u) => (
            <li key={u}>{u}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Inline mark for one claim that could not be confirmed from the source. */
export function Unconfirmed({ children }: { children?: ReactNode }) {
  return (
    <span title="Not confirmed from the source" className="border-b border-dashed border-warn">
      {children}
      <sup className="ml-0.5 font-sans text-[0.65em] font-semibold text-warn">unconfirmed</sup>
    </span>
  );
}
