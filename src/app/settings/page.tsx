import type { Metadata } from "next";
import { SettingsView } from "@/components/SettingsView";
import { Page, PageHead } from "@/components/ui";
export const metadata: Metadata = { title: "Settings" };
export default function P() { return <Page><PageHead title="Settings" /><SettingsView /></Page>; }
