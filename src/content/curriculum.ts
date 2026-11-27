import rawManifest from './curriculum.json';
import type {
  CurriculumManifest,
  CurriculumNode,
  GuidePlaybook,
  PracticeSurface,
  TrackId,
  TrackSummary,
} from './types';

/**
 * Compatibility shim: until curriculum.json is regenerated with GuidePlaybook
 * V2 fields (Contract B), older guide records are read through this
 * normalizer so consumers can safely rely on the V2 shape.
 */
type LegacyGuide = Omit<
  GuidePlaybook,
  'calibrationStatus' | 'asOf' | 'sources' | 'loopStages' | 'curatedModules'
> &
  Partial<
    Pick<
      GuidePlaybook,
      | 'calibrationStatus'
      | 'asOf'
      | 'sources'
      | 'loopStages'
      | 'curatedModules'
      | 'behavioralRubric'
      | 'trackVariants'
    >
  >;

export function normalizeGuide(guide: LegacyGuide): GuidePlaybook {
  return {
    ...guide,
    calibrationStatus: guide.calibrationStatus ?? 'general',
    asOf: guide.asOf ?? '',
    sources: guide.sources ?? (guide.sourceUrl ? [guide.sourceUrl] : []),
    loopStages: guide.loopStages ?? [],
    curatedModules: guide.curatedModules ?? [],
  };
}

const rawGuides = (rawManifest as unknown as { guides: LegacyGuide[] }).guides;
const normalizedGuides: GuidePlaybook[] = rawGuides.map(normalizeGuide);

export const curriculumManifest: CurriculumManifest = {
  ...(rawManifest as unknown as CurriculumManifest),
  guides: normalizedGuides,
};

export const allTracks: TrackSummary[] = curriculumManifest.tracks;
export const allModules: CurriculumNode[] = curriculumManifest.modules;
export const allGuides: GuidePlaybook[] = normalizedGuides;
export const practiceSurfaces: PracticeSurface[] = curriculumManifest.practiceSurfaces;

const moduleByIdMap = new Map<string, CurriculumNode>(
  allModules.map((mod) => [mod.id, mod])
);

const guideBySlugMap = new Map<string, GuidePlaybook>(
  allGuides.map((guide) => [guide.slug, guide])
);

export function getModuleById(id: string): CurriculumNode | undefined {
  return moduleByIdMap.get(id);
}

export function getModulesByTrack(track: TrackId): CurriculumNode[] {
  return allModules.filter((mod) => mod.track === track);
}

export function getGuideBySlug(slug: string): GuidePlaybook | undefined {
  return guideBySlugMap.get(slug);
}

export function getTrackSummary(track: TrackId): TrackSummary | undefined {
  return allTracks.find((t) => t.id === track);
}

/** Modules a guide curates, resolved against the manifest (unknown ids dropped). */
export function getCuratedModules(
  guide: GuidePlaybook
): Array<{ ref: GuidePlaybook['curatedModules'][number]; node: CurriculumNode }> {
  const out: Array<{ ref: GuidePlaybook['curatedModules'][number]; node: CurriculumNode }> = [];
  for (const ref of guide.curatedModules) {
    const node = moduleByIdMap.get(ref.moduleId);
    if (node) out.push({ ref, node });
  }
  return out;
}
