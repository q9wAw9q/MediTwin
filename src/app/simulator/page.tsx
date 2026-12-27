import type { Metadata } from "next";
import { Page, PageHead } from "@/components/ui";
import { Simulator } from "@/components/sim/Simulator";
export const metadata: Metadata = { title: "Health Simulator" };
export default function P() { return <Page wide><PageHead title="Health simulator">Set two scenarios, run the simulation, and see which body systems respond to sleep, movement, food, water and stress.</PageHead><Simulator /></Page>; }
