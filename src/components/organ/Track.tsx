"use client";
import { useEffect } from "react";
import { getOrgan } from "@/lib/content";
import { useStore } from "@/lib/store";
import type { OrganId } from "@/lib/types";
import { useLearningTimer } from "@/lib/use-learning-timer";
/** Records study time and, on organ pages, that the organ was explored. */
export function Track({ organ }: { organ?: OrganId }) {
  const hydrated = useStore((s) => s.hydrated);
  useLearningTimer();
  useEffect(() => { if (organ && hydrated) useStore.getState().exploreOrgan(organ, getOrgan(organ)!.name); }, [organ, hydrated]);
  return null;
}
