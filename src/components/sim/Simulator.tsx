"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Copy, FlaskConical, Info, RotateCcw, TrendingDown, TrendingUp } from "lucide-react";
import { LazyBeforeAfter, LazySystemsFigure } from "@/components/Lazy";
import { Notice, Segmented, Slider, Switch } from "@/components/ui";
import { getLesson, getSource, systemName } from "@/lib/content";
import { DEFAULT_AFTER, DEFAULT_BEFORE, NUTRITION_PRESETS, RULES, simulate, STRESS_POINTS, WEIGHTS, type Insight, type Lifestyle, type NutritionPreset, type SimulationResult } from "@/lib/simulation";
import { useStore } from "@/lib/store";
import type { SystemId } from "@/lib/types";
import { useLearningTimer } from "@/lib/use-learning-timer";

function Controls({ v, set }: { v: Lifestyle; set: (p: Partial<Lifestyle>) => void }) {
  const preset = (n: NutritionPreset) => set({ nutrition: n, ...(n === "custom" ? {} : NUTRITION_PRESETS[n]) });
  return (
    <div className="grid gap-x-10 gap-y-7 xl:grid-cols-2">
      <div className="space-y-4"><Segmented label="Sleep per night" value={v.sleepHours} options={[4, 5, 6, 7, 8, 9].map((n) => ({ value: n, label: `${n} h` }))} onChange={(sleepHours) => set({ sleepHours })} />
        <Segmented label="Sleep schedule" value={v.regularity} options={[{ value: "irregular", label: "Irregular" }, { value: "mostly", label: "Mostly regular" }, { value: "regular", label: "Regular" }]} onChange={(regularity) => set({ regularity })} /></div>
      <div className="space-y-4"><Segmented label="Physical activity" value={v.activity} options={[{ value: "sedentary", label: "Sedentary" }, { value: "light", label: "Light" }, { value: "moderate", label: "Moderate" }, { value: "high", label: "High" }]} onChange={(activity) => set({ activity })} />
        <Segmented label="Stress" value={v.stress} options={[{ value: "low", label: "Low" }, { value: "moderate", label: "Moderate" }, { value: "high", label: "High" }]} onChange={(stress) => set({ stress })} /></div>
      <div className="space-y-4"><Slider label="Daily drinks" value={v.water} min={0.5} max={5} step={0.1} format={(n) => `${n.toFixed(1)} L`} onChange={(water) => set({ water })} />
        <Slider label="Reference to compare with" value={v.waterReference} min={1.5} max={4} step={0.1} format={(n) => `${n.toFixed(1)} L`} onChange={(waterReference) => set({ waterReference })} hint="US guidance works out at about 2.2 L for women and 3.0 L for men from drinks. Needs vary." /></div>
      <div className="space-y-4"><Segmented<NutritionPreset> label="Nutrition" value={v.nutrition} options={[{ value: "balanced", label: "Balanced" }, { value: "processed", label: "High processed food" }, { value: "lowproduce", label: "Low fruit and veg" }, { value: "custom", label: "Custom" }]} onChange={preset} />
        {v.nutrition === "custom" && <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
          <Slider label="Fruit and vegetable portions" value={v.portions} min={0} max={10} step={1} format={(n) => `${n} a day`} onChange={(portions) => set({ portions })} />
          <Slider label="Ultra-processed share of diet" value={v.processed} min={0} max={100} step={5} format={(n) => `${n}%`} onChange={(processed) => set({ processed })} />
          <Switch label="Mostly whole grains" checked={v.wholegrain} onChange={(wholegrain) => set({ wholegrain })} /></motion.div>}</div>
    </div>
  );
}
function InsightList({ items, up, onFocus, active }: { items: Insight[]; up: boolean; active: string | null; onFocus: (i: Insight) => void }) {
  const I = up ? TrendingUp : TrendingDown;
  return (
    <ul className="space-y-2">{items.map((x) => (
      <li key={x.id} className={`rounded-xl border p-4 transition-colors ${active === x.id ? "border-cyan bg-cyan/8" : "border-line"}`}>
        <h4 className="flex gap-2 font-semibold"><I className={`mt-0.5 size-5 shrink-0 ${up ? "text-good" : "text-warn"}`} aria-hidden />{x.title}</h4>
        <p className="mt-1 text-[15px]">{x.text}</p>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm"><button className="link" onClick={() => onFocus(x)}>Show {x.systems.map((s) => systemName(s).replace(" system", "").toLowerCase()).slice(0, 2).join(" and ")} on the body</button><a className="text-muted hover:text-text" href={getSource(x.source).url} target="_blank" rel="noreferrer">Source: {getSource(x.source).org}</a></div>
      </li>))}</ul>
  );
}
export function Simulator() {
  const [side, setSide] = useState<"before" | "after">("before"), [before, setBefore] = useState(DEFAULT_BEFORE), [after, setAfter] = useState(DEFAULT_AFTER);
  const [result, setResult] = useState<{ r: SimulationResult; key: string; after: Lifestyle } | null>(null), [scanning, setScanning] = useState(false), [focus, setFocus] = useState<{ id: string; systems: SystemId[] } | null>(null);
  const out = useRef<HTMLDivElement>(null), timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const { addSimulation, toast } = useStore.getState(), calm = useStore((s) => s.settings.reduceMotion);
  useLearningTimer();
  const key = JSON.stringify([before, after]), stale = result && result.key !== key;
  const run = () => {
    clearTimeout(timer.current); setScanning(true); setFocus(null);
    timer.current = setTimeout(() => {
      const r = simulate(before, after); setResult({ r, key, after }); setScanning(false); addSimulation(before, after, { before: r.before, after: r.after });
      setTimeout(() => { out.current?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" }); out.current?.focus({ preventScroll: true }); }, 60);
    }, calm ? 0 : 900);
  };
  const reset = () => { clearTimeout(timer.current); setBefore(DEFAULT_BEFORE); setAfter(DEFAULT_AFTER); setResult(null); setScanning(false); setFocus(null); setSide("before"); toast("Simulation reset"); };
  const systems = focus?.systems ?? result?.r.systems ?? [];
  const cur = side === "before" ? before : after;
  const parts = result ? ([["Sleep", "sleep"], ["Activity", "activity"], ["Nutrition", "nutrition"], ["Hydration", "hydration"], ["Stress level", "stress"]] as const).map(([label, id]) => ({ label, max: WEIGHTS[id] * 100, got: WEIGHTS[id] * (id === "stress" ? STRESS_POINTS[result.after.stress] : result.r.after[id]) })) : [];
  return (
    <>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <section className="panel p-5 sm:p-7" aria-label="Lifestyle settings">
          <div className="mb-7 flex flex-wrap items-center gap-3">
            <div role="group" aria-label="Which scenario to edit" className="grid flex-1 grid-cols-2 gap-1 rounded-xl bg-ink/60 p-1 sm:max-w-sm">
              {(["before", "after"] as const).map((s) => <button key={s} aria-pressed={side === s} onClick={() => setSide(s)} className={`min-h-11 rounded-lg font-semibold capitalize transition-colors ${side === s ? (s === "before" ? "bg-purple/40 text-text" : "bg-cyan/25 text-text") : "text-muted hover:text-text"}`}>{s}</button>)}
            </div>
            {side === "after" && <button className="btn btn-ghost" onClick={() => setAfter(before)}><Copy className="size-4" />Start from before</button>}
          </div>
          <Controls key={side} v={cur} set={(p) => (side === "before" ? setBefore({ ...before, ...p }) : setAfter({ ...after, ...p }))} />
          <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-line pt-5">
            {side === "before" && <button className="btn btn-ghost" onClick={() => setSide("after")}>Set up after<ArrowRight className="size-4" /></button>}
            <button className="btn btn-primary" onClick={run} disabled={scanning}><FlaskConical className="size-4.5" />{scanning ? "Running" : "Run simulation"}</button>
            <button className="btn btn-ghost" onClick={reset}><RotateCcw className="size-4" />Reset simulation</button>
            {stale && !scanning && <p role="status" className="text-[15px] text-warn">Settings changed. Run again to update.</p>}
          </div>
        </section>
        <div className="panel relative h-96 overflow-hidden bg-[radial-gradient(circle_at_50%_45%,#17306d,transparent_70%)] xl:h-auto xl:min-h-[34rem]">
          <LazySystemsFigure systems={systems} scanning={scanning} />
          <p className="pointer-events-none absolute inset-x-4 bottom-3 text-center text-[15px] text-muted" role="status">{scanning ? "Applying the teaching rules" : systems.length ? systems.map((s) => systemName(s).replace(" system", "")).join(", ") : "Run a simulation to see which body systems are involved"}</p>
        </div>
      </div>
      <div ref={out} tabIndex={-1} className="scroll-mt-20 outline-none">
        {result && (
          <motion.div key={result.key} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mt-10 space-y-10">
            <Notice tone="warn"><strong>Illustrative simulation.</strong> These numbers show how closely habits match general guidance under simple rules we wrote for teaching. They aren&apos;t a health score and say nothing about your risk of disease.</Notice>
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
              <section className="panel p-5 sm:p-6"><h2 className="mb-3 text-xl">Before and after</h2><LazyBeforeAfter before={result.r.before} after={result.r.after} /></section>
              <section className="panel p-5 sm:p-6"><h2 className="text-xl">What makes up the after value</h2><p className="mt-1 mb-5 text-[15px] text-muted">Points each habit adds to general habits, out of its maximum.</p>
                <ul className="space-y-4">{parts.map((p) => <li key={p.label}><div className="mb-1.5 flex justify-between text-[15px]"><span>{p.label}</span><span className="tabular-nums">{p.got.toFixed(0)} <span className="text-muted">of {p.max}</span></span></div><div className="h-2.5 rounded bg-line" style={{ width: `${(p.max / 25) * 100}%` }}><motion.div className="h-full rounded bg-[#1fa9cf]" initial={{ width: 0 }} animate={{ width: `${(p.got / p.max) * 100}%` }} transition={{ duration: 0.9 }} /></div></li>)}</ul>
                <p className="mt-5 border-t border-line pt-4">General habits: <strong className="text-lg">{result.r.after.wellness}</strong> <span className="text-muted">of 100, was {result.r.before.wellness}</span></p></section>
            </div>
            <div className="grid gap-x-8 gap-y-10 lg:grid-cols-2">
              <section><h2 className="mb-4 text-2xl">Positive changes</h2>{result.r.positives.length ? <InsightList up items={result.r.positives} active={focus?.id ?? null} onFocus={(i) => setFocus({ id: i.id, systems: i.systems })} /> : <p className="text-muted">Nothing moved up between these two scenarios.</p>}</section>
              <section className="space-y-8">
                {result.r.negatives.length > 0 && <div><h2 className="mb-4 text-2xl">Changes in the other direction</h2><InsightList up={false} items={result.r.negatives} active={focus?.id ?? null} onFocus={(i) => setFocus({ id: i.id, systems: i.systems })} /></div>}
                <div><h2 className="mb-3 text-2xl">Areas for improvement</h2>{result.r.improvements.length ? <ul className="divide-y divide-line">{result.r.improvements.map((i) => <li key={i.id} className="flex justify-between py-2.5"><span>{i.label}</span><span className="text-muted tabular-nums">{i.value} of 100</span></li>)}</ul> : <p className="text-muted">Every habit in this scenario is already close to the general guidance used here.</p>}</div>
                <div><h2 className="mb-3 text-2xl">What to learn next</h2><ul className="space-y-2.5">{result.r.actions.map((a) => <li key={a.lesson}><Link href={`/learn/${a.lesson}`} className="group flex items-start gap-2"><ArrowRight className="mt-1 size-4 shrink-0 text-cyan" /><span><span className="link">{a.text}</span><span className="block text-sm text-muted">Lesson: {getLesson(a.lesson)?.title}</span></span></Link></li>)}</ul></div>
                {result.r.notes.map((n) => <Notice key={n}>{n}</Notice>)}
              </section>
            </div>
          </motion.div>
        )}
      </div>
      <details className="panel mt-10 p-5 sm:p-6"><summary className="flex items-center gap-2 text-lg font-semibold"><Info className="size-5 text-cyan" aria-hidden />How the rules work</summary>
        <p className="mt-3 max-w-prose text-muted">Every number comes from these five rules. There is no hidden model.</p>
        <dl className="mt-4 divide-y divide-line">{RULES.map((r) => <div key={r.id} className="grid gap-x-8 gap-y-1 py-4 md:grid-cols-[11rem_1fr]"><dt className="font-semibold">{r.title}</dt><dd><p>{r.rule}</p><p className="mt-1 text-[15px] text-muted">{r.basis} <a className="link" href={getSource(r.source).url} target="_blank" rel="noreferrer">{getSource(r.source).org}</a></p></dd></div>)}</dl></details>
    </>
  );
}
