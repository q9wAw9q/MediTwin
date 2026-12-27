import type { Metadata } from "next";
import { Suspense } from "react";
import { Compare } from "@/components/organ/Compare";
import { Track } from "@/components/organ/Track";
import { Page, PageHead } from "@/components/ui";
export const metadata: Metadata = { title: "Compare organs" };
export default function P() { return <Page><Track /><PageHead title="Compare organs">Pick any two and see how their jobs, position and workings differ. Models are not shown at the same scale.</PageHead><Suspense><Compare /></Suspense></Page>; }
