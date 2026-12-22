'use client';

import { z } from 'zod';
import { checkProps } from '../checkProps';
import { VisualFrame } from '../VisualFrame';
import { SceneRunner, type SceneDef, type Values } from './define';
import * as distributed from './distributed';
import * as storage from './storage';

const SCENES = { ...storage, ...distributed } satisfies Record<string, SceneDef>;
export const SCENE_IDS = Object.keys(SCENES) as Array<keyof typeof SCENES>;

const Concept3DSchema = z
  .object({ scene: z.enum(SCENE_IDS as [string, ...string[]]), set: z.record(z.string(), z.unknown()).optional() })
  .superRefine((p, ctx) => {
    const known = SCENES[p.scene as keyof typeof SCENES].controls.map((c) => c.id);
    for (const k of Object.keys(p.set ?? {})) {
      if (!known.includes(k)) ctx.addIssue({ code: 'custom', message: `use only ${known.join(', ')}`, path: ['set', k] });
    }
  });

/** One of the shared 3D concept models, with live controls. `set` changes the starting values. */
export function Concept3D({
  scene,
  set,
  title,
  caption,
  height,
}: {
  scene: keyof typeof SCENES;
  set?: Values;
  title?: string;
  caption?: string;
  height?: number;
}) {
  checkProps('Concept3D', Concept3DSchema, { scene, set });
  return (
    <VisualFrame title={title} caption={caption} stage>
      <SceneRunner def={SCENES[scene]} set={set} height={height} />
    </VisualFrame>
  );
}
