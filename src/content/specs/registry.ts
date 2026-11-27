import type { CodingSpec } from './types';

type SpecLoader = () => Promise<{ default: CodingSpec }>;

export const CODING_SPEC_LOADERS: Record<string, SpecLoader> = {
  'code/two-pointers/overview': () => import('./code/two-pointers/overview'),
  'code/two-pointers/two-sum': () => import('./code/two-pointers/two-sum'),
  'code/two-pointers/container-with-most-water': () =>
    import('./code/two-pointers/container-with-most-water'),
  'code/two-pointers/3-sum': () => import('./code/two-pointers/3-sum'),
  'code/two-pointers/valid-triangle-number': () =>
    import('./code/two-pointers/valid-triangle-number'),
  'code/two-pointers/move-zeroes': () => import('./code/two-pointers/move-zeroes'),
  'code/two-pointers/sort-colors': () => import('./code/two-pointers/sort-colors'),
  'code/two-pointers/trapping-rain-water': () =>
    import('./code/two-pointers/trapping-rain-water'),
};

export function hasCodingSpec(id: string): boolean {
  return Object.prototype.hasOwnProperty.call(CODING_SPEC_LOADERS, id);
}

/**
 * Dynamically imports a single CodingSpec by module ID so non-coding routes
 * bundle 0 KB of coding specs and starter files.
 */
export async function loadCodingSpec(id: string): Promise<CodingSpec | undefined> {
  const loader = CODING_SPEC_LOADERS[id];
  if (!loader) return undefined;
  const mod = await loader();
  return mod.default;
}
