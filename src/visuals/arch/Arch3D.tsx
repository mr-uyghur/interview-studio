'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Block, C3, Cyl, Glide, Label3, Mat, Rod, Viewport3D, type Vec3 } from '../kit3d';
import { KIND_COLOR, STEP_COLOR, placeEdgeLabels, type ArchEdge, type ArchNode, type ArchStep, type NodeKind } from './types';

const DX = 2.35;
const DZ = 2.15;
const HEIGHT: Partial<Record<NodeKind, number>> = {
  client: 0.75, mobile: 0.95, cdn: 1.1, queue: 0.6, stream: 0.6, db: 1.0, blob: 0.85, cache: 0.6, external: 0.8, model: 1.2,
};

/** Each kind has its own silhouette so the diagram reads without its labels. */
function Shape({ kind, color, glow }: { kind: NodeKind; color: string; glow: number }) {
  const m = { color, glow };
  switch (kind) {
    case 'client':
      return (
        <>
          <Block at={[0, 0.42, 0]} size={[0.95, 0.6, 0.08]} {...m} />
          <Block at={[0, 0.05, 0.16]} size={[0.95, 0.06, 0.45]} {...m} />
        </>
      );
    case 'mobile':
      return <Block at={[0, 0.48, 0]} size={[0.46, 0.92, 0.09]} {...m} />;
    case 'db':
      return (
        <>
          {[0.15, 0.49, 0.83].map((y) => (
            <Cyl key={y} at={[0, y, 0]} r={0.5} h={0.28} {...m} />
          ))}
        </>
      );
    case 'blob':
      return (
        <>
          {[[-0.24, 0.2, -0.2], [0.26, 0.2, -0.2], [0, 0.2, 0.26], [0.02, 0.63, -0.02]].map((p, i) => (
            <Block key={i} at={p as Vec3} size={[0.44, 0.4, 0.42]} {...m} />
          ))}
        </>
      );
    case 'cache':
      return (
        <>
          <Block at={[0, 0.12, 0]} size={[1, 0.2, 0.8]} {...m} />
          {[-0.32, 0, 0.32].map((x) => (
            <Block key={x} at={[x, 0.38, 0]} size={[0.24, 0.3, 0.62]} color={color} glow={glow + 0.15} />
          ))}
        </>
      );
    case 'queue':
      return (
        <>
          {[-0.45, -0.15, 0.15, 0.45].map((x) => (
            <Block key={x} at={[x, 0.27, 0]} size={[0.24, 0.42, 0.5]} {...m} />
          ))}
          <Block at={[0, 0.03, 0]} size={[1.25, 0.06, 0.64]} color={C3.soft} />
        </>
      );
    case 'stream':
      return (
        <>
          {[-0.28, 0, 0.28].map((z) => (
            <mesh key={z} position={[0, 0.22, z]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.12, 0.12, 1.25, 16]} />
              <Mat {...m} />
            </mesh>
          ))}
        </>
      );
    case 'cdn':
      return (
        <>
          <mesh position={[0, 0.55, 0]}>
            <sphereGeometry args={[0.46, 24, 16]} />
            <Mat {...m} />
          </mesh>
          <mesh position={[0, 0.55, 0]} rotation={[Math.PI / 2.6, 0, 0]}>
            <torusGeometry args={[0.66, 0.025, 8, 40]} />
            <Mat color={C3.ink} />
          </mesh>
        </>
      );
    case 'gateway':
    case 'lb':
      return (
        <>
          <Block at={[-0.36, 0.45, 0]} size={[0.2, 0.9, 0.55]} {...m} />
          <Block at={[0.36, 0.45, 0]} size={[0.2, 0.9, 0.55]} {...m} />
          <Block at={[0, 0.95, 0]} size={[0.95, 0.18, 0.55]} {...m} />
        </>
      );
    case 'search':
      return (
        <>
          <Block at={[0, 0.1, 0]} size={[0.9, 0.18, 0.7]} {...m} />
          <mesh position={[0, 0.62, 0]}>
            <torusGeometry args={[0.28, 0.07, 10, 28]} />
            <Mat {...m} />
          </mesh>
          <Rod from={[0.2, 0.42, 0]} to={[0.42, 0.2, 0]} r={0.06} {...m} />
        </>
      );
    case 'coordinator':
      return (
        <>
          {[0, 1, 2].map((i) => (
            <Cyl key={i} at={[Math.cos(i * 2.094) * 0.36, 0.35, Math.sin(i * 2.094) * 0.36]} r={0.2} h={0.68} {...m} />
          ))}
        </>
      );
    case 'scheduler':
      return (
        <>
          <Cyl at={[0, 0.45, 0]} r={0.48} h={0.16} {...m} />
          <Rod from={[0, 0.55, 0]} to={[0, 0.55, -0.34]} r={0.03} color={C3.ink} />
          <Rod from={[0, 0.55, 0]} to={[0.24, 0.55, 0]} r={0.03} color={C3.ink} />
          <Cyl at={[0, 0.18, 0]} r={0.12} h={0.36} {...m} />
        </>
      );
    case 'model':
      return (
        <>
          {[0.18, 0.6, 1.02].map((y, i) => (
            <Block key={y} at={[0, y, 0]} size={[0.95 - i * 0.2, 0.28, 0.8 - i * 0.16]} {...m} />
          ))}
        </>
      );
    case 'worker':
      return (
        <mesh position={[0, 0.42, 0]}>
          <cylinderGeometry args={[0.46, 0.46, 0.8, 6]} />
          <Mat {...m} />
        </mesh>
      );
    case 'notify':
      return (
        <mesh position={[0, 0.45, 0]}>
          <coneGeometry args={[0.48, 0.85, 20]} />
          <Mat {...m} />
        </mesh>
      );
    default:
      return <Block at={[0, 0.42, 0]} size={[0.85, 0.82, 0.7]} {...m} />;
  }
}

function Packet({ from, to, color, text, speed }: { from: Vec3; to: Vec3; color: string; text?: string; speed: number }) {
  const ref = useRef<THREE.Group>(null);
  const trail = useRef<THREE.Mesh>(null);
  const t = useRef(0);
  const curve = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    mid.y += 0.35 + a.distanceTo(b) * 0.12;
    return new THREE.QuadraticBezierCurve3(a, mid, b);
  }, [from, to]);
  const mid = useMemo(() => curve.getPoint(0.5), [curve]);
  useFrame((_, dt) => {
    t.current = (t.current + Math.min(dt, 0.05) * speed) % 1.25;
    const u = Math.min(1, t.current);
    ref.current?.position.copy(curve.getPoint(u));
    trail.current?.position.copy(curve.getPoint(Math.max(0, u - 0.09)));
  });
  return (
    <group userData={{ nofit: true }}>
      <mesh>
        <tubeGeometry args={[curve, 30, 0.022, 8, false]} />
        <Mat color={color} glow={0.5} opacity={0.75} />
      </mesh>
      <group ref={ref}>
        <mesh>
          <sphereGeometry args={[0.15, 18, 14]} />
          <Mat color={color} glow={1.1} />
        </mesh>
      </group>
      <mesh ref={trail}>
        <sphereGeometry args={[0.09, 12, 10]} />
        <Mat color={color} glow={0.8} opacity={0.6} />
      </mesh>
      {text && <Label3 nofit at={[mid.x, mid.y + 0.28, mid.z]} color={color} size={11}>{text}</Label3>}
    </group>
  );
}

export function Arch3D({
  nodes,
  edges,
  bounds,
  step,
  selected,
  height,
  still,
  onSelect,
}: {
  nodes: ArchNode[];
  edges: ArchEdge[];
  bounds: { minC: number; maxC: number; minR: number; maxR: number };
  step: ArchStep | null;
  selected: string | null;
  height: number;
  still: boolean;
  onSelect: (id: string) => void;
}) {
  const cx = (bounds.minC + bounds.maxC) / 2;
  const cz = (bounds.minR + bounds.maxR) / 2;
  const spanX = (bounds.maxC - bounds.minC + 1.6) * DX;
  const spanZ = (bounds.maxR - bounds.minR + 1.6) * DZ;
  const dist = Math.max(spanX * 0.78, spanZ * 1.35, 7);
  const place = (n: ArchNode): Vec3 => [(n.at[0] - cx) * DX, 0, (n.at[1] - cz) * DZ];
  const pos = new Map(nodes.map((n) => [n.id, place(n)]));
  const camera = useMemo<Vec3>(() => [0, dist * 0.78, dist * 0.74], [dist]);
  const target = useMemo<Vec3>(() => [0, 0, 0.35], []);
  const spots = useMemo(() => placeEdgeLabels(nodes, edges), [nodes, edges]);
  const lift = (p: Vec3): Vec3 => [p[0], 0.55, p[2]];

  return (
    <Viewport3D height={height} camera={camera} target={target} fitKey={nodes.map((n) => n.id).join()} animate={!!step && !still}>
      {edges.map((e) => {
        const a = pos.get(e.from);
        const b = pos.get(e.to);
        if (!a || !b) return null;
        const dx = b[0] - a[0];
        const dz = b[2] - a[2];
        const len = Math.hypot(dx, dz) || 1;
        const s = 0.78 / len;
        const p: Vec3 = [a[0] + dx * s, 0.04, a[2] + dz * s];
        const q: Vec3 = [b[0] - dx * s, 0.04, b[2] - dz * s];
        const hot = step && ((step.from === e.from && step.to === e.to) || (step.from === e.to && step.to === e.from));
        const k = spots.get(e) ?? 0.5;
        const mid: Vec3 = [a[0] + dx * k, 0.08, a[2] + dz * k];
        return (
          <group key={`${e.from}-${e.to}`}>
            {e.dashed ? (
              Array.from({ length: Math.max(3, Math.round(len * 1.8)) }, (_, i, n = Math.max(3, Math.round(len * 1.8))) => {
                const at = (k: number): Vec3 => [p[0] + (q[0] - p[0]) * k, 0.04, p[2] + (q[2] - p[2]) * k];
                return <Rod key={i} from={at(i / n)} to={at((i + 0.55) / n)} r={0.022} color={hot ? C3.ink : C3.base} arrow={i === n - 1} />;
              })
            ) : (
              <Rod from={p} to={q} r={0.022} color={hot ? C3.ink : C3.base} arrow />
            )}
            {e.label && !step && <Label3 at={mid} size={10} color="#A9B1C0">{e.label}</Label3>}
          </group>
        );
      })}
      {nodes.map((n) => {
        const p = pos.get(n.id)!;
        const down = step?.down?.includes(n.id);
        const on = step ? step.from === n.id || step.to === n.id : selected === n.id;
        const color = down ? C3.bad : KIND_COLOR[n.kind];
        const copies = n.copies ?? 1;
        return (
          <Glide key={n.id} at={p} from={[p[0], 2.4, p[2]]} rotation={down ? 0.5 : 0} scale={on ? 1.12 : 1}>
            <group
              onClick={(ev) => {
                ev.stopPropagation();
                onSelect(n.id);
              }}
              onPointerOver={() => (document.body.style.cursor = 'pointer')}
              onPointerOut={() => (document.body.style.cursor = 'auto')}
            >
              {Array.from({ length: copies }, (_, i) => (
                <group key={i} position={[(i - (copies - 1) / 2) * 0.26, 0, (copies - 1 - i) * 0.26 - (copies - 1) * 0.13]} scale={copies > 1 ? 0.78 : 1}>
                  <Shape kind={n.kind} color={color} glow={on ? 0.55 : step ? 0.06 : 0.22} />
                </group>
              ))}
              <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.82, 36]} />
                <meshBasicMaterial color={color} transparent opacity={on ? 0.28 : 0.1} />
              </mesh>
            </group>
          </Glide>
        );
      })}
      {nodes.map((n) => {
        const p = pos.get(n.id)!;
        const on = !step || step.from === n.id || step.to === n.id;
        const down = step?.down?.includes(n.id);
        return (
          <Label3
            key={`l-${n.id}`}
            at={[p[0], (HEIGHT[n.kind] ?? 0.85) + 0.5, p[2]]}
            sub={down ? 'down' : n.sub}
            color={down ? '#FF9DB2' : undefined}
            dim={!on && !down}
          >
            {n.label}
          </Label3>
        );
      })}
      {step && pos.has(step.from) && pos.has(step.to) && step.from !== step.to && (
        <Packet
          key={`${step.from}-${step.to}-${step.say}`}
          from={lift(pos.get(step.from)!)}
          to={lift(pos.get(step.to)!)}
          color={STEP_COLOR[step.tone ?? 'ok']}
          text={step.packet}
          speed={step.tone === 'slow' ? 0.35 : 0.75}
        />
      )}
    </Viewport3D>
  );
}
