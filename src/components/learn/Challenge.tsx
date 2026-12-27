"use client";
import Link from "next/link";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { MousePointerClick, RotateCcw, Tags, Timer } from "lucide-react";
import { organs, organName } from "@/lib/content";
import { files, organFile, type Vec3 } from "@/lib/anatomy";
import type { OrganId } from "@/lib/types";
import { useStore } from "@/lib/store";
import { useMedia } from "@/lib/use-media";
import { useLearningTimer } from "@/lib/use-learning-timer";
import { AnatomyModel } from "@/components/three/AnatomyModel";
import { LoadingVeil, Stage, useClock } from "@/components/three/Stage";

const TOTAL = 90, ROUNDS = 10;
type Mode = "find" | "name";
const mix = <T,>(a: T[]) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
interface Game { mode: Mode; order: OrganId[]; at: number; score: number; correct: number; options: OrganId[]; tries: number }
const optionsFor = (id: OrganId) => mix([id, ...mix(organs.map((o) => o.id).filter((x) => x !== id)).slice(0, 3)]);

export default function Challenge() {
  const [g, setG] = useState<Game | null>(null), [left, setLeft] = useState(TOTAL), [over, setOver] = useState<Game | null>(null), [flash, setFlash] = useState<{ id: OrganId; ok: boolean; text: string } | null>(null), wide = useMedia("(min-width: 768px)");
  const best = useStore((s) => s.challengeBest), clock = useClock(true), roundStart = useRef(0), lock = useRef(false);
  useLearningTimer();
  const end = useCallback((x: Game) => { setG(null); setOver(x); setFlash(null); useStore.getState().finishChallenge(x.score, x.correct, ROUNDS); }, []);
  const playing = !!g;
  useEffect(() => { if (!playing) return; const t = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000); return () => clearInterval(t); }, [playing]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the clock reaching zero is the event
  useEffect(() => { if (g && left === 0) end(g); }, [left, g, end]);
  const start = (mode: Mode) => { const order = mix(organs.map((o) => o.id)); lock.current = false; roundStart.current = TOTAL; setOver(null); setFlash(null); setLeft(TOTAL); setG({ mode, order, at: 0, score: 0, correct: 0, options: optionsFor(order[0]), tries: 0 }); };
  const answer = (id: OrganId) => {
    if (!g || lock.current) return;
    const want = g.order[g.at], ok = id === want, giveUp = !ok && (g.mode === "name" || g.tries >= 1);
    // 100 points on the first try (50 on the second) plus up to 50 for speed.
    const gain = ok ? (g.tries ? 50 : 100) + Math.max(0, 50 - (roundStart.current - left) * 5) : 0;
    setFlash({ id: ok || giveUp ? want : id, ok, text: ok ? `Correct, +${gain}` : giveUp ? `That was the ${organName(id).toLowerCase()}. This is the ${organName(want).toLowerCase()}.` : `That's the ${organName(id).toLowerCase()}. One more try.` });
    if (!ok && !giveUp) { setG({ ...g, tries: 1 }); return; }
    lock.current = true;
    const next: Game = { ...g, score: g.score + gain, correct: g.correct + (ok ? 1 : 0), tries: 0 };
    setG(next);
    setTimeout(() => {
      lock.current = false;
      if (next.at + 1 >= ROUNDS) { end(next); return; }
      setFlash(null); roundStart.current = 0; setLeft((l) => { roundStart.current = l; return l; });
      setG((c) => c && { ...next, at: next.at + 1, options: optionsFor(next.order[next.at + 1]) });
    }, ok ? 1000 : 2000);
  };
  const target = g ? g.order[g.at] : null;
  const lit = flash?.id ?? (g?.mode === "name" ? target : null);
  return (
    <div className="relative h-[calc(100dvh-4rem)] overflow-hidden bg-[radial-gradient(60%_55%_at_50%_45%,#12265699,transparent)] lg:h-dvh">
      <h1 className="sr-only">Anatomy challenge</h1>
      <Stage clock={clock} label="3D torso and head with ten organs to identify" view={{ center: [0, 1.29, 0], size: [0.42, 0.98, 0.2] as Vec3, azimuth: 0, lift: g ? (wide ? -0.03 : 0.04) : 0 }}>
        <Suspense fallback={null}><AnatomyModel file="systems/skin" clock={clock} state={(l) => (l === "features" ? "off" : "faint")} /></Suspense>
        {organs.map((o) => { const f = organFile(o.id); return <Suspense key={o.id} fallback={null}><AnatomyModel file={f} clock={clock} pickable={!!g && g.mode === "find"} onPick={() => answer(o.id)} state={(l) => { const m = files[f].layers[l]; if (m.context || m.inner) return "off"; return lit ? (lit === o.id ? "focus" : "ghost") : "solid"; }} /></Suspense>; })}
      </Stage>
      <LoadingVeil />
      {g && target && (
        <>
          <div className="panel absolute inset-x-3 top-3 z-10 mx-auto max-w-xl p-4 text-center" role="status">
            <div className="flex justify-between text-[15px] text-muted"><span>Organ {g.at + 1} of {ROUNDS}</span><span className={`flex items-center gap-1.5 font-mono ${left <= 15 ? "text-warn" : "text-text"}`}><Timer className="size-4" aria-hidden />{left}s</span><span className="tabular-nums">{g.score} points</span></div>
            <p className="mt-1 text-2xl font-semibold">{g.mode === "find" ? <>Find the {organName(target).toLowerCase()}</> : "Which organ is lit?"}</p>
            <p className={`min-h-6 ${flash ? (flash.ok ? "text-good" : "text-warn") : "text-muted"}`}>{flash?.text ?? (g.mode === "find" ? "Rotate the body: some organs sit behind others." : "Choose a name below.")}</p>
          </div>
          {g.mode === "name" && <div className="absolute inset-x-3 bottom-5 z-10 mx-auto grid max-w-xl grid-cols-2 gap-2">{g.options.map((o) => <button key={o} disabled={!!flash} onClick={() => answer(o)} className="btn btn-ghost bg-deep/90!">{organName(o)}</button>)}</div>}
          <button className="btn btn-ghost absolute right-4 bottom-5 max-md:hidden" onClick={() => end(g)}>End now</button>
        </>
      )}
      {!g && (
        <div className="absolute inset-0 z-10 grid place-items-center overflow-y-auto bg-ink/60 p-4 backdrop-blur-[2px]">
          <div className="panel w-full max-w-lg bg-deep/90! p-6 text-center sm:p-8">
            {over ? <><p className="text-muted">Your score</p><p className="text-6xl font-bold tracking-tight">{over.score}</p><p className="mt-2 text-lg">{over.correct} of {ROUNDS} identified</p>{over.score > 0 && over.score >= best && <p className="mt-1 text-cyan">That&apos;s your best so far.</p>}</>
              : <><h2 className="text-3xl">Anatomy challenge</h2><p className="mt-2 text-muted">Ten organs, ninety seconds. Quick answers earn extra points.{best > 0 && ` Your best is ${best}.`}</p></>}
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <button className="btn btn-primary" onClick={() => start("find")}>{over ? <RotateCcw className="size-4.5" /> : <MousePointerClick className="size-4.5" />}Find it on the body</button>
              <button className="btn btn-ghost" onClick={() => start("name")}><Tags className="size-4.5" />Name the lit organ</button>
            </div>
            <Link href="/explore" className="link mt-5 inline-block">{over ? "Study the body again" : "Explore the body first"}</Link>
          </div>
        </div>
      )}
    </div>
  );
}
