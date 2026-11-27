'use client';

import type { HashRingResult } from '@/simulations/math/consistentHash';
import { QuadraticBezierLine } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from 'react';
import * as THREE from 'three';

const RING_RADIUS = 3.05;
const TOWER_RADIUS = 3.62;
const MAX_VNODES = 1024;

const NODE_PALETTE = [
  '#2dd4bf', // teal
  '#38bdf8', // sky
  '#a78bfa', // violet
  '#f59e0b', // amber
  '#34d399', // emerald
  '#f472b6', // pink
  '#60a5fa', // blue
  '#818cf8', // indigo
];

export interface ConsistentHashRing3DProps {
  ring: HashRingResult;
  onToggleNode?: (nodeId: string) => void;
  hotKeyFactor?: number;
  showVnodes?: boolean;
  /** Optional ref map of plain DOM overlay pills positioned in screen space outside <Canvas>. */
  labelElementsRef?: MutableRefObject<Record<string, HTMLDivElement | null>>;
}

function angleToXZ(angleRad: number, radius: number): [number, number] {
  return [Math.cos(angleRad) * radius, Math.sin(angleRad) * radius];
}

function getTowerHeight(alive: boolean, loadPct: number): number {
  return alive ? Math.max(0.35, (loadPct / 100) * 4.4 + 0.3) : 0.14;
}

export function ConsistentHashRing3D({
  ring,
  onToggleNode,
  hotKeyFactor = 0,
  showVnodes = true,
  labelElementsRef,
}: ConsistentHashRing3DProps) {
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const vnodeMeshRef = useRef<THREE.InstancedMesh>(null);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const controls = useThree((s) => s.controls);
  const invalidate = useThree((s) => s.invalidate);

  const nodeColorMap = useMemo(() => {
    const map = new Map<string, string>();
    ring.nodeStats.forEach((stat, idx) => {
      map.set(stat.nodeId, NODE_PALETTE[idx % NODE_PALETTE.length]);
    });
    return map;
  }, [ring.nodeStats]);

  // Project tower label positions into the external DOM overlay (avoids drei <Html> portal unmount bug in React 19).
  const projectLabels = useCallback(() => {
    const map = labelElementsRef?.current;
    if (!map || size.width <= 0 || size.height <= 0) return;

    camera.updateMatrixWorld();
    const vec = new THREE.Vector3();

    for (const stat of ring.nodeStats) {
      const el = map[stat.nodeId];
      if (!el) continue;

      const [tx, tz] = angleToXZ(stat.primaryAngleRad, TOWER_RADIUS);
      const towerHeight = getTowerHeight(stat.alive, stat.loadPct);
      vec.set(tx, towerHeight + 0.44, tz);
      vec.project(camera);

      const inFront = vec.z >= -1 && vec.z <= 1;
      if (!inFront) {
        el.style.opacity = '0';
        continue;
      }

      const rawX = (vec.x * 0.5 + 0.5) * size.width;
      const rawY = (-vec.y * 0.5 + 0.5) * size.height;
      const px = Math.min(size.width - 48, Math.max(48, rawX));
      const py = Math.min(size.height - 16, Math.max(16, rawY));

      el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%)`;
      el.style.opacity = '1';
    }
  }, [camera, labelElementsRef, ring.nodeStats, size.height, size.width]);

  useEffect(() => {
    projectLabels();
    const raf = requestAnimationFrame(projectLabels);
    return () => cancelAnimationFrame(raf);
  }, [projectLabels]);

  useEffect(() => {
    if (!controls || typeof (controls as { addEventListener?: unknown }).addEventListener !== 'function') {
      return;
    }
    const ctrl = controls as unknown as {
      addEventListener: (event: string, fn: () => void) => void;
      removeEventListener: (event: string, fn: () => void) => void;
    };
    ctrl.addEventListener('change', projectLabels);
    return () => {
      ctrl.removeEventListener('change', projectLabels);
    };
  }, [controls, projectLabels]);

  // Reuse a single pre-allocated InstancedMesh buffer and adjust mesh.count dynamically.
  useEffect(() => {
    const mesh = vnodeMeshRef.current;
    if (!mesh) return;

    const count = showVnodes ? Math.min(ring.vnodes.length, MAX_VNODES) : 0;
    mesh.count = count;

    if (count > 0) {
      const dummy = new THREE.Object3D();
      const color = new THREE.Color();
      const scale = count > 200 ? 0.72 : 1.0;

      for (let idx = 0; idx < count; idx++) {
        const vnode = ring.vnodes[idx];
        const [x, z] = angleToXZ(vnode.angleRad, RING_RADIUS);
        dummy.position.set(x, 0.08, z);
        dummy.rotation.set(0, -vnode.angleRad, 0);
        dummy.scale.set(scale, scale, scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(idx, dummy.matrix);

        color.set(nodeColorMap.get(vnode.nodeId) ?? '#2dd4bf');
        mesh.setColorAt(idx, color);
      }

      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }

    invalidate();
  }, [ring.vnodes, nodeColorMap, showVnodes, invalidate]);

  useEffect(() => {
    invalidate();
  }, [ring, hotKeyFactor, hoveredNodeId, invalidate]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.style.cursor = hoveredNodeId ? 'pointer' : 'auto';
    }
    return () => {
      if (typeof document !== 'undefined') {
        document.body.style.cursor = 'auto';
      }
    };
  }, [hoveredNodeId]);

  const maxLoadThreshold = Math.max(
    36,
    100 / Math.max(1, ring.aliveNodeIds.length) + 14
  );

  return (
    <group>
      {/* Primary Hash Ring Torus [0 .. 2^32 - 1] */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[RING_RADIUS, 0.045, 20, 128]} />
        <meshStandardMaterial
          color="#252E3D"
          emissive="#0F766E"
          emissiveIntensity={0.55}
          roughness={0.3}
          metalness={0.6}
        />
      </mesh>

      {/* Inner subtle reference ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
        <torusGeometry args={[RING_RADIUS - 0.35, 0.012, 12, 96]} />
        <meshBasicMaterial color="#252E3D" transparent opacity={0.65} />
      </mesh>

      {/* Static Central Router Origin Marker */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.14, 0.24, 32]} />
        <meshBasicMaterial
          color={hotKeyFactor > 0.25 ? '#f59e0b' : '#2dd4bf'}
          transparent
          opacity={0.75}
        />
      </mesh>

      {/* Virtual Node Markers (fixed max buffer, count updated dynamically) */}
      <instancedMesh
        ref={vnodeMeshRef}
        args={[undefined, undefined, MAX_VNODES]}
        visible={showVnodes && ring.vnodes.length > 0}
        frustumCulled={false}
      >
        <boxGeometry args={[0.09, 0.14, 0.09]} />
        <meshStandardMaterial
          roughness={0.25}
          metalness={0.45}
          emissive="#ffffff"
          emissiveIntensity={0.18}
        />
      </instancedMesh>

      {/* Physical Server QPS Load Towers (Click to Kill / Revive) */}
      {ring.nodeStats.map((stat) => {
        const [tx, tz] = angleToXZ(stat.primaryAngleRad, TOWER_RADIUS);
        const [rx, rz] = angleToXZ(stat.primaryAngleRad, RING_RADIUS);
        const baseColor = nodeColorMap.get(stat.nodeId) ?? '#2dd4bf';
        const isHot = stat.alive && stat.loadPct > maxLoadThreshold;
        const isWarm =
          stat.alive && !isHot && stat.loadPct > maxLoadThreshold * 0.78;
        const towerColor = !stat.alive
          ? '#475569'
          : isHot
            ? '#fb7185'
            : isWarm
              ? '#fbbf24'
              : baseColor;

        const towerHeight = getTowerHeight(stat.alive, stat.loadPct);
        const isHovered = hoveredNodeId === stat.nodeId;

        return (
          <group key={stat.nodeId}>
            <QuadraticBezierLine
              start={[rx, 0.05, rz]}
              end={[tx, 0.05, tz]}
              mid={[(rx + tx) / 2, 0.1, (rz + tz) / 2]}
              color={stat.alive ? baseColor : '#475569'}
              lineWidth={1.2}
              transparent
              opacity={stat.alive ? 0.55 : 0.25}
            />

            <mesh
              position={[tx, 0.02, tz]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <ringGeometry args={[0.26, 0.34, 24]} />
              <meshBasicMaterial
                color={stat.alive ? towerColor : '#fb7185'}
                transparent
                opacity={stat.alive ? 0.65 : 0.75}
              />
            </mesh>

            <mesh
              position={[tx, towerHeight / 2, tz]}
              scale={isHovered ? [1.14, 1, 1.14] : [1, 1, 1]}
              onClick={(e) => {
                e.stopPropagation();
                onToggleNode?.(stat.nodeId);
                invalidate();
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredNodeId(stat.nodeId);
                invalidate();
              }}
              onPointerOut={() => {
                setHoveredNodeId(null);
                invalidate();
              }}
            >
              <cylinderGeometry args={[0.21, 0.25, towerHeight, 16]} />
              <meshStandardMaterial
                color={towerColor}
                emissive={towerColor}
                emissiveIntensity={
                  !stat.alive ? 0.05 : isHot ? 0.7 : isHovered ? 0.55 : 0.3
                }
                roughness={0.25}
                metalness={0.45}
                transparent
                opacity={stat.alive ? 0.92 : 0.45}
              />
            </mesh>
          </group>
        );
      })}

      {/* Hot-Key Traffic Beams */}
      {hotKeyFactor > 0
        ? ring.hotKeyTargets.map((target) => {
            const [hx, hz] = angleToXZ(target.angleRad, RING_RADIUS);
            return (
              <group key={target.saltKey}>
                <QuadraticBezierLine
                  start={[0, 0.14, 0]}
                  end={[hx, 0.16, hz]}
                  mid={[hx * 0.45, 1.35, hz * 0.45]}
                  color={ring.hotKeyTargets.length === 1 ? '#fb7185' : '#fbbf24'}
                  lineWidth={ring.hotKeyTargets.length === 1 ? 2.6 : 1.7}
                  transparent
                  opacity={0.85}
                />
                <mesh position={[hx, 0.18, hz]}>
                  <sphereGeometry args={[0.1, 14, 14]} />
                  <meshStandardMaterial
                    color="#fb7185"
                    emissive="#be123c"
                    emissiveIntensity={1.0}
                  />
                </mesh>
              </group>
            );
          })
        : null}
    </group>
  );
}
