'use client';

import type { LevelBar } from '@/content/types';
import { Award } from 'lucide-react';
import { useState } from 'react';

export interface LevelRubricTabsProps {
  expectations: Record<LevelBar, string[]>;
  defaultLevel?: LevelBar;
  activeLevel?: LevelBar;
  onChange?: (level: LevelBar) => void;
}

const LEVELS: Array<{ id: LevelBar; label: string; tag: string }> = [
  { id: 'mid', label: 'Mid-level', tag: 'L4 / E4' },
  { id: 'senior', label: 'Senior', tag: 'L5 / E5' },
  { id: 'staff', label: 'Staff+', tag: 'L6+ / E6+' },
];

export function LevelRubricTabs({
  expectations,
  defaultLevel = 'senior',
  activeLevel,
  onChange,
}: LevelRubricTabsProps) {
  const [internalLevel, setInternalLevel] = useState<LevelBar>(defaultLevel);
  const current = activeLevel ?? internalLevel;

  const handleSelect = (level: LevelBar) => {
    setInternalLevel(level);
    onChange?.(level);
  };

  const items = expectations[current] ?? [];

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0f131b] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-300 uppercase">
          <Award className="h-4 w-4 text-cyan-400" />
          <span>Calibrated Interview Expectations</span>
        </div>
        <div className="flex rounded-lg border border-slate-800 bg-[#090b10] p-0.5">
          {LEVELS.map((lvl) => {
            const active = current === lvl.id;
            return (
              <button
                key={lvl.id}
                type="button"
                onClick={() => handleSelect(lvl.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                  active
                    ? 'bg-cyan-500/20 text-cyan-200 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <span>{lvl.label}</span>
                <span className="ml-1 hidden text-[10px] text-slate-400 sm:inline">
                  ({lvl.tag})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <ul className="space-y-2">
        {items.map((point) => (
          <li
            key={point}
            className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-300"
          >
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
            <span>{point}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
