import type { Metadata } from "next";
import { Suspense } from "react";
import { LazyExplorer } from "@/components/Lazy";
export const metadata: Metadata = { title: "Explore Body" };
export default function P() { return <Suspense><LazyExplorer /></Suspense>; }
