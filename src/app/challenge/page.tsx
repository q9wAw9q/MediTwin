import type { Metadata } from "next";
import { LazyChallenge } from "@/components/Lazy";
export const metadata: Metadata = { title: "Anatomy challenge" };
export default function P() { return <LazyChallenge />; }
