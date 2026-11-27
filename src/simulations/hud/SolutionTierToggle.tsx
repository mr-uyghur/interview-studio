'use client';

import type { DeepDiveTier } from '@/content/types';
import { Lock } from 'lucide-react';

export interface TierDescriptor {
  title: string;
  subtitle: string;
}

export interface SolutionTierToggleProps {
  value: DeepDiveTier;
  onChange: (tier: DeepDiveTier) => void;
  label?: string;
  descriptions?: Partial<Record<DeepDiveTier, TierDescriptor>>;
  locked?: boolean;
  lockedHint?: string;
}

const DEFAULT_DESCRIPTIONS: Record<DeepDiveTier, TierDescriptor> = {
  bad: {
    title: 'Naive / Breaks at Scale',
    subtitle: 'Single-point bottlenecks, unbounded lock hold, or full scans.',
  },
  good: {
    title: 'Production Viable',
    subtitle: 'Solves primary bottleneck with small race/staleness tradeoffs.',
  },
  great: {
    title: 'Staff-Bar Architecture',
    subtitle: 'Bounded queues, fast in-memory coordination, zero oversell.',
  },
};

const TIER_STYLES: Record<
  DeepDiveTier,
  { active: string; badge: string; label: string }
> = {
  bad: {
    active: 'border-rose-500/60 bg-rose-500/15 text-rose-200 shadow-sm',
    badge: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    label: 'Bad',
  },
  good: {
    active: 'border-amber-500/60 bg-amber-500/15 text-amber-200 shadow-sm',
    badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    label: 'Good',
  },
  great: {
    active: 'border-emerald-500/60 bg-emerald-500/15 text-emerald-200 shadow-sm',
    badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    label: 'Great',
  },
};

const TIER_ORDER: DeepDiveTier[] = ['bad', 'good', 'great'];

export function SolutionTierToggle({
  value,
  onChange,
  label = 'Architecture Tier',
  descriptions,
  locked = false,
  lockedHint = 'Answer the checkpoint above to unlock tier upgrades',
}: SolutionTierToggleProps) {
  const activeDesc =
    descriptions?.[value] ?? DEFAULT_DESCRIPTIONS[value];

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0f131b] p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
          {label}
        </span>
        <span
          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${TIER_STYLES[value].badge}`}
        >
          {TIER_STYLES[value].label} Solution
        </span>
      </div>

      <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-[#090b10] p-1">
        {TIER_ORDER.map((tier) => {
          const isActive = value === tier;
          const isDisabled = locked && tier !== value;
          return (
            <button
              key={tier}
              type="button"
              disabled={isDisabled}
              onClick={() => onChange(tier)}
              className={`flex items-center justify-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-semibold transition ${
                isActive
                  ? TIER_STYLES[tier].active
                  : isDisabled
                    ? 'cursor-not-allowed border-transparent text-slate-600'
                    : 'border-transparent text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
              }`}
            >
              {isDisabled ? <Lock className="h-3 w-3" /> : null}
              <span>{TIER_STYLES[tier].label}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-2.5 text-xs">
        <div className="font-semibold text-slate-200">{activeDesc.title}</div>
        <div className="mt-0.5 leading-relaxed text-slate-400">
          {locked ? lockedHint : activeDesc.subtitle}
        </div>
      </div>
    </div>
  );
}
