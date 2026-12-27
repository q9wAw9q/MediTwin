import type { Metadata } from "next";
import { PathBuilder } from "@/components/learn/PathBuilder";
import { Page, PageHead } from "@/components/ui";
export const metadata: Metadata = { title: "My learning path" };
export default function P() { return <Page><PageHead title="My learning path">A sequence of lessons and weekly milestones built around what you want to understand.</PageHead><PathBuilder /></Page>; }
