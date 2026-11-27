import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

/**
 * Contract C — props every stage plugin component receives from
 * InlineStageSlot (or any other host).
 */
export interface StagePluginProps {
  activePresetId?: string;
  cinemaMode?: boolean;
  onToggleCinema?: () => void;
}

export type StageComponent = ComponentType<StagePluginProps>;

export interface StageRegistryEntry {
  /** '3d' stages are framed in the dark "Slate Observatory"; '2d' in a clean card. */
  modality: '2d' | '3d';
  /** Dynamic import returning the stage component as the default export. */
  load: () => Promise<{ default: StageComponent }>;
}

/**
 * Stage plugin registry. Keyed by `stagePluginId` (lesson frontmatter or an
 * explicit `<InlineStageSlot stagePluginId=…>`). The sim-sandbox owner adds
 * entries here, e.g.:
 *
 *   'consistent-hash-ring': {
 *     modality: '3d',
 *     load: () => import('@/simulations/stages/ConsistentHashStage'),
 *   },
 *
 * Entries MUST be lazy (`import()`), so no stage code ships on pages that do
 * not render one.
 */
export const STAGE_REGISTRY: Record<string, StageRegistryEntry> = {
  'consistent-hashing': {
    modality: '3d',
    load: () => import('@/content/stages/consistent-hashing.stage'),
  },
  ticketmaster: {
    modality: '2d',
    load: () => import('@/content/stages/ticketmaster.stage'),
  },
};

const lazyCache = new Map<string, LazyExoticComponent<StageComponent>>();

export function hasStagePlugin(id: string | undefined): id is string {
  return !!id && Object.prototype.hasOwnProperty.call(STAGE_REGISTRY, id);
}

export function getStageModality(id: string): '2d' | '3d' | undefined {
  return hasStagePlugin(id) ? STAGE_REGISTRY[id].modality : undefined;
}

/**
 * Returns a React.lazy component for the plugin (memoized so identity is
 * stable across renders), or `null` if the id is unknown.
 */
export function loadStageComponent(
  id: string
): LazyExoticComponent<StageComponent> | null {
  if (!hasStagePlugin(id)) return null;
  let cached = lazyCache.get(id);
  if (!cached) {
    cached = lazy(STAGE_REGISTRY[id].load);
    lazyCache.set(id, cached);
  }
  return cached;
}
