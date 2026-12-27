"use client";
import { BODY, type Vec3 } from "@/lib/anatomy";
import type { SystemId } from "@/lib/types";
import { BodyScene } from "@/components/three/BodyScene";
import { LoadingVeil, Platform, Stage, useClock } from "@/components/three/Stage";
import { useStore } from "@/lib/store";
const SYSTEMS: SystemId[] = ["skeletal", "cardiovascular", "respiratory", "digestive", "urinary", "nervous"];
/** A scan ring sweeps the figure; above it the skin dissolves to show the organs and skeleton. */
export default function HeroBody() {
  const calm = useStore((s) => s.settings.reduceMotion), still = calm || (typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const clock = useClock(!still);
  if (still && clock.current.t === 0) clock.current.t = 4.5; // rest mid-scan
  return (
    <div className="relative h-full w-full">
      <Stage label="3D human body turning slowly while a scan reveals the organs and skeleton" clock={clock} autoRotate={!still} zoom={false} view={{ center: [0, 0.84, 0] as Vec3, size: [0.5, BODY.height + 0.06, 0.3], azimuth: -0.25 }}>
        <BodyScene skin="solid" systems={SYSTEMS} clock={clock} sweep /><Platform />
      </Stage><LoadingVeil />
    </div>
  );
}
