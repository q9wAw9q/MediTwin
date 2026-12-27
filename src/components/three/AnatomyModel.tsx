"use client";
import { useEffect, useMemo, useRef } from "react";
import { useGLTF } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { acceleratedRaycast, MeshBVH } from "three-mesh-bvh";
import { files, look, type FileKey, type LayerState } from "@/lib/anatomy";
import { TissueMaterial } from "./material";

export type PartRow = [name: string, firstTriangle: number, triangles: number];
export interface Pick { file: FileKey; layer: string; part: string; point: THREE.Vector3 }
export type Motion = "beat" | "breathe" | "churn" | "fill" | undefined;
export interface Clock { t: number; playing: boolean; speed: number }

const noRaycast = () => {};
interface Layer { key: string; geometry: THREE.BufferGeometry & { boundsTree?: MeshBVH }; node: THREE.Object3D; parts: PartRow[]; center: THREE.Vector3 }

function useLayers(file: FileKey): Layer[] {
  const { scene } = useGLTF(files[file].file, false, true);
  return useMemo(() => {
    scene.updateMatrixWorld(true);
    const out: Layer[] = [];
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.geometry.computeBoundingBox();
      const c = m.geometry.boundingBox!.getCenter(new THREE.Vector3()).applyMatrix4(m.matrixWorld);
      out.push({ key: m.userData.layer, geometry: m.geometry, node: m, parts: m.userData.parts, center: c });
    });
    return out;
  }, [scene]);
}

/** Which source structure a triangle belongs to (binary search over the per-layer table). */
function partAt(parts: PartRow[], tri: number) {
  let lo = 0, hi = parts.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (parts[m][1] <= tri) lo = m; else hi = m - 1; }
  return parts[lo];
}

const scaleAt = (motion: Motion, layer: string, t: number): [number, number, number] => {
  if (motion === "beat") {
    const p = (t * 0.95) % 1, bump = (a: number, w: number) => { const x = (p - a) / w; return x > 0 && x < 1 ? Math.sin(x * Math.PI) ** 2 : 0; };
    const atrial = /atria/.test(layer) ? bump(0.0, 0.26) : 0, vent = /ventricles|papillary|coronary|cardiacVeins/.test(layer) ? bump(0.2, 0.42) : 0;
    const cham = /Chambers|valves/.test(layer) ? bump(0.12, 0.45) * 0.8 : 0;
    const s = 1 - 0.07 * (atrial + vent + cham); return [s, 1 - (1 - s) * 0.7, s];
  }
  if (motion === "breathe" && /right|left|bronchi|airway/.test(layer)) { const b = 0.5 - 0.5 * Math.cos(t * 1.25); return /right|left/.test(layer) ? [1 + b * 0.05, 1 + b * 0.07, 1 + b * 0.07] : [1, 1 + b * 0.01, 1]; }
  if (motion === "churn" && layer === "stomach") return [1 + Math.sin(t * 1.7) * 0.03, 1 + Math.sin(t * 1.7 + 2) * 0.03, 1 + Math.sin(t * 1.7 + 4) * 0.035];
  return [1, 1, 1];
};

const THIN = /^systems\/(arter|ven|vein|nerv|cardio)/;
type Tag = { file: FileKey; layer: string; parts: Layer["parts"] };
function LayerMesh({ layer, file, state, motion, clock, pickable, clip, highlight, onPick, onHover, fill }: {
  layer: Layer; file: FileKey; state: LayerState; motion: Motion; clock: React.RefObject<Clock>; pickable: boolean; clip?: THREE.Plane[] | null;
  highlight?: RegExp | string | null; onPick?: (p: Pick) => void; onHover?: (p: Pick | null) => void; fill?: number;
}) {
  const mesh = useRef<THREE.Mesh>(null), outer = useRef<THREE.Group>(null), first = useRef(true), hov = useRef<string | null>(null);
  const l = look(file, layer.key);
  const mat = useMemo(() => new TissueMaterial(l.color, l.rough), [l.color, l.rough]);
  useEffect(() => () => mat.dispose(), [mat]);
  useEffect(() => { mat.setState(state); }, [mat, state]);
  useEffect(() => { mat.clippingPlanes = clip ?? null; mat.needsUpdate = true; }, [mat, clip]);

  const active = pickable && (state === "solid" || state === "focus");
  useEffect(() => {
    const m = mesh.current; if (!m) return;
    if (active) {
      if (!layer.geometry.boundsTree) layer.geometry.boundsTree = new MeshBVH(layer.geometry, { indirect: true } as ConstructorParameters<typeof MeshBVH>[1]);
      m.raycast = acceleratedRaycast as THREE.Mesh["raycast"];
    } else m.raycast = noRaycast;
  }, [active, layer]);

  // Highlighted structures share the vertex buffers and only get their own index list.
  const hi = useMemo(() => {
    if (!highlight) return null;
    const rows = layer.parts.filter(([n]) => (typeof highlight === "string" ? n === highlight : highlight.test(n)));
    if (!rows.length) return null;
    const src = layer.geometry.index!.array, total = rows.reduce((n, r) => n + r[2] * 3, 0), idx = new Uint32Array(total);
    let o = 0; for (const [, s, c] of rows) { idx.set(src.subarray(s * 3, (s + c) * 3), o); o += c * 3; }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", layer.geometry.attributes.position); g.setAttribute("normal", layer.geometry.attributes.normal);
    g.setIndex(new THREE.BufferAttribute(idx, 1)); return g;
  }, [highlight, layer]);
  const hiMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#7fe9ff", emissive: "#1f9ed8", emissiveIntensity: 0.75, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), []);
  useEffect(() => () => { hiMat.dispose(); }, [hiMat]);
  useEffect(() => { hiMat.clippingPlanes = clip ?? null; hiMat.needsUpdate = true; }, [hiMat, clip]);

  useFrame((_, dt) => {
    const m = mesh.current; if (!m) return;
    m.visible = mat.tick(Math.min(dt, 0.1), first.current); first.current = false;
    m.renderOrder = mat.transparent ? 2 : 0;
    if (outer.current && (motion || fill !== undefined)) {
      const s = motion === "fill" && layer.key === "bladder" ? (() => { const v = 0.8 + 0.34 * (0.5 - 0.5 * Math.cos(clock.current.t * 0.8)); return [v, v, v] as const; })() : scaleAt(motion, layer.key, clock.current.t);
      outer.current.scale.set(s[0], s[1], s[2]);
    }
  });

  const tag: Tag = { file, layer: layer.key, parts: layer.parts };
  /** What the pointer means. A hairline vessel or nerve lying on an organ gives way to the organ just behind it. */
  const info = (e: ThreeEvent<PointerEvent | MouseEvent>): Pick => {
    const own: Pick = { file, layer: layer.key, part: partAt(layer.parts, e.faceIndex ?? 0)[0], point: e.point.clone() };
    if (!THIN.test(file)) return own;
    const reach = /intercostal|internal thoracic|epigastric|musculophrenic/i.test(own.part) ? 0.06 : 0.015; // chest and belly wall branches sit further out
    const behind = e.intersections.find((h) => (h.object.userData.tag as Tag | undefined)?.file.startsWith("organs/") && h.distance >= e.distance && h.distance - e.distance < reach);
    if (!behind) return own;
    const t = behind.object.userData.tag as Tag;
    return { file: t.file, layer: t.layer, part: partAt(t.parts, behind.faceIndex ?? 0)[0], point: behind.point.clone() };
  };
  // Raycasts ignore clipping, so hits on tissue that has been peeled away are passed through by hand.
  const gone = (e: ThreeEvent<PointerEvent | MouseEvent>) => !!clip?.some((q) => q.distanceToPoint(e.point) < 0);
  const events = active && (onPick || onHover) ? {
    onClick: (e: ThreeEvent<MouseEvent>) => { if (e.delta > 5 || gone(e)) return; e.stopPropagation(); onPick?.(info(e)); },
    onPointerMove: (e: ThreeEvent<PointerEvent>) => { if (!onHover || e.pointerType === "touch" || gone(e)) return; e.stopPropagation(); const i = info(e), k = i.file + i.part; if (hov.current !== k) { hov.current = k; onHover(i); } },
    onPointerOut: () => { hov.current = null; onHover?.(null); },
  } : {};
  const c = layer.center;
  return (
    <group position={c} ref={outer}>
      <group position={[-c.x, -c.y, -c.z]}>
        <mesh ref={mesh} userData={{ tag }} geometry={layer.geometry} material={mat} position={layer.node.position} scale={layer.node.scale} quaternion={layer.node.quaternion} {...events} />
        {hi && state !== "off" && <mesh geometry={hi} material={hiMat} raycast={noRaycast} position={layer.node.position} scale={layer.node.scale} quaternion={layer.node.quaternion} />}
      </group>
    </group>
  );
}

export function AnatomyModel({ file, state, motion, clock, pickable = false, clip, highlight, onPick, onHover }: {
  file: FileKey; state: (layer: string) => LayerState; motion?: Motion; clock: React.RefObject<Clock>; pickable?: boolean; clip?: THREE.Plane[] | null;
  highlight?: RegExp | string | null; onPick?: (p: Pick) => void; onHover?: (p: Pick | null) => void;
}) {
  const layers = useLayers(file);
  return <>{layers.map((l) => <LayerMesh key={l.key} layer={l} file={file} state={state(l.key)} motion={motion} clock={clock} pickable={pickable} clip={clip} highlight={highlight} onPick={onPick} onHover={onHover} />)}</>;
}
export const preload = (f: FileKey) => useGLTF.preload(files[f].file, false, true);
