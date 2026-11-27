'use client';

import type { MasteryLevel } from '@/content/types';

export const MASTERY_META: Record<
  MasteryLevel,
  {
    label: string;
    shortLabel: string;
    dotClass: string;
    pillClass: string;
  }
> = {
  unseen: {
    label: 'Unseen',
    shortLabel: 'Unseen',
    dotClass: 'bg-strong',
    pillClass: 'bg-subtle text-ink-muted',
  },
  shaky: {
    label: 'Needs Review',
    shortLabel: 'Needs Review',
    dotClass: 'bg-bad',
    pillClass: 'bg-bad/10 text-bad',
  },
  solid: {
    label: 'Solid',
    shortLabel: 'Solid',
    dotClass: 'bg-lens',
    pillClass: 'bg-lens-soft text-lens',
  },
  'interview-ready': {
    label: 'Interview-Ready',
    shortLabel: 'Ready',
    dotClass: 'bg-ok',
    pillClass: 'bg-accent-soft text-ok',
  },
};

export interface MasteryChipProps {
  mastery: MasteryLevel;
  onClick?: () => void;
  title?: string;
  className?: string;
}

export function MasteryChip({
  mastery,
  onClick,
  title,
  className = '',
}: MasteryChipProps) {
  const meta = MASTERY_META[mastery] ?? MASTERY_META.unseen;
  const classes = `inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${meta.pillClass} ${
    onClick ? 'cursor-pointer hover:opacity-85' : ''
  } ${className}`;

  if (onClick) {
    return (
      <button type="button" onClick={onClick} title={title} className={classes}>
        <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} aria-hidden />
        <span>{meta.label}</span>
      </button>
    );
  }

  return (
    <span title={title} className={classes}>
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} aria-hidden />
      <span>{meta.label}</span>
    </span>
  );
}
