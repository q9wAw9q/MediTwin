"use client";
import { files, organFile, type LayerState } from "@/lib/anatomy";
import type { OrganId } from "@/lib/types";
import { OrganScene, organView } from "./ProcessScene";
import { LoadingVeil, Stage, useClock } from "./Stage";

export const defaultLayers = (id: OrganId, context: LayerState = "ghost"): Record<string, LayerState> =>
  Object.fromEntries(Object.entries(files[organFile(id)].layers).map(([k, m]) => [k, m.inner ? "off" : m.context ? context : "solid"]));
const MOTION: Partial<Record<OrganId, "beat" | "breathe" | "churn">> = { heart: "beat", lungs: "breathe", stomach: "churn" };

/** Small slowly turning organ. */
export default function OrganPreview({ id, name, zoom = false }: { id: OrganId; name: string; zoom?: boolean }) {
  const clock = useClock(true);
  return (
    <div className="relative h-full w-full">
      <Stage label={`3D model of the ${name.toLowerCase()}, turning slowly`} view={{ ...organView(id), azimuth: 0.35 }} clock={clock} autoRotate zoom={zoom}>
        <OrganScene id={id} layers={defaultLayers(id, "off")} clock={clock} process={MOTION[id] ? { title: "", flows: {}, steps: [], motion: MOTION[id] } : undefined} />
      </Stage>
      <LoadingVeil label="Loading model" />
    </div>
  );
}
