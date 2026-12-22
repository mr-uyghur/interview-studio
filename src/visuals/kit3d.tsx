'use client';

import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState, type ReactNode, createContext, useContext } from 'react';
import * as THREE from 'three';
import { StageCanvas } from '@/simulations/three/StageCanvas';

/** Shared 3D palette. Same roles as the 2D tones, tuned for the dark stage. */
export const C3 = {
  base: '#56637C',
  soft: '#334056',
  active: '#3B9CF0',
  compare: '#D98A0B',
  done: '#1FA971',
  bad: '#E5486B',
  alt: '#9B7BEA',
  accent: '#2DD4BF',
  ink: '#E7E5E0',
} as const;

export type Vec3 = [number, number, number];

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

/** True while the element is near the viewport, so only visible scenes hold a WebGL context. */
export function useNear(margin = 240) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), {
      rootMargin: `${margin}px 0px`,
    });
    io.observe(el);
    return () => io.disconnect();
  }, [margin]);
  return { ref, near };
}

export function Viewport3D({
  children,
  height = 400,
  camera = [0, 7, 9.5],
  target = [0, 0.4, 0],
  animate = false,
  fitKey = '',
}: {
  children: ReactNode;
  height?: number;
  /** Viewing direction; the distance is worked out from what is on screen. */
  camera?: Vec3;
  target?: Vec3;
  animate?: boolean;
  /** Change this to frame the scene again, for example when nodes appear. */
  fitKey?: string;
}) {
  const { ref, near } = useNear();
  return (
    <div ref={ref} style={{ height }} className="relative w-full bg-stage-bg">
      {near && (
        <StageCanvas fov={20} animate={animate} cameraPosition={camera} cameraTarget={target}>
          <AutoFit from={camera} target={target} fitKey={fitKey}>
            {children}
          </AutoFit>
        </StageCanvas>
      )}
    </div>
  );
}

const LabelPoints = createContext<Set<{ at: Vec3 }>>(new Set());

/**
 * Keeps the camera close enough to fill the frame with the scene and far enough
 * to show all of it. Stops as soon as the reader drags, until `fitKey` changes.
 * Objects inside a group with `userData={{ nofit: true }}` are ignored.
 */
function AutoFit({ from, target, fitKey, children }: { from: Vec3; target: Vec3; fitKey: string; children: ReactNode }) {
  const content = useRef<THREE.Group>(null);
  const points = useMemo(() => new Set<{ at: Vec3 }>(), []);
  const state = useRef({ d: 0, c: new THREE.Vector3(...target), goalD: 0, goalC: new THREE.Vector3(...target), settle: 0, held: false, key: '' });
  const { invalidate } = useThree();
  const controls = useThree((s) => s.controls) as unknown as (THREE.EventDispatcher<{ start: object }> & { target: THREE.Vector3; update: () => void }) | null;
  const dir = useMemo(() => new THREE.Vector3(...from).sub(new THREE.Vector3(...target)).normalize(), [from, target]);

  useEffect(() => {
    if (!controls) return;
    const hold = () => (state.current.held = true);
    controls.addEventListener('start', hold);
    return () => controls.removeEventListener('start', hold);
  }, [controls]);

  useFrame(({ camera, size }, dt) => {
    const s = state.current;
    if (s.key !== fitKey || s.goalD === 0) {
      s.key = fitKey;
      s.held = false;
      s.settle = 1.4;
    }
    if (s.held || !content.current || size.width < 10) return;
    s.settle -= Math.min(dt, 0.1);

    const box = new THREE.Box3();
    const part = new THREE.Box3();
    const visit = (o: THREE.Object3D) => {
      if (!o.visible || o.userData.nofit) return;
      const g = (o as THREE.Mesh).geometry;
      if (g) {
        if (!g.boundingBox) g.computeBoundingBox();
        box.union(part.copy(g.boundingBox!).applyMatrix4(o.matrixWorld));
      }
      o.children.forEach(visit);
    };
    visit(content.current);
    if (box.isEmpty()) return;

    const { min: a, max: b } = box;
    const pts: Array<[THREE.Vector3, number]> = [];
    for (const x of [a.x, b.x]) for (const y of [a.y, b.y]) for (const z of [a.z, b.z]) pts.push([new THREE.Vector3(x, y, z), 0]);
    points.forEach((p) => pts.push([new THREE.Vector3(...p.at), 1]));

    const fwd = dir.clone().negate();
    const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
    const up = new THREE.Vector3().crossVectors(right, fwd);
    const tan = Math.tan((((camera as THREE.PerspectiveCamera).fov ?? 40) * Math.PI) / 360);
    const ty = tan;
    const tx = (tan * size.width) / size.height;
    // Labels are drawn in pixels, so they need a fixed margin whatever the distance.
    const mx = (label: number) => tx * (1 - (2 * (label ? 62 : 16)) / size.width);
    const my = (label: number) => ty * (1 - (2 * (label ? 34 : 18)) / size.height);
    const c = box.getCenter(new THREE.Vector3());
    let d = 8;
    for (let k = 0; k < 6; k++) {
      let need = 0;
      let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
      for (const [p, label] of pts) {
        const r = p.clone().sub(c);
        const [x, y, z] = [r.dot(right), r.dot(up), r.dot(fwd)];
        need = Math.max(need, Math.abs(x) / mx(label) - z, Math.abs(y) / my(label) - z);
        const w = Math.max(1, d + z);
        x0 = Math.min(x0, x / w); x1 = Math.max(x1, x / w);
        y0 = Math.min(y0, y / w); y1 = Math.max(y1, y / w);
      }
      d = need;
      if (k < 5) c.addScaledVector(right, ((x0 + x1) / 2) * d).addScaledVector(up, ((y0 + y1) / 2) * d);
    }
    d = Math.min(84, Math.max(13, d));

    // After settling, only move for a real change, so moving parts do not make the camera breathe.
    if (s.goalD === 0 || s.settle > 0 || d > s.goalD * 1.03 || d < s.goalD * 0.75) {
      s.goalD = d;
      s.goalC.copy(c);
    }
    const k = s.d === 0 ? 1 : 1 - Math.exp(-6 * Math.min(dt, 0.05));
    s.d += (s.goalD - s.d) * k;
    s.c.lerp(s.goalC, k);
    camera.position.copy(s.c).addScaledVector(dir, s.d);
    camera.lookAt(s.c);
    if (controls) controls.target.copy(s.c);
    if (s.settle > 0 || Math.abs(s.goalD - s.d) > 0.01) invalidate();
  }, -1);

  return (
    <LabelPoints.Provider value={points}>
      <group ref={content}>{children}</group>
    </LabelPoints.Provider>
  );
}

/**
 * Text that always faces the reader. A plain DOM element is positioned over the
 * canvas each rendered frame (drei's <Html> portals misbehave on unmount in React 19).
 */
export function Label3({
  at,
  children: text,
  sub,
  color = C3.ink,
  size = 12,
  dim = false,
  nofit = false,
}: {
  at: Vec3;
  children: string;
  /** Leave this label out of camera framing (for labels that move). */
  nofit?: boolean;
  sub?: string;
  color?: string;
  size?: number;
  dim?: boolean;
}) {
  const { gl, camera, size: view, invalidate } = useThree();
  const el = useRef<HTMLDivElement | null>(null);
  const v = useMemo(() => new THREE.Vector3(), []);
  const points = useContext(LabelPoints);
  const [x, y, z] = at;

  useEffect(() => {
    if (nofit) return;
    const p = { at: [x, y, z] as Vec3 };
    points.add(p);
    invalidate();
    return () => {
      points.delete(p);
    };
  }, [points, nofit, x, y, z, invalidate]);

  useEffect(() => {
    const host = gl.domElement.parentElement;
    if (!host) return;
    const d = document.createElement('div');
    d.style.cssText =
      'position:absolute;left:0;top:0;pointer-events:none;white-space:nowrap;text-align:center;opacity:0;line-height:1.25;font-family:var(--font-inter),sans-serif;';
    host.appendChild(d);
    el.current = d;
    invalidate();
    return () => {
      d.remove();
      el.current = null;
    };
  }, [gl, invalidate]);

  useEffect(() => {
    const d = el.current;
    if (!d) return;
    d.replaceChildren();
    const main = document.createElement('div');
    main.textContent = text;
    main.style.cssText = `font-size:${size}px;font-weight:600;color:${color};background:rgba(14,18,26,.78);border-radius:5px;padding:1px 6px;display:inline-block;`;
    d.appendChild(main);
    if (sub) {
      const s = document.createElement('div');
      s.textContent = sub;
      s.style.cssText = `font-size:${size - 2}px;color:#A9B1C0;background:rgba(14,18,26,.6);border-radius:4px;padding:0 5px;display:table;margin:0 auto;`;
      d.appendChild(s);
    }
    invalidate();
  }, [text, sub, color, size, invalidate]);

  useFrame(() => {
    const d = el.current;
    if (!d) return;
    v.set(...at).project(camera);
    if (v.z > 1) {
      d.style.opacity = '0';
      return;
    }
    const px = (v.x * 0.5 + 0.5) * view.width;
    const py = (-v.y * 0.5 + 0.5) * view.height;
    d.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translate(-50%, calc(-100% + 9px))`;
    d.style.opacity = dim ? '0.4' : '1';
  });
  return null;
}

/** Eases a group towards a position/scale; keeps rendering only while something moves. */
export function Glide({
  at = [0, 0, 0],
  scale = 1,
  rotation = 0,
  children,
  from,
}: {
  at?: Vec3;
  scale?: number | Vec3;
  /** Tilt around z, in radians. */
  rotation?: number;
  children: ReactNode;
  /** Where a newly mounted item starts. */
  from?: Vec3;
}) {
  const ref = useRef<THREE.Group>(null);
  const invalidate = useThree((s) => s.invalidate);
  const goal = useMemo(() => new THREE.Vector3(...at), [at]);
  const goalScale = useMemo(
    () => (typeof scale === 'number' ? new THREE.Vector3(scale, scale, scale) : new THREE.Vector3(...scale)),
    [scale]
  );
  const started = useRef(false);

  useEffect(() => {
    const g = ref.current;
    if (g && !started.current) {
      started.current = true;
      g.position.set(...(from ?? at));
      if (from) g.scale.setScalar(0.01);
      else g.scale.copy(goalScale);
      g.rotation.z = rotation;
    }
    invalidate();
  });

  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    const k = 1 - Math.exp(-Math.min(dt, 0.05) * 9);
    g.position.lerp(goal, k);
    g.scale.lerp(goalScale, k);
    g.rotation.z += (rotation - g.rotation.z) * k;
    if (
      g.position.distanceToSquared(goal) > 1e-5 ||
      g.scale.distanceToSquared(goalScale) > 1e-5 ||
      Math.abs(g.rotation.z - rotation) > 1e-3
    ) {
      invalidate();
    }
  });
  return <group ref={ref}>{children}</group>;
}

export function Mat({
  color = C3.base,
  glow = 0,
  opacity = 1,
}: {
  color?: string;
  glow?: number;
  opacity?: number;
}) {
  return (
    <meshStandardMaterial
      color={color}
      emissive={color}
      emissiveIntensity={glow}
      roughness={0.45}
      metalness={0.15}
      transparent={opacity < 1}
      opacity={opacity}
      depthWrite={opacity > 0.6}
    />
  );
}

export function Block({
  at = [0, 0, 0],
  size = [1, 1, 1],
  color,
  glow,
  opacity,
  onClick,
}: {
  at?: Vec3;
  size?: Vec3;
  color?: string;
  glow?: number;
  opacity?: number;
  onClick?: () => void;
}) {
  return (
    <mesh position={at} onClick={onClick}>
      <boxGeometry args={size} />
      <Mat color={color} glow={glow} opacity={opacity} />
    </mesh>
  );
}

export function Cyl({
  at = [0, 0, 0],
  r = 0.5,
  h = 1,
  color,
  glow,
  opacity,
}: {
  at?: Vec3;
  r?: number;
  h?: number;
  color?: string;
  glow?: number;
  opacity?: number;
}) {
  return (
    <mesh position={at}>
      <cylinderGeometry args={[r, r, h, 28]} />
      <Mat color={color} glow={glow} opacity={opacity} />
    </mesh>
  );
}

export function Ball({
  at = [0, 0, 0],
  r = 0.15,
  color = C3.accent,
  glow = 0.4,
  opacity,
}: {
  at?: Vec3;
  r?: number;
  color?: string;
  glow?: number;
  opacity?: number;
}) {
  return (
    <mesh position={at}>
      <sphereGeometry args={[r, 18, 14]} />
      <Mat color={color} glow={glow} opacity={opacity} />
    </mesh>
  );
}

/** Straight rod between two points; thick enough to read, unlike 1px GL lines. */
export function Rod({
  from,
  to,
  r = 0.025,
  color = C3.soft,
  glow = 0,
  opacity,
  arrow = false,
}: {
  from: Vec3;
  to: Vec3;
  r?: number;
  color?: string;
  glow?: number;
  opacity?: number;
  arrow?: boolean;
}) {
  const { mid, quat, len, tip } = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const d = b.clone().sub(a);
    const l = Math.max(0.001, d.length());
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    return { mid: a.clone().add(b).multiplyScalar(0.5), quat: q, len: l, tip: b };
  }, [from, to]);
  return (
    <>
      <mesh position={mid} quaternion={quat}>
        <cylinderGeometry args={[r, r, len, 8]} />
        <Mat color={color} glow={glow} opacity={opacity} />
      </mesh>
      {arrow && (
        <mesh position={tip} quaternion={quat}>
          <coneGeometry args={[r * 3.6, r * 9, 12]} />
          <Mat color={color} glow={glow} opacity={opacity} />
        </mesh>
      )}
    </>
  );
}
