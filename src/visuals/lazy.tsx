'use client';

import dynamic from 'next/dynamic';

/** WebGL visuals load on demand, so text-only pages never download three.js. */
const Loading = () => (
  <div className="visual-wide my-8 flex h-[480px] items-center justify-center rounded-xl border border-hairline bg-surface font-sans text-sm text-ink-muted">
    Loading 3D scene…
  </div>
);

export const ArchFlow = dynamic(() => import('./arch/ArchFlow').then((m) => m.ArchFlow), { loading: Loading });
export const Concept3D = dynamic(() => import('./scenes/Concept3D').then((m) => m.Concept3D), { loading: Loading });
