'use client';

import dynamic from 'next/dynamic';
import type { ReactNode } from 'react';

const StageCanvasInner = dynamic(
  () => import('./StageCanvasInner').then((mod) => mod.StageCanvasInner),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-stage-bg text-xs text-stage-ink/70">
        Initializing 3D simulation viewport...
      </div>
    ),
  }
);

export interface StageCanvasProps {
  children: ReactNode;
  animate?: boolean;
  cameraPosition?: [number, number, number];
  cameraTarget?: [number, number, number];
  fov?: number;
  className?: string;
  overlay?: ReactNode;
}

export function StageCanvas({
  children,
  animate = false,
  cameraPosition = [0, 7.6, 10.2],
  cameraTarget = [0, 0.3, 0],
  fov,
  className = '',
  overlay,
}: StageCanvasProps) {
  return (
    <div
      className={`relative h-full w-full overflow-hidden bg-stage-bg ${className}`}
    >
      <StageCanvasInner
        animate={animate}
        cameraPosition={cameraPosition}
        cameraTarget={cameraTarget}
        fov={fov}
      >
        {children}
      </StageCanvasInner>
      {overlay ? (
        <div className="pointer-events-none absolute inset-0">{overlay}</div>
      ) : null}
    </div>
  );
}
