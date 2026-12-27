"use client";
import { Suspense, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { files, organFile, SYSTEM_FILES, type FileKey, type LayerState } from "@/lib/anatomy";
import type { OrganId, SystemId } from "@/lib/types";
import { AnatomyModel, type Clock, type Pick } from "./AnatomyModel";
import { ScanRing, sweepY } from "./Stage";

const ALL = Object.keys(SYSTEM_FILES) as SystemId[];
export const systemOf = (f: FileKey) => ALL.find((s) => SYSTEM_FILES[s].includes(f));
/** Layers that belong in a whole-body view: no duplicated neighbours, no structures hidden inside walls. */
const outer = (f: FileKey, l: string) => { const m = files[f].layers[l]; return !m.context && !m.inner; };

/** The whole figure. Files mount the first time they're needed and then stay, so toggling is instant. */
export function BodyScene({ skin, systems, selected, part, revealY, clock, pickable, onPick, onHover, motion = true, sweep = false }: {
  skin: LayerState; systems: SystemId[]; selected?: OrganId | null; part?: { file: FileKey; part: string } | null; revealY?: number | null;
  clock: React.RefObject<Clock>; pickable?: boolean; onPick?: (p: Pick) => void; onHover?: (p: Pick | null) => void; motion?: boolean; sweep?: boolean;
}) {
  const seen = useRef(new Set<FileKey>());
  const clipping = sweep || revealY != null;
  // The plane object is stable while the slider moves, so materials aren't recompiled on every tick.
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, -1, 0), 2), []);
  const planes = useMemo(() => (clipping ? [plane] : null), [clipping, plane]);
  if (!sweep) plane.constant = revealY ?? 2;
  useFrame(() => { if (sweep) plane.constant = sweepY(clock.current.t); });
  const want: [FileKey, boolean][] = ALL.flatMap((s) => SYSTEM_FILES[s].map((f) => [f, systems.includes(s)] as [FileKey, boolean]));
  want.forEach(([f, on]) => on && seen.current.add(f));
  if (skin !== "off") seen.current.add("systems/skin");
  const target = selected ? organFile(selected) : null;
  return (
    <>
      {seen.current.has("systems/skin") && <Suspense fallback={null}><AnatomyModel file="systems/skin" clock={clock} pickable={pickable && skin === "solid"} clip={planes} onPick={onPick} onHover={onHover} state={(l) => (skin === "solid" ? "solid" : l === "skin" || l === "covering" ? skin : "off")} /></Suspense>}
      {want.filter(([f]) => seen.current.has(f)).map(([f, on]) => (
        <Suspense key={f} fallback={null}>
          <AnatomyModel file={f} clock={clock} pickable={pickable} onPick={onPick} onHover={onHover} highlight={part?.file === f ? part.part : null}
            clip={f === "systems/muscular" ? planes : null}
            motion={!motion ? undefined : f === "organs/heart" ? "beat" : f === "organs/lungs" ? "breathe" : undefined}
            state={(l) => (!on && f !== target) || !outer(f, l) ? "off" : !target ? "solid" : f === target ? "focus" : f.startsWith("organs/") ? "ghost" : f === "systems/skeletal" ? "faint" : "ghost"} />
        </Suspense>
      ))}
      {clipping && <ScanRing y={sweep ? undefined : revealY!} clock={clock} />}
    </>
  );
}
