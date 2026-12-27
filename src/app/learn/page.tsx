import type { Metadata } from "next";
import { Library } from "@/components/learn/Library";
import { Page, PageHead } from "@/components/ui";
export const metadata: Metadata = { title: "Learning Centre" };
export default function P() { return <Page><PageHead title="Learning centre">Twenty-four short lessons across eight topics. Each ends with a quiz that explains its answers.</PageHead><Library /></Page>; }
