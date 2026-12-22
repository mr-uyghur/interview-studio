'use client';

import { useEffect, useState } from 'react';
import { loadCodingSpec } from '@/content/specs/registry';
import type { CodingSpec } from '@/content/specs/types';
import { VisualFrame } from '../VisualFrame';
import { FrameSchema, type Frame } from './types';
import { TracePlayer } from './TracePlayer';
import { VizPlayer } from './VizPlayer';
import { checkProps } from '../checkProps';
import { z } from 'zod';

const StepPlayerSchema = z.object({ frames: z.array(FrameSchema).min(2).max(30) });

/** Hand-written animation: a short list of frames given directly in the lesson. */
export function StepPlayer({
  title,
  caption,
  frames,
}: {
  title?: string;
  caption?: string;
  frames: Frame[];
}) {
  checkProps('StepPlayer', StepPlayerSchema, { frames });
  return (
    <VisualFrame title={title} caption={caption}>
      <VizPlayer frames={frames} />
    </VisualFrame>
  );
}

/** The animation belonging to a coding spec, embedded in any lesson. */
export function AlgoTrace({
  spec: specId,
  preset,
  title,
  caption,
}: {
  spec: string;
  preset?: string | number;
  title?: string;
  caption?: string;
}) {
  const [spec, setSpec] = useState<CodingSpec | null | undefined>(null);
  useEffect(() => {
    let live = true;
    loadCodingSpec(specId).then((s) => live && setSpec(s));
    return () => {
      live = false;
    };
  }, [specId]);
  return (
    <VisualFrame title={title} caption={caption}>
      {spec?.trace ? (
        <TracePlayer trace={spec.trace} preset={preset} />
      ) : (
        <p className="px-5 py-10 text-center font-sans text-sm text-ink-muted">
          {spec === null ? 'Loading animation…' : `No animation found for ${specId}.`}
        </p>
      )}
    </VisualFrame>
  );
}
