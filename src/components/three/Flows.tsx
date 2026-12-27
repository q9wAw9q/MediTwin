"use client";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Flow } from "@/data/processes";
import { getPath } from "@/lib/anatomy";
import type { Clock } from "./AnatomyModel";

const UP = new THREE.Vector3(0, 1, 0);
/** Arrows or dots travelling along a centre line, drawn on top of the tissue so they stay readable. */
function FlowLine({ flow, clock, unit }: { flow: Flow; clock: React.RefObject<Clock>; unit: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const arrow = flow.shape !== "dot", count = flow.count ?? 9;
  const { pts, quats, tube, colors } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(getPath(flow.path).map((p) => new THREE.Vector3(...p)), false, "centripetal");
    const n = 240, pts = curve.getSpacedPoints(n), quats = pts.map((p, i) => new THREE.Quaternion().setFromUnitVectors(UP, pts[Math.min(n, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize()));
    const a = new THREE.Color(flow.color), b = new THREE.Color(flow.to ?? flow.color);
    return { pts, quats, colors: [a, b] as const, tube: new THREE.TubeGeometry(curve, Math.min(400, pts.length), unit * 0.0022, 5, false) };
  }, [flow, unit]);
  const tmp = useMemo(() => ({ o: new THREE.Object3D(), c: new THREE.Color() }), []);
  useFrame(() => {
    const m = ref.current; if (!m) return;
    const t = clock.current.t * (flow.speed ?? 1) * 0.22, s0 = unit * (flow.size ?? 1) * (arrow ? 0.017 : 0.0105);
    for (let i = 0; i < count; i++) {
      const f = (((i / count + t) % 1) + 1) % 1, k = Math.min(239, Math.floor(f * 240)), r = f * 240 - k;
      tmp.o.position.lerpVectors(pts[k], pts[k + 1], r);
      tmp.o.quaternion.copy(quats[k]);
      tmp.o.scale.setScalar(s0 * Math.min(1, Math.min(f, 1 - f) * 12)); // shrink in and out at the ends
      tmp.o.updateMatrix(); m.setMatrixAt(i, tmp.o.matrix);
      m.setColorAt(i, tmp.c.lerpColors(colors[0], colors[1], f));
    }
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  return (
    <group>
      <mesh geometry={tube} renderOrder={8}><meshBasicMaterial color={flow.color} transparent opacity={0.28} depthTest={false} depthWrite={false} /></mesh>
      <instancedMesh key={count} ref={ref} args={[undefined, undefined, count]} renderOrder={9} frustumCulled={false}>
        {arrow ? <coneGeometry args={[0.42, 1.25, 10]} /> : <sphereGeometry args={[0.6, 12, 10]} />}
        <meshBasicMaterial transparent opacity={0.96} depthTest={false} depthWrite={false} toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
export function Flows({ flows, clock, unit }: { flows: Flow[]; clock: React.RefObject<Clock>; unit: number }) {
  return <>{flows.map((f) => <FlowLine key={f.path + f.color} flow={f} clock={clock} unit={unit} />)}</>;
}
