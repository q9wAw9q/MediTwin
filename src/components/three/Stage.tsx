"use client";
import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { CameraControls, Environment, Lightformer, PerformanceMonitor, useProgress } from "@react-three/drei";
import CameraControlsImpl from "camera-controls";
import * as THREE from "three";
import type { Vec3 } from "@/lib/anatomy";
import { useStore } from "@/lib/store";
import type { Clock } from "./AnatomyModel";

export type { CameraControlsImpl };
export const FOV = 28;
/** Distance at which a box of this size fills the view. */
export function fitDistance(size: Vec3, aspect: number, pad = 1.18) {
  const t = Math.tan((FOV * Math.PI) / 360), h = size[1] / 2, w = Math.max(size[0], size[2]) / 2;
  return Math.max(h, w / Math.max(0.35, aspect)) * pad / t + Math.max(size[0], size[2]) / 2;
}
/** Lights travel with the camera, so the back of the body is lit as clearly as the front. */
function StudioLights() {
  const g = useRef<THREE.Group>(null);
  useFrame(({ camera }) => { g.current?.quaternion.copy(camera.quaternion); });
  return (
    <group ref={g}>
      <directionalLight position={[1.6, 2.4, 3]} intensity={2.2} color="#fff1e4" />
      <directionalLight position={[-3, 1.2, -2.4]} intensity={2.2} color="#318bff" />
      <directionalLight position={[3, 0.4, -2.4]} intensity={1.5} color="#8657ff" />
    </group>
  );
}
function Ticker({ clock }: { clock: React.RefObject<Clock> }) {
  useFrame((_, dt) => { const c = clock.current; if (c.playing) c.t += Math.min(dt, 0.1) * c.speed; }, -1);
  return null;
}
function Rig({ controls, view, interactive, autoRotate, zoom }: { controls: React.RefObject<CameraControlsImpl | null>; view: { center: Vec3; size: Vec3; azimuth?: number; polar?: number; shift?: number; free?: number; lift?: number }; interactive: boolean; autoRotate: boolean; zoom: boolean }) {
  const { size, gl } = useThree();
  const aspect = size.width / Math.max(1, size.height), first = useRef(true), busy = useRef(0);
  const key = JSON.stringify(view);
  useEffect(() => {
    const c = controls.current; if (!c) return;
    const d = fitDistance([view.size[0], view.size[1] / (1 - 2 * (view.lift ?? 0)), view.size[2]], aspect * (view.free ?? 1)), smooth = !first.current; first.current = false;
    c.minDistance = d * 0.18; c.maxDistance = d * 2.2;
    void c.setTarget(...view.center, smooth); void c.dollyTo(d, smooth);
    if (view.azimuth !== undefined) { void c.normalizeRotations(); void c.rotateTo(view.azimuth, view.polar ?? Math.PI / 2 - 0.04, smooth); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, aspect, controls]);
  useEffect(() => {
    const el = gl.domElement, mark = () => { busy.current = performance.now(); };
    el.addEventListener("pointerdown", mark); el.addEventListener("wheel", mark, { passive: true });
    return () => { el.removeEventListener("pointerdown", mark); el.removeEventListener("wheel", mark); };
  }, [gl]);
  useFrame((_, dt) => { if (autoRotate && performance.now() - busy.current > 2500) void controls.current?.rotate(Math.min(dt, 0.1) * 0.22, 0, false); });
  // Slide the image sideways so a docked panel doesn't cover the subject. Done in the projection, so zoom stays centred.
  const slide = useRef<number | null>(null), { camera } = useThree();
  useFrame((_, dt) => {
    const want = ((view.shift ?? 0) * size.width) / 2, cur = slide.current ?? want;
    const next = Math.abs(want - cur) < 0.5 ? want : cur + (want - cur) * (1 - Math.exp(-dt * 7));
    slide.current = next;
    const cam = camera as THREE.PerspectiveCamera;
    const up = (view.lift ?? 0) * size.height;
    if (next || up || cam.view?.enabled) if (cam.view?.offsetX !== next || cam.view.offsetY !== up || cam.view.fullWidth !== size.width || cam.view.fullHeight !== size.height) cam.setViewOffset(size.width, size.height, next, up, size.width, size.height);
  });
  const A = CameraControlsImpl.ACTION;
  return (
    <CameraControls ref={controls as never} enabled={interactive} smoothTime={0.32} draggingSmoothTime={0.08} minPolarAngle={0.25} maxPolarAngle={Math.PI - 0.35}
      mouseButtons={{ left: A.ROTATE, middle: A.DOLLY, right: A.TRUCK, wheel: zoom ? A.DOLLY : A.NONE }}
      touches={{ one: A.TOUCH_ROTATE, two: zoom ? A.TOUCH_DOLLY_TRUCK : A.TOUCH_ROTATE, three: A.TOUCH_TRUCK }} />
  );
}

export function LoadingVeil({ label = "Loading anatomy" }: { label?: string }) {
  const { active, progress } = useProgress();
  return (
    <div role="status" className={`pointer-events-none absolute inset-x-0 bottom-24 z-10 mx-auto w-56 transition-[opacity,visibility] duration-300 ${active ? "opacity-100" : "invisible opacity-0"}`}>
      <p className="mb-2 text-center text-sm text-muted">{label}</p>
      <div className="h-1 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-cyan transition-[width]" style={{ width: `${Math.max(6, progress)}%` }} /></div>
    </div>
  );
}
class CanvasBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) { console.warn("3D view unavailable:", e); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="grid h-full place-items-center p-6 text-center">
        <div className="max-w-sm">
          <p className="font-semibold">The 3D view couldn&apos;t start</p>
          <p className="mt-2 text-sm text-muted">Your browser may have WebGL turned off, or a model file didn&apos;t load. All written content still works.</p>
          <button className="btn btn-ghost mt-4" onClick={() => this.setState({ failed: false })}>Try again</button>
        </div>
      </div>
    );
  }
}

export function Stage({ children, view, controls, clock, interactive = true, autoRotate = false, zoom = true, onMiss, label, className }: {
  children: ReactNode; view: { center: Vec3; size: Vec3; azimuth?: number; polar?: number; shift?: number; free?: number; lift?: number }; controls?: React.RefObject<CameraControlsImpl | null>;
  clock: React.RefObject<Clock>; interactive?: boolean; autoRotate?: boolean; zoom?: boolean; onMiss?: () => void; label: string; className?: string;
}) {
  const own = useRef<CameraControlsImpl | null>(null), box = useRef<HTMLDivElement>(null);
  const { quality, reduceMotion } = useStore((s) => s.settings);
  const [visible, setVisible] = useState(true), [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!box.current) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting)); io.observe(box.current); return () => io.disconnect();
  }, []);
  const dpr = useMemo<[number, number]>(() => (quality === "low" || (quality === "auto" && slow) ? [0.75, 1] : quality === "high" ? [1, 2] : [1, 1.75]), [quality, slow]);
  return (
    <div ref={box} className={`relative h-full w-full ${className ?? ""}`} role="img" aria-label={label}>
      <CanvasBoundary>
        <Canvas dpr={dpr} frameloop={visible ? "always" : "never"} camera={{ fov: FOV, near: 0.01, far: 30, position: [0, view.center[1], 4] }}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
          onCreated={({ gl, raycaster }) => { gl.localClippingEnabled = true; gl.toneMappingExposure = 1.05; (raycaster as THREE.Raycaster & { firstHitOnly?: boolean }).firstHitOnly = true; }}
          onPointerMissed={(e) => { if (e.type === "click") onMiss?.(); }} style={{ touchAction: zoom ? "none" : "pan-y" }}>
          <PerformanceMonitor onDecline={() => setSlow(true)} />
          <hemisphereLight args={["#bcd8ff", "#1a1030", 0.55]} />
          <StudioLights />
          <Environment resolution={64} frames={1}>
            <Lightformer intensity={2.2} position={[0, 3, 3]} scale={[4, 2, 1]} color="#eaf4ff" />
            <Lightformer intensity={1.4} position={[-3, 0, 1]} rotation-y={Math.PI / 2} scale={[4, 2, 1]} color="#3fa4ff" />
            <Lightformer intensity={1.2} position={[3, 0, -1]} rotation-y={-Math.PI / 2} scale={[4, 2, 1]} color="#8f66ff" />
          </Environment>
          <Ticker clock={clock} />
          <Rig controls={controls ?? own} view={view} interactive={interactive} autoRotate={autoRotate && !reduceMotion} zoom={zoom} />
          <Suspense fallback={null}>{children}</Suspense>
        </Canvas>
      </CanvasBoundary>
    </div>
  );
}
export function useClock(playing = true, speed = 1) {
  const c = useRef<Clock>({ t: 0, playing, speed });
  useEffect(() => { c.current.playing = playing; c.current.speed = speed; }, [playing, speed]);
  return c;
}

/** Calibrated floor plate under the figure. */
export function Platform() {
  const g = useMemo(() => {
    const p: number[] = [];
    const ring = (r: number, n = 128) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832; p.push(Math.cos(a) * r, 0, Math.sin(a) * r, Math.cos(b) * r, 0, Math.sin(b) * r); } };
    [0.3, 0.42, 0.62].forEach((r) => ring(r));
    for (let i = 0; i < 72; i++) { const a = (i / 72) * 6.2832, l = i % 6 ? 0.018 : 0.05; p.push(Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62, Math.cos(a) * (0.62 + l), 0, Math.sin(a) * (0.62 + l)); }
    const b = new THREE.BufferGeometry(); b.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); return b;
  }, []);
  return <lineSegments geometry={g} position={[0, -0.004, 0]}><lineBasicMaterial color="#318bff" transparent opacity={0.45} /></lineSegments>;
}
/** Height of the automatic scan: starts just above the head and travels to the feet and back. */
export const sweepY = (t: number) => 0.86 + Math.cos(t * 0.36) * 0.96;
/** Glowing slice marker for the reveal control and the dashboard sweep. */
export function ScanRing({ y, clock }: { y?: number; clock?: React.RefObject<Clock> }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => { if (ref.current) ref.current.position.y = y ?? sweepY(clock?.current.t ?? 0); });
  return (
    <group ref={ref}>
      <mesh rotation-x={-Math.PI / 2} renderOrder={7}><ringGeometry args={[0.405, 0.411, 96]} /><meshBasicMaterial color="#32d9ff" transparent opacity={0.9} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      <mesh rotation-x={-Math.PI / 2} renderOrder={6}><circleGeometry args={[0.405, 64]} /><meshBasicMaterial color="#32d9ff" transparent opacity={0.05} side={THREE.DoubleSide} depthWrite={false} /></mesh>
    </group>
  );
}
