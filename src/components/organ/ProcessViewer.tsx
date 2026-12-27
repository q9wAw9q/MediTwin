"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Eye, EyeOff, Pause, Play, RotateCcw } from "lucide-react";
import { organProcesses, systemProcesses } from "@/data/processes";
import { files, LAYER_LABEL, look, organFile, prettyPart, type LayerState } from "@/lib/anatomy";
import type { OrganId, SystemId } from "@/lib/types";
import type { Pick } from "@/components/three/AnatomyModel";
import { OrganScene, organView, SystemScene, SYSTEM_VIEW } from "@/components/three/ProcessScene";
import { LoadingVeil, Stage, useClock, type CameraControlsImpl } from "@/components/three/Stage";
import { SpeakButton } from "@/components/ui";

type Props = { kind: "organ"; id: OrganId; name: string } | { kind: "system"; id: SystemId; name: string };
const STEP_SECONDS = 9;

/** 3D viewer with two modes: take the model apart, or follow a narrated, animated process. */
export default function ProcessViewer(p: Props) {
  const process = p.kind === "organ" ? organProcesses[p.id] : systemProcesses[p.id];
  const meta = p.kind === "organ" ? files[organFile(p.id)].layers : null;
  const base = useMemo(() => meta ? Object.fromEntries(Object.entries(meta).map(([k, m]) => [k, (m.inner ? "off" : m.context ? "ghost" : "solid") as LayerState])) : {}, [meta]);
  const [mode, setMode] = useState<"structure" | "process">("process"), [i, setI] = useState(0), [playing, setPlaying] = useState(true), [tour, setTour] = useState(false), [speed, setSpeed] = useState(1);
  const [layers, setLayers] = useState(base), [hover, setHover] = useState<Pick | null>(null), [picked, setPicked] = useState<Pick | null>(null);
  const clock = useClock(playing, speed), controls = useRef<CameraControlsImpl | null>(null);
  const step = process.steps[i], last = process.steps.length - 1;
  useEffect(() => {
    if (!tour || !playing || mode !== "process") return;
    const t = setTimeout(() => { if (i < last) setI(i + 1); else setTour(false); }, (STEP_SECONDS * 1000) / speed);
    return () => clearTimeout(t);
  }, [tour, playing, i, last, speed, mode]);
  const go = (n: number) => { setTour(false); setI(Math.max(0, Math.min(last, n))); };
  const replay = () => { clock.current.t = 0; setI(0); setPlaying(true); setTour(true); };
  const hasInner = meta && Object.values(meta).some((m) => m.inner), inside = hasInner && Object.entries(meta!).every(([k, m]) => m.inner === (layers[k] === "solid") || (!m.inner && layers[k] === "ghost"));
  const seeInside = () => setLayers(inside ? base : Object.fromEntries(Object.entries(meta!).map(([k, m]) => [k, m.inner ? "solid" : "ghost"])));
  const legend = useMemo(() => { const m = new Map<string, string>(); step.flows?.forEach((k) => { const f = process.flows[k]; m.set(f.label, f.color); }); return [...m]; }, [step, process]);
  const view = p.kind === "organ" ? { ...organView(p.id, 1.15), azimuth: p.id === "kidneys" || p.id === "pancreas" ? 0 : 0.3 } : { ...SYSTEM_VIEW[p.id], azimuth: 0 };
  const shown = hover ?? picked, ev = { pickable: mode === "structure", onPick: setPicked, onHover: setHover };
  const pick = picked && mode === "structure" ? picked.part : null;
  return (
    <div className="panel grid overflow-hidden lg:grid-cols-[minmax(0,1.5fr)_minmax(19rem,1fr)]">
      <div className="relative h-[clamp(20rem,58vh,38rem)] bg-[radial-gradient(circle_at_50%_55%,#183072,transparent_68%)] lg:h-full lg:min-h-[38rem]">
        <Stage controls={controls} view={view} clock={clock} label={`Interactive 3D model: ${p.name}`} onMiss={() => setPicked(null)}>
          {p.kind === "organ"
            ? <OrganScene id={p.id} layers={layers} clock={clock} process={process} step={mode === "process" ? step : undefined} {...ev} highlight={pick} />
            : <SystemScene id={p.id} process={process} clock={clock} step={mode === "process" ? step : undefined} {...ev} part={pick ? { file: picked!.file, part: pick } : null} />}
        </Stage>
        <LoadingVeil />
        {mode === "structure" && <p role="status" className="absolute top-3 left-3 rounded-lg bg-ink/75 px-3 py-1.5 text-[15px]">{shown ? prettyPart(shown.part) : <span className="text-muted">Point at a structure to name it</span>}</p>}
        {mode === "process" && legend.length > 0 && <ul className="absolute bottom-3 left-3 space-y-1 rounded-lg bg-ink/75 px-3 py-2 text-sm">{legend.map(([l, c]) => <li key={l} className="flex items-center gap-2"><span className="h-1 w-4 rounded-full" style={{ background: c }} />{l}</li>)}</ul>}
        <button className="icon-btn absolute top-3 right-3" aria-label="Reset view" title="Reset view" onClick={() => { void controls.current?.setTarget(...view.center, true); void controls.current?.rotateTo(view.azimuth, Math.PI / 2 - 0.04, true); void controls.current?.dollyTo((controls.current.maxDistance ?? 2) / 2.2, true); }}><RotateCcw className="size-4.5" /></button>
      </div>
      <div className="flex flex-col gap-4 border-line p-5 max-lg:border-t lg:border-l">
        <div role="group" aria-label="Viewer mode" className="grid grid-cols-2 gap-1 rounded-xl bg-ink/60 p-1">
          {([["process", "In motion"], ["structure", "Take apart"]] as const).map(([m, l]) => <button key={m} aria-pressed={mode === m} onClick={() => { setMode(m); setHover(null); setPicked(null); }} className={`min-h-10 rounded-lg font-medium transition-colors ${mode === m ? "bg-blue/30 text-text" : "text-muted hover:text-text"}`}>{l}</button>)}
        </div>
        {mode === "process" ? (
          <>
            <div className="flex items-center justify-between gap-3"><h2 className="text-xl">{process.title}</h2><SpeakButton compact text={`${step.title}. ${step.text}`} /></div>
            <ol className="space-y-1">
              {process.steps.map((s, n) => (
                <li key={s.title}>
                  <button aria-current={n === i ? "step" : undefined} onClick={() => go(n)} className={`w-full rounded-lg px-3 py-2 text-left transition-colors ${n === i ? "bg-raise" : "text-muted hover:bg-raise/50 hover:text-text"}`}>
                    <span className="flex gap-2.5 font-medium"><span className={`font-mono text-sm leading-6 ${n === i ? "text-cyan" : ""}`}>{n + 1}</span>{s.title}</span>
                    {n === i && <span aria-live="polite" className="mt-1 block pl-5 text-[15px] text-text/90">{s.text}</span>}
                    {n === i && tour && playing && <span className="mt-2 ml-5 block h-0.5 overflow-hidden rounded bg-line"><span key={`${i}-${speed}`} className="block h-full origin-left bg-cyan" style={{ animation: `grow ${STEP_SECONDS / speed}s linear both` }} /></span>}
                  </button>
                </li>
              ))}
            </ol>
            {process.note && <p className="text-sm text-muted">{process.note}</p>}
            <div className="mt-auto flex flex-wrap items-center gap-2">
              <button className="icon-btn" aria-label="Previous step" disabled={i === 0} onClick={() => go(i - 1)}><ChevronLeft className="size-5" /></button>
              <button className="btn btn-primary px-4!" onClick={() => setPlaying(!playing)}>{playing ? <Pause className="size-4.5" /> : <Play className="size-4.5" />}{playing ? "Pause" : "Play"}</button>
              <button className="icon-btn" aria-label="Next step" disabled={i === last} onClick={() => go(i + 1)}><ChevronRight className="size-5" /></button>
              <button className="btn btn-ghost px-3.5!" onClick={replay}><RotateCcw className="size-4" />Replay</button>
              <button className="btn btn-ghost px-3.5! font-mono text-sm" aria-label={`Speed ${speed} times. Change speed`} onClick={() => setSpeed(speed === 1 ? 2 : speed === 2 ? 0.5 : 1)}>{speed}×</button>
            </div>
          </>
        ) : p.kind === "organ" ? (
          <>
            <div className="flex items-center justify-between gap-2"><h2 className="text-xl">Layers</h2>{hasInner && <button className="chip" aria-pressed={!!inside} onClick={seeInside}>See inside</button>}</div>
            <ul>{Object.entries(meta!).map(([k, m]) => { const v = layers[k] !== "off", I = v ? Eye : EyeOff; return (
              <li key={k}><button aria-pressed={v} onClick={() => setLayers({ ...layers, [k]: v ? "off" : "solid" })} className={`flex min-h-10 w-full items-center gap-2.5 rounded-lg px-2 text-left transition-colors hover:bg-raise/60 ${v ? "" : "text-muted"}`}>
                <span className="size-2.5 rounded-full" style={{ background: look(organFile(p.id), k).color, opacity: v ? 1 : 0.35 }} /><span className="flex-1">{k === "liver" ? "Liver surface" : LAYER_LABEL[k] ?? k}{m.schematic && " (schematic)"}</span><I className="size-4" aria-hidden /></button></li>); })}</ul>
            <button className="btn btn-ghost mt-auto" onClick={() => { setLayers(base); setPicked(null); }}>Restore all layers</button>
          </>
        ) : (
          <><h2 className="text-xl">Name the parts</h2><p className="text-muted">Move over the model to see the name of any structure. Click or tap one to keep it highlighted. Drag to rotate, scroll or pinch to zoom.</p>{picked && <p className="rounded-lg bg-raise px-4 py-3">Selected: <strong>{prettyPart(picked.part)}</strong></p>}</>
        )}
      </div>
    </div>
  );
}
