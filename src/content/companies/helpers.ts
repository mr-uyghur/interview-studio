import type {
  CuratedModuleRef,
  GuidePlaybook,
  LevelBar,
  LoopStage,
  TrackId,
} from '../types';

export interface CompanyBase {
  company: string;
  asOf: string;
  calibrationStatus: 'verified' | 'general';
  sources: string[];
  behavioralRubric: { framework: string; keySignals: string[] };
  trackVariants?: Array<{ name: string; description: string }>;
  sharedModules: CuratedModuleRef[];
}

export interface LevelDelta {
  slug: string;
  level: string;
  defaultLevelBar: LevelBar;
  summary: string;
  roundFocus: string[];
  loopStages: LoopStage[];
  priorityTracks: TrackId[];
  levelModules: CuratedModuleRef[];
  behavioralOverrides?: { framework: string; keySignals: string[] };
  trackVariants?: Array<{ name: string; description: string }>;
  extraSources?: string[];
}

/**
 * Merges company-wide base metadata and curated core modules with level-specific
 * loop stages, expectations, and problem selections. Level modules take precedence
 * when the same moduleId appears in both sharedModules and levelModules.
 */
export function buildCompanyGuide(
  base: CompanyBase,
  delta: LevelDelta
): GuidePlaybook {
  const byModuleId = new Map<string, CuratedModuleRef>();
  for (const ref of delta.levelModules) {
    byModuleId.set(ref.moduleId, ref);
  }
  for (const ref of base.sharedModules) {
    if (!byModuleId.has(ref.moduleId)) {
      byModuleId.set(ref.moduleId, ref);
    }
  }

  const sourceUrl = `https://www.hellointerview.com/guides/${delta.slug}`;
  const sources = Array.from(
    new Set([sourceUrl, ...base.sources, ...(delta.extraSources ?? [])])
  );

  return {
    slug: delta.slug,
    company: base.company,
    level: delta.level,
    title: `${base.company} — ${delta.level}`,
    defaultLevelBar: delta.defaultLevelBar,
    summary: delta.summary,
    calibrationStatus: base.calibrationStatus,
    asOf: base.asOf,
    sources,
    roundFocus: delta.roundFocus,
    loopStages: delta.loopStages,
    behavioralRubric: delta.behavioralOverrides ?? base.behavioralRubric,
    ...(delta.trackVariants ?? base.trackVariants
      ? { trackVariants: delta.trackVariants ?? base.trackVariants }
      : {}),
    curatedModules: Array.from(byModuleId.values()),
    priorityTracks: delta.priorityTracks,
    sourceUrl,
  };
}
