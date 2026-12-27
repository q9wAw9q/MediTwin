"use client";
import { BODY, type Vec3 } from "@/lib/anatomy";
import type { SystemId } from "@/lib/types";
import { BodyScene } from "@/components/three/BodyScene";
import { LoadingVeil, Platform, ScanRing, Stage, useClock } from "@/components/three/Stage";
/** Whole-body figure that lights up the systems a result refers to. */
export default function SystemsFigure({ systems, scanning }: { systems: SystemId[]; scanning?: boolean }) {
  const clock = useClock(true, scanning ? 5 : 1);
  return (
    <div className="relative h-full w-full">
      <Stage label={systems.length ? `3D body showing the ${systems.join(", ")} systems` : "3D body outline"} clock={clock} autoRotate zoom={false} view={{ center: BODY.center, size: [0.55, 1.78, 0.3] as Vec3, azimuth: 0.2 }}>
        <BodyScene skin="ghost" systems={systems} clock={clock} /><Platform />{scanning && <ScanRing clock={clock} />}
      </Stage><LoadingVeil />
    </div>
  );
}
