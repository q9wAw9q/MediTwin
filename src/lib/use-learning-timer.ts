"use client";
import { useEffect } from "react";
import { useStore } from "./store";

/** Counts time while the page is visible and the person has done something in the last two minutes. */
export function useLearningTimer() {
  useEffect(() => {
    const STEP = 15; let last = Date.now();
    const poke = () => { last = Date.now(); };
    const evs = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"] as const;
    evs.forEach((e) => window.addEventListener(e, poke, { passive: true }));
    const t = setInterval(() => { if (document.visibilityState === "visible" && Date.now() - last < 120_000 && useStore.getState().hydrated) useStore.getState().addSeconds(STEP); }, STEP * 1000);
    return () => { clearInterval(t); evs.forEach((e) => window.removeEventListener(e, poke)); };
  }, []);
}
