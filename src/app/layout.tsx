import type { Metadata, Viewport } from "next";
import "@fontsource-variable/hanken-grotesk";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { Shell } from "@/components/layout/Shell";

export const metadata: Metadata = {
  title: { default: "MediTwin: explore your body, understand your health", template: "%s · MediTwin" },
  description: "An interactive 3D laboratory for learning human anatomy, how organs work and how everyday habits relate to normal physiology.",
};
export const viewport: Viewport = { themeColor: "#050B18" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><Shell>{children}</Shell></body></html>;
}
