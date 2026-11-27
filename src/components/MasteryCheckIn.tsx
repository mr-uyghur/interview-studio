'use client';

import { useState } from 'react';
import { CalendarClock, Check, RotateCcw } from 'lucide-react';
import type { MasteryLevel } from '@/content/types';
import { MasteryChip } from './MasteryChip';

const CHECKIN_OPTIONS: Array<{
  value: Exclude<MasteryLevel, 'unseen'>;
  label: string;
  cadence: string;
  description: string;
}> = [
  {
    value: 'shaky',
    label: 'Needs Review',
    cadence: '+1 day',
    description: 'Revisit tomorrow before it fades.',
  },
  {
    value: 'solid',
    label: 'Solid',
    cadence: '+5 days',
    description: 'Comfortable with core tradeoffs.',
  },
  {
    value: 'interview-ready',
    label: 'Interview-Ready',
    cadence: '+14 days',
    description: 'Can defend edge cases under time pressure.',
  },
];

export interface MasteryCheckInProps {
  mastery: MasteryLevel;
  nextReviewAt?: string | null;
  onSaveProgress: (mastery: MasteryLevel, confidence: number) => Promise<void>;
}

export function MasteryCheckIn({
  mastery,
  nextReviewAt,
  onSaveProgress,
}: MasteryCheckInProps) {
  const [saving, setSaving] = useState(false);

  const handleSelect = async (next: MasteryLevel) => {
    if (saving) return;
    setSaving(true);
    try {
      await onSaveProgress(next, 3);
    } finally {
      setSaving(false);
    }
  };

  const formattedNextReview = nextReviewAt
    ? new Date(nextReviewAt).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      })
    : null;

  return (
    <section
      id="mastery-checkin"
      aria-labelledby="mastery-checkin-heading"
      className="scroll-mt-20 rounded-xl border border-hairline bg-surface p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="mastery-checkin-heading"
            className="font-serif text-xl font-medium tracking-tight text-ink"
          >
            End-of-lesson mastery check-in
          </h2>
          <p className="mt-1 font-sans text-sm leading-relaxed text-ink-secondary">
            Record how cleanly you could walk through this topic in a live interview to schedule spaced repetition.
          </p>
        </div>
        <MasteryChip mastery={mastery} />
      </div>

      <div className="mt-5 grid gap-2.5 sm:grid-cols-3">
        {CHECKIN_OPTIONS.map((opt) => {
          const isSelected = mastery === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              disabled={saving}
              onClick={() => void handleSelect(opt.value)}
              className={`flex flex-col items-start rounded-lg px-4 py-3 text-left transition-colors disabled:opacity-60 ${
                isSelected
                  ? 'bg-accent-soft text-ink'
                  : 'bg-subtle text-ink hover:bg-hairline/70'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
                  {isSelected && <Check className="h-3.5 w-3.5 text-accent" aria-hidden />}
                  {opt.label}
                </span>
                <span className="font-mono text-xs text-ink-muted">{opt.cadence}</span>
              </div>
              <span className="mt-1 text-xs leading-relaxed text-ink-secondary">
                {opt.description}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-3 text-xs text-ink-muted">
        <div className="inline-flex items-center gap-1.5">
          <CalendarClock className="h-3.5 w-3.5" aria-hidden />
          <span>
            {formattedNextReview
              ? `Next scheduled review: ${formattedNextReview}`
              : 'Not scheduled yet — choose a rating above.'}
          </span>
        </div>

        {mastery !== 'unseen' && (
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSelect('unseen')}
            className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted underline-offset-2 hover:text-ink hover:underline disabled:opacity-60"
          >
            <RotateCcw className="h-3 w-3" aria-hidden />
            Reset to Unseen
          </button>
        )}
      </div>
    </section>
  );
}
