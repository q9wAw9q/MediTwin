"use client";
import { useSyncExternalStore } from "react";
/** Live media query. Assumes a match while rendering on the server. */
export const useMedia = (q: string) => useSyncExternalStore((f) => { const m = matchMedia(q); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, () => matchMedia(q).matches, () => true);
const never = () => () => {};
/** Reads a browser capability without a hydration mismatch. */
export const useBrowser = (check: () => boolean) => useSyncExternalStore(never, check, () => false);
