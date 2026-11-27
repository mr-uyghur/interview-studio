'use client';

import { OrbitControls } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import {
  Component,
  type ErrorInfo,
  type ReactNode,
  useEffect,
  useRef,
} from 'react';

export interface StageCanvasInnerProps {
  children: ReactNode;
  animate?: boolean;
  cameraPosition?: [number, number, number];
  cameraTarget?: [number, number, number];
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class WebGLErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.warn('WebGL StageCanvas fallback triggered:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-stage-bg p-6 text-center text-xs text-stage-ink/75">
          <div>
            <div className="font-semibold text-stage-ink">
              3D WebGL viewport unavailable in this browser context
            </div>
            <div className="mt-1">
              Live telemetry and math simulations remain fully active.
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function CameraController({
  cameraPosition,
  cameraTarget,
}: {
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
}) {
  const { camera, invalidate } = useThree();
  const lastKey = useRef('');

  useEffect(() => {
    const key = `${cameraPosition.join(',')}|${cameraTarget.join(',')}`;
    if (key !== lastKey.current) {
      lastKey.current = key;
      camera.position.set(...cameraPosition);
      camera.lookAt(...cameraTarget);
      invalidate();
    }
  }, [camera, cameraPosition, cameraTarget, invalidate]);

  return (
    <OrbitControls
      makeDefault
      enableDamping
      dampingFactor={0.08}
      target={cameraTarget}
      minDistance={4}
      maxDistance={20}
      maxPolarAngle={Math.PI / 2 - 0.04}
      onChange={() => invalidate()}
    />
  );
}

export function StageCanvasInner({
  children,
  animate = false,
  cameraPosition = [0, 7.6, 10.2],
  cameraTarget = [0, 0.3, 0],
}: StageCanvasInnerProps) {
  return (
    <WebGLErrorBoundary>
      <Canvas
        dpr={[1, 2]}
        frameloop={animate ? 'always' : 'demand'}
        camera={{
          position: cameraPosition,
          fov: 40,
          near: 0.1,
          far: 80,
        }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        className="h-full w-full"
      >
        <color attach="background" args={['#141923']} />
        <fog attach="fog" args={['#141923', 16, 34]} />

        <ambientLight intensity={0.6} />
        <directionalLight
          position={[8, 12, 6]}
          intensity={1.15}
          color="#e2e8f0"
        />
        <pointLight position={[-6, 5, -6]} intensity={0.65} color="#2dd4bf" />
        <pointLight position={[6, 4, 6]} intensity={0.45} color="#38bdf8" />

        <gridHelper
          args={[22, 22, '#252E3D', '#1B2230']}
          position={[0, -0.05, 0]}
        />

        <CameraController
          cameraPosition={cameraPosition}
          cameraTarget={cameraTarget}
        />

        {children}
      </Canvas>
    </WebGLErrorBoundary>
  );
}
