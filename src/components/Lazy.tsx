"use client";
import dynamic from "next/dynamic";
const Loading = () => <div role="status" className="grid h-[calc(100dvh-4rem)] place-items-center lg:h-dvh"><p className="text-muted">Starting the 3D lab</p></div>;
const Block = () => <div className="skeleton h-full min-h-64 w-full" />;
/** Three.js only loads on pages that use it, and only in the browser. */
export const LazyExplorer = dynamic(() => import("@/components/explore/Explorer"), { ssr: false, loading: Loading });
export const LazyOrganPreview = dynamic(() => import("@/components/three/OrganPreview"), { ssr: false, loading: Block });
export const LazyProcessViewer = dynamic(() => import("@/components/organ/ProcessViewer"), { ssr: false, loading: () => <div className="skeleton h-[38rem]" /> });
export const LazySystemsFigure = dynamic(() => import("@/components/sim/SystemsFigure"), { ssr: false, loading: Block });
export const LazyBeforeAfter = dynamic(() => import("@/components/charts").then((m) => m.BeforeAfter), { ssr: false, loading: () => <div className="skeleton h-80" /> });
export const LazyDailyBars = dynamic(() => import("@/components/charts").then((m) => m.DailyBars), { ssr: false, loading: () => <div className="skeleton h-52" /> });
export const LazyHero = dynamic(() => import("@/components/home/HeroBody"), { ssr: false, loading: () => null });
export const LazyChallenge = dynamic(() => import("@/components/learn/Challenge"), { ssr: false, loading: Loading });
