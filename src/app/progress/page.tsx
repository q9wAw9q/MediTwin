import type { Metadata } from "next";
import { ProgressView } from "@/components/ProgressView";
import { Page, PageHead } from "@/components/ui";
export const metadata: Metadata = { title: "My Progress" };
export default function P() { return <Page><PageHead title="My progress">What you&apos;ve explored and learned. It tracks learning only and says nothing about your health.</PageHead><ProgressView /></Page>; }
