import { CODING_SPEC_LOADERS } from './registry.generated';
import type { CodingSpec } from './types';

export { CODING_SPEC_LOADERS };

export function hasCodingSpec(id: string): boolean {
  return Object.prototype.hasOwnProperty.call(CODING_SPEC_LOADERS, id);
}

/**
 * Dynamically imports a single CodingSpec by module ID so non-coding routes
 * bundle 0 KB of coding specs and starter files.
 */
export async function loadCodingSpec(id: string): Promise<CodingSpec | undefined> {
  if (!hasCodingSpec(id)) return undefined;
  return (await CODING_SPEC_LOADERS[id]()).default;
}

/** The spec without its animation, which holds functions and cannot cross from server to client. */
export async function loadCodingSpecForPage(id: string): Promise<CodingSpec | undefined> {
  const spec = await loadCodingSpec(id);
  if (!spec) return undefined;
  const { trace: _trace, ...plain } = spec;
  return plain;
}
