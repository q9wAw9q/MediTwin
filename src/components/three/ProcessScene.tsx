"use client";
import { Suspense } from "react";
import { anchors, files, organFile, SYSTEM_FILES, type FileKey, type LayerState, type Vec3 } from "@/lib/anatomy";
import type { Process, Step } from "@/data/processes";
import type { OrganId, SystemId } from "@/lib/types";
import { AnatomyModel, type Clock, type Pick } from "./AnatomyModel";
import { Flows } from "./Flows";

export const organView = (id: OrganId, pad = 1.12) => { const { center, size } = anchors[id]; return { center, size: size.map((v) => v * pad) as Vec3 }; };
export const SYSTEM_VIEW: Record<SystemId, { center: Vec3; size: Vec3 }> = {
  nervous: { center: [0, 0.86, 0], size: [0.6, 1.76, 0.4] }, cardiovascular: { center: [0, 0.86, 0], size: [0.6, 1.76, 0.4] },
  skeletal: { center: [0, 0.86, 0], size: [0.6, 1.76, 0.4] }, muscular: { center: [0, 0.86, 0], size: [0.6, 1.76, 0.4] },
  respiratory: { center: [0, 1.36, 0], size: [0.36, 0.6, 0.25] }, digestive: { center: [0, 1.2, 0], size: [0.36, 0.86, 0.25] }, urinary: { center: [0, 1.0, 0], size: [0.3, 0.46, 0.2] },
};
const outer = (f: FileKey, l: string) => { const m = files[f].layers[l]; return !m.context && !m.inner; };

/** One organ, either in "structure" mode (layer map) or following a process step. */
export function OrganScene({ id, layers, process, step, clock, pickable, onPick, onHover, highlight }: {
  id: OrganId; layers: Record<string, LayerState>; process?: Process; step?: Step; clock: React.RefObject<Clock>; pickable?: boolean; onPick?: (p: Pick) => void; onHover?: (p: Pick | null) => void; highlight?: string | null;
}) {
  const f = organFile(id), unit = Math.max(...anchors[id].size);
  const state = (l: string): LayerState => {
    if (!step) return layers[l] ?? "off";
    if (step.focus?.includes(l)) return "solid";
    return files[f].layers[l].inner ? "off" : files[f].layers[l].context ? "faint" : "ghost";
  };
  return (
    <Suspense fallback={null}>
      <AnatomyModel file={f} state={state} motion={process?.motion} clock={clock} pickable={pickable} onPick={onPick} onHover={onHover} highlight={highlight} />
      {step && process && !!step.flows?.length && <Flows clock={clock} unit={unit} flows={step.flows.map((k) => process.flows[k])} />}
    </Suspense>
  );
}
export function SystemScene({ id, process, step, clock, pickable, onPick, onHover, part }: {
  id: SystemId; process: Process; step?: Step; clock: React.RefObject<Clock>; pickable?: boolean; onPick?: (p: Pick) => void; onHover?: (p: Pick | null) => void; part?: { file: FileKey; part: string } | null;
}) {
  const re = step?.parts ? new RegExp(step.parts, "i") : null, view = SYSTEM_VIEW[id];
  const state = (f: FileKey, l: string): LayerState => {
    if (!outer(f, l)) return "off";
    if (step?.parts) return "ghost";
    if (!step?.focus) return "solid";
    return step.focus.includes(f) || step.focus.includes(`${f}:${l}`) ? "solid" : "ghost";
  };
  const patterns = step?.parts ?? "";
  return (
    <>
      <Suspense fallback={null}><AnatomyModel file="systems/skin" clock={clock} state={(l) => (l === "features" ? "off" : "faint")} /></Suspense>
      {SYSTEM_FILES[id].map((f) => (
        <Suspense key={f} fallback={null}>
          <AnatomyModel key={patterns} file={f} clock={clock} state={(l) => state(f, l)} pickable={pickable} onPick={onPick} onHover={onHover}
            motion={f === "organs/heart" ? "beat" : f === "organs/lungs" ? "breathe" : f === "organs/bladder" ? "fill" : undefined}
            highlight={re && f.startsWith("systems/") ? re : part?.file === f ? part.part : null} />
        </Suspense>
      ))}
      {!!step?.flows?.length && <Flows clock={clock} unit={Math.max(...view.size) * (view.size[1] > 1.5 ? 0.45 : 0.55)} flows={step.flows.map((k) => process.flows[k])} />}
    </>
  );
}
