"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Eye, EyeOff, Info, Minus, Plus, RotateCcw, Search, SlidersHorizontal, Tags, X } from "lucide-react";
import { getOrgan, organs, systems } from "@/lib/content";
import { anchors, BODY, organFile, prettyPart, type FileKey, type Vec3 } from "@/lib/anatomy";
import type { OrganId, SystemId } from "@/lib/types";
import { useStore } from "@/lib/store";
import { useMedia } from "@/lib/use-media";
import { useLearningTimer } from "@/lib/use-learning-timer";
import type { Pick } from "@/components/three/AnatomyModel";
import { BodyScene, systemOf } from "@/components/three/BodyScene";
import { LabelLayer, LabelProjector } from "@/components/three/Labels";
import { LoadingVeil, Platform, Stage, useClock, type CameraControlsImpl } from "@/components/three/Stage";
import { OrganPanel } from "./OrganPanel";

const INNER: SystemId[] = ["nervous", "cardiovascular", "respiratory", "digestive", "urinary"];
type Mode = "external" | "muscular" | "skeletal" | "internal";
const MODES: Record<Mode, { label: string; skin: "solid" | "faint"; systems: SystemId[] }> = {
  external: { label: "External", skin: "solid", systems: [] }, muscular: { label: "Muscular", skin: "faint", systems: ["muscular", "skeletal"] },
  skeletal: { label: "Skeletal", skin: "faint", systems: ["skeletal"] }, internal: { label: "Internal", skin: "faint", systems: INNER },
};
const organByFile = (f: FileKey) => organs.find((o) => organFile(o.id) === f)?.id;
const same = (a: SystemId[], b: SystemId[]) => a.length === b.length && a.every((x) => b.includes(x));

export default function Explorer() {
  const params = useSearchParams(), router = useRouter();
  const [skin, setSkin] = useState<"solid" | "faint">("faint"), [on, setOn] = useState<SystemId[]>(INNER);
  const [selected, setSelected] = useState<OrganId | null>(null), [part, setPart] = useState<Pick | null>(null), [hover, setHover] = useState<Pick | null>(null);
  const [reveal, setReveal] = useState(0), [facing, setFacing] = useState<"front" | "back">("front"), [nonce, setNonce] = useState(0);
  const [dock, setDock] = useState(false), [q, setQ] = useState(""), wide = useMedia("(min-width: 1024px)");
  const labels = useStore((s) => s.settings.labels), setSettings = useStore((s) => s.setSettings), hydrated = useStore((s) => s.hydrated);
  const controls = useRef<CameraControlsImpl | null>(null), host = useRef<HTMLDivElement>(null), root = useRef<HTMLDivElement>(null), clock = useClock(true);
  useLearningTimer();

  const mode = (Object.keys(MODES) as Mode[]).find((m) => MODES[m].skin === skin && same(MODES[m].systems, on));

  const select = useCallback((id: OrganId | null) => {
    setSelected(id); setPart(null); setQ(""); setDock(false);
    if (id) {
      const o = getOrgan(id)!;
      setSkin("faint"); setReveal(0); setOn((s) => (s.includes(o.system) ? s : INNER)); setFacing("front");
    }
    router.replace(id ? `/explore?organ=${id}` : "/explore", { scroll: false });
  }, [router]);
  // Deep links from search, the dashboard and system pages.
  const organParam = params.get("organ"), systemParam = params.get("system");
  /* eslint-disable react-hooks/set-state-in-effect -- the URL is an external source of truth here */
  useEffect(() => {
    if (organParam && getOrgan(organParam)) { const o = getOrgan(organParam)!; setSelected(o.id); setSkin("faint"); setReveal(0); setPart(null); setOn((s) => (s.includes(o.system) ? s : INNER)); }
    else if (systemParam && systems.some((s) => s.id === systemParam)) { setOn([systemParam as SystemId]); setSkin("faint"); setSelected(null); }
    else if (!organParam) setSelected(null);
  }, [organParam, systemParam]);
  /* eslint-enable react-hooks/set-state-in-effect */
  useEffect(() => { if (selected && hydrated) useStore.getState().exploreOrgan(selected, getOrgan(selected)!.name); }, [selected, hydrated]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector("dialog[open]")) { if (part) setPart(null); else if (selected) select(null); } }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [part, selected, select]);

  const [width, setWidth] = useState(1200);
  useEffect(() => { const f = () => setWidth(root.current?.clientWidth || 1200); f(); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, []);
  // Space taken by the docked panels, so the figure and its labels sit in the middle of what's left.
  const inset = useMemo(() => ({ left: wide ? 280 : 0, right: wide && selected ? 400 : 0, width }), [wide, selected, width]);
  const view = useMemo(() => {
    const azimuth = (facing === "front" ? 0 : Math.PI) + nonce * 1e-6;
    if (selected) { const a = anchors[selected]; return { center: a.center, size: a.size.map((v) => Math.max(v * 1.9, 0.2)) as Vec3, azimuth: azimuth + 0.25, lift: wide ? 0 : 0.25, shift: (inset.right - inset.left) / inset.width, free: 1 - (inset.right + inset.left) / inset.width }; }
    return { center: BODY.center, size: [0.6, 1.74, 0.3] as Vec3, azimuth, shift: (inset.right - inset.left) / inset.width, free: 1 - (inset.right + inset.left) / inset.width };
  }, [selected, facing, nonce, inset, wide]);

  // Opening the outer layers shows what lies underneath, so load the organs and skeleton as soon as the slider moves.
  const shown = useMemo<SystemId[]>(() => (reveal > 0 ? [...new Set<SystemId>([...on, "skeletal", ...INNER])] : on), [on, reveal]);
  const items = useMemo(() => organs.filter((o) => shown.includes(o.system) && (reveal === 0 || anchors[o.id].center[1] > 1.72 - reveal * 0.0172 + 0.02))
    .map((o) => ({ id: o.id, name: o.name, at: anchors[o.id].center })), [shown, reveal]);
  const showLabels = labels && items.length > 0 && !(selected && !wide);
  const onPick = (p: Pick) => { const o = organByFile(p.file); if (o) select(o); else if (p.part !== "Covering") { setPart(p); setHover(null); } };
  const setMode = (m: Mode) => { setSkin(MODES[m].skin); setOn(MODES[m].systems); setReveal(0); setPart(null); setHover(null); if (selected) select(null); };
  const hits = q.trim() ? [...organs.map((o) => ({ kind: "Organ", id: o.id as string, name: o.name, hay: `${o.name} ${o.latin}` })), ...systems.map((s) => ({ kind: "System", id: s.id as string, name: s.name, hay: `${s.name} ${s.structures.join(" ")}` }))].filter((h) => h.hay.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 6) : [];
  const goHit = (h?: (typeof hits)[number]) => { if (!h) return; if (h.kind === "Organ") select(h.id as OrganId); else { select(null); setOn([h.id as SystemId]); setSkin("faint"); setQ(""); setDock(false); } };
  const tip = hover && (organByFile(hover.file) ? getOrgan(organByFile(hover.file)!)!.name : null);

  const dockBody = (
    <div className="space-y-5">
      <div className="relative">
        <Search className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted" aria-hidden />
        <input className="field pl-9!" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") goHit(hits[0]); }} placeholder="Find an organ or system" aria-label="Find an organ or system" />
        {q.trim() && <ul className="absolute inset-x-0 top-12 z-20 rounded-lg border border-line bg-deep p-1 shadow-2xl">{hits.map((h) => <li key={h.id}><button className="flex w-full justify-between rounded-md px-3 py-2 text-left hover:bg-raise" onClick={() => goHit(h)}>{h.name}<span className="text-sm text-muted">{h.kind}</span></button></li>)}{!hits.length && <li className="px-3 py-2 text-muted">No match. Try &ldquo;kidneys&rdquo;.</li>}</ul>}
      </div>
      <fieldset><legend className="mb-2 font-semibold">View</legend>
        <div className="grid grid-cols-2 gap-1.5">{(Object.keys(MODES) as Mode[]).map((m) => <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)} className={`rounded-lg border px-3 py-2 text-[15px] transition-colors ${mode === m ? "border-cyan bg-cyan/15 text-text" : "border-line text-muted hover:border-blue hover:text-text"}`}>{MODES[m].label}</button>)}</div>
      </fieldset>
      <fieldset><legend className="mb-1 font-semibold">Body systems</legend>
        <ul>{systems.map((s) => { const v = shown.includes(s.id), I = v ? Eye : EyeOff; return (
          <li key={s.id}><button aria-pressed={v} onClick={() => { setOn(v ? shown.filter((x) => x !== s.id) : [...shown, s.id]); setReveal(0); setSkin("faint"); setPart(null); if (v && selected && getOrgan(selected)!.system === s.id) select(null); }} className={`flex min-h-10 w-full items-center gap-2.5 rounded-lg px-2 text-left text-[15px] transition-colors hover:bg-raise/60 ${v ? "" : "text-muted"}`}>
            <span className="size-2.5 rounded-full" style={{ background: s.color, opacity: v ? 1 : 0.3 }} aria-hidden /><span className="flex-1">{s.name.replace(" system", "")}</span><I className="size-4" aria-hidden />
          </button></li>); })}</ul>
      </fieldset>
      {(skin === "solid" || on.includes("muscular")) && (
        <div><div className="flex justify-between"><label htmlFor="reveal" className="font-semibold">Look beneath</label><span className="font-mono text-sm text-cyan">{reveal}%</span></div>
          <input id="reveal" type="range" className="range" min={0} max={100} value={reveal} style={{ "--fill": `${reveal}%` } as React.CSSProperties} onChange={(e) => setReveal(Number(e.target.value))} />
          <p className="text-sm text-muted">Lifts the {skin === "solid" ? "skin" : "muscles"} away from head to toe.</p></div>
      )}
      {on.includes("nervous") && <p className="flex gap-2 text-sm text-muted"><Info className="mt-0.5 size-4 shrink-0 text-cyan" aria-hidden />The spinal cord and body nerves are schematic, not taken from a scan.</p>}
    </div>
  );
  return (
    <div ref={root} className="relative h-[calc(100dvh-4rem)] overflow-hidden bg-[radial-gradient(60%_55%_at_50%_45%,#12265699,transparent)] lg:h-dvh">
      <h1 className="sr-only">Explore the body</h1>
      <Stage controls={controls} view={view} clock={clock} onMiss={() => setPart(null)} label="Interactive 3D human body. Use the organ search, view buttons and system list to explore without a mouse.">
        <BodyScene skin={skin} systems={shown} selected={selected} part={part} revealY={reveal > 0 ? 1.74 - reveal * 0.0174 : null} clock={clock} pickable onPick={onPick} onHover={(p) => setHover(p?.part === "Covering" ? null : p)} />
        <Platform />
        {showLabels && <LabelProjector items={items} host={host} inset={inset} />}
      </Stage>
      {showLabels && <LabelLayer items={items} host={host} onSelect={(id) => select(id as OrganId)} active={selected} />}
      <LoadingVeil />

      <aside aria-label="View controls" className="panel absolute top-4 bottom-4 left-4 hidden w-66 overflow-y-auto p-4 lg:block">{dockBody}</aside>
      <button className="btn btn-ghost absolute top-3 left-3 bg-ink/80! lg:hidden" aria-expanded={dock} onClick={() => setDock(true)}><SlidersHorizontal className="size-4.5" />Layers</button>
      <AnimatePresence>{dock && <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "tween", duration: 0.25 }} className="absolute inset-x-0 bottom-0 z-30 max-h-[80%] overflow-y-auto rounded-t-2xl border-t border-blue/50 bg-deep p-5 lg:hidden"><div className="mb-3 flex items-center justify-between"><h2 className="text-lg">Layers and views</h2><button className="icon-btn" aria-label="Close" onClick={() => setDock(false)}><X className="size-5" /></button></div>{dockBody}</motion.div>}</AnimatePresence>

      <div role="toolbar" aria-label="Camera" className={`panel absolute left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 p-1.5 bottom-5 ${selected ? "max-lg:hidden" : ""} ${wide ? (selected ? "lg:ml-[-60px]" : "lg:ml-[140px]") : ""}`}>
        {(["front", "back"] as const).map((f) => <button key={f} aria-pressed={facing === f} onClick={() => { setFacing(f); setNonce((n) => n + 1); }} className={`min-h-10 rounded-lg px-3 text-[15px] font-medium capitalize ${facing === f ? "bg-blue/25 text-text" : "text-muted hover:text-text"}`}>{f}</button>)}
        <span className="mx-1 h-6 w-px bg-line" aria-hidden />
        {[{ l: "Zoom in", I: Plus, f: () => void controls.current?.dolly(controls.current.distance * 0.25, true) }, { l: "Zoom out", I: Minus, f: () => void controls.current?.dolly(-controls.current.distance * 0.3, true) }, { l: "Reset view", I: RotateCcw, f: () => { setFacing("front"); setNonce((n) => n + 1); if (selected) select(null); } }].map(({ l, I, f }) => <button key={l} aria-label={l} title={l} onClick={f} className="grid size-10 place-items-center rounded-lg text-muted hover:bg-raise hover:text-cyan"><I className="size-4.5" /></button>)}
        <button aria-label="Show labels" title="Labels" aria-pressed={labels} onClick={() => setSettings({ labels: !labels })} className={`grid size-10 place-items-center rounded-lg hover:bg-raise ${labels ? "text-cyan" : "text-muted"}`}><Tags className="size-4.5" /></button>
      </div>

      {(part || hover) && !(selected && !wide) && (
        <div role="status" className={`pointer-events-none absolute top-4 left-1/2 z-10 -translate-x-1/2 ${wide ? (selected ? "lg:ml-[-60px]" : "lg:ml-[140px]") : ""}`}>
          <div className="panel pointer-events-auto flex items-center gap-3 px-4 py-2 whitespace-nowrap max-sm:mt-14">
            <div><p className="font-semibold">{hover ? tip ?? prettyPart(hover.part) : prettyPart(part!.part)}</p><p className="text-sm text-muted">{(() => { const p = hover ?? part!, s = systemOf(p.file); return tip ? "Click for details" : s ? systems.find((x) => x.id === s)!.name : "Body surface"; })()}</p></div>
            {part && !hover && <button aria-label="Clear selection" onClick={() => setPart(null)} className="p-1 text-muted hover:text-text"><X className="size-4" /></button>}
          </div>
        </div>
      )}
      <AnimatePresence>{selected && (
        <motion.section key="panel" aria-label="Organ information" initial={{ opacity: 0, x: wide ? 40 : 0, y: wide ? 0 : 80 }} animate={{ opacity: 1, x: 0, y: 0 }} exit={{ opacity: 0, x: wide ? 40 : 0, y: wide ? 0 : 80 }} transition={{ duration: 0.28 }}
          className="panel absolute z-20 overflow-hidden bg-deep/90! max-lg:inset-x-0 max-lg:bottom-0 max-lg:h-[54%] max-lg:rounded-b-none lg:top-4 lg:right-4 lg:bottom-4 lg:w-96">
          <OrganPanel id={selected} onClose={() => select(null)} onSelect={select} />
        </motion.section>
      )}</AnimatePresence>
    </div>
  );
}
