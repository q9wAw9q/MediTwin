"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Heart, Info, Volume2, VolumeX, X } from "lucide-react";
import { getSource } from "@/lib/content";
import { useStore } from "@/lib/store";
import { useBrowser } from "@/lib/use-media";

export function PageHead({ title, children, aside }: { title: string; children?: ReactNode; aside?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
      <div className="max-w-2xl"><h1 className="text-3xl sm:text-4xl">{title}</h1>{children && <p className="mt-3 text-lg text-muted">{children}</p>}</div>
      {aside}
    </header>
  );
}
export const Page = ({ children, wide }: { children: ReactNode; wide?: boolean }) => <div className={`mx-auto w-full ${wide ? "max-w-[88rem]" : "max-w-6xl"} px-4 py-8 sm:px-8 sm:py-10`}>{children}</div>;

/** Inline note used wherever results or content could be mistaken for medical advice. */
export function Notice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "warn" }) {
  return (
    <div className={`flex gap-3 rounded-xl border px-4 py-3 text-[15px] ${tone === "warn" ? "border-warn/40 bg-warn/10" : "border-blue/35 bg-blue/10"}`}>
      <Info className={`mt-0.5 size-5 shrink-0 ${tone === "warn" ? "text-warn" : "text-cyan"}`} aria-hidden /><div>{children}</div>
    </div>
  );
}
export function Sources({ ids, title = "Sources" }: { ids: string[]; title?: string }) {
  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold text-muted">{title}</h3>
      <ul className="space-y-1.5 text-[15px]">
        {ids.map(getSource).map((s) => <li key={s.id}><a className="link inline-flex items-baseline gap-1" href={s.url} target="_blank" rel="noreferrer">{s.title}<ArrowUpRight className="size-3.5 shrink-0 self-center" aria-hidden /></a> <span className="text-muted">{s.org}</span></li>)}
      </ul>
    </div>
  );
}
export function Bar({ value, color = "var(--color-cyan)", label }: { value: number; color?: string; label: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} className="h-1.5 overflow-hidden rounded-full bg-line">
      <motion.div className="h-full rounded-full" style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${value}%` }} transition={{ duration: 0.8, ease: "easeOut" }} />
    </div>
  );
}
/** Accessible single-choice control built on native radios. */
export function Segmented<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-2 font-medium">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <label key={o.value} className={`relative min-w-11 cursor-pointer rounded-lg border px-3 py-2 text-center text-[15px] transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-cyan ${value === o.value ? "border-cyan bg-cyan/15 text-text" : "border-line text-muted hover:border-blue hover:text-text"}`}>
            <input type="radio" name={name} className="sr-only" checked={value === o.value} onChange={() => onChange(o.value)} />{o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
export function Slider({ label, value, min, max, step, format, onChange, hint }: { label: string; value: number; min: number; max: number; step: number; format: (v: number) => string; onChange: (v: number) => void; hint?: string }) {
  const id = useId();
  return (
    <div>
      <div className="flex items-baseline justify-between"><label htmlFor={id} className="font-medium">{label}</label><output htmlFor={id} className="font-mono text-[15px] text-cyan">{format(value)}</output></div>
      <input id={id} type="range" className="range" min={min} max={max} step={step} value={value} aria-valuetext={format(value)} style={{ "--fill": `${((value - min) / (max - min)) * 100}%` } as React.CSSProperties} onChange={(e) => onChange(Number(e.target.value))} />
      {hint && <p className="text-sm text-muted">{hint}</p>}
    </div>
  );
}
export function Switch({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex w-full items-center justify-between gap-4 py-2 text-left">
      <span><span className="font-medium">{label}</span>{hint && <span className="block text-sm text-muted">{hint}</span>}</span>
      <span aria-hidden className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? "bg-blue" : "bg-line"}`}><span className={`absolute top-0.5 size-5 rounded-full bg-white transition-[left] ${checked ? "left-[22px]" : "left-0.5"}`} /></span>
    </button>
  );
}
export function FavButton({ kind, id, name }: { kind: "organ" | "lesson"; id: string; name: string }) {
  const on = useStore((s) => (kind === "organ" ? (s.favouriteOrgans as string[]) : s.favouriteLessons).includes(id));
  const { toggleOrgan, toggleLesson, toast } = useStore.getState();
  return (
    <button className="icon-btn" aria-pressed={on} aria-label={on ? `Remove ${name} from favourites` : `Save ${name} to favourites`} title={on ? "Saved" : "Save"}
      onClick={() => { if (kind === "organ") toggleOrgan(id as never); else toggleLesson(id); toast(on ? "Removed from favourites" : "Saved to favourites", name); }}>
      <Heart className={`size-5 ${on ? "fill-cyan" : ""}`} />
    </button>
  );
}
/** Reads text aloud with the browser's speech engine. */
export function SpeakButton({ text, compact }: { text: string; compact?: boolean }) {
  const [on, setOn] = useState(false), ok = useBrowser(() => "speechSynthesis" in window), alive = useRef(false);
  const rate = useStore((s) => s.settings.voiceRate), toast = useStore((s) => s.toast);
  useEffect(() => { return () => { if (alive.current) window.speechSynthesis.cancel(); }; }, []);
  useEffect(() => { if (alive.current) { window.speechSynthesis.cancel(); alive.current = false; setOn(false); } }, [text]);
  const go = () => {
    const sy = window.speechSynthesis;
    if (on) { sy.cancel(); alive.current = false; setOn(false); return; }
    sy.cancel();
    // Browsers cut long utterances off, so speak sentence by sentence.
    const parts = text.replace(/[*_#|]/g, "").match(/[^.!?]+[.!?]*/g) ?? [text];
    parts.forEach((p, i) => {
      const u = new SpeechSynthesisUtterance(p.trim()); u.rate = rate; u.lang = "en-GB";
      if (i === parts.length - 1) u.onend = () => { alive.current = false; setOn(false); };
      u.onerror = (e) => { if (e.error !== "interrupted" && e.error !== "canceled" && alive.current) { alive.current = false; setOn(false); toast("Voice isn't available", "Your browser has no speech voice installed."); } };
      sy.speak(u);
    });
    alive.current = true; setOn(true);
  };
  if (!ok) return null;
  const I = on ? VolumeX : Volume2;
  return compact
    ? <button className="icon-btn" aria-pressed={on} aria-label={on ? "Stop reading aloud" : "Read aloud"} title={on ? "Stop" : "Listen"} onClick={go}><I className="size-5" /></button>
    : <button className="btn btn-ghost" aria-pressed={on} onClick={go}><I className="size-4.5" />{on ? "Stop" : "Listen"}</button>;
}
export function Empty({ title, children, action }: { title: string; children: ReactNode; action?: { href: string; label: string } }) {
  return (
    <div className="rounded-xl border border-dashed border-line px-6 py-8 text-center">
      <p className="font-semibold">{title}</p><p className="mx-auto mt-1 max-w-sm text-[15px] text-muted">{children}</p>
      {action && <Link href={action.href} className="btn btn-ghost mt-4">{action.label}</Link>}
    </div>
  );
}
export function Toasts() {
  const { toasts, dismiss } = useStore();
  return (
    <div aria-live="polite" className="pointer-events-none fixed right-4 bottom-4 z-[80] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div key={t.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 24 }} className="pointer-events-auto flex items-start justify-between gap-3 rounded-xl border border-blue/50 bg-raise px-4 py-3 shadow-2xl shadow-ink">
            <div><p className="font-semibold">{t.title}</p>{t.text && <p className="text-[15px] text-muted">{t.text}</p>}</div>
            <button onClick={() => dismiss(t.id)} aria-label="Dismiss" className="-mr-1 p-1 text-muted hover:text-text"><X className="size-4" /></button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
