"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { Activity, BookOpen, Bot, ChartNoAxesCombined, House, Layers, Menu, PersonStanding, Search, Settings, X } from "lucide-react";
import { lessons, organs, systems } from "@/lib/content";
import { useStore } from "@/lib/store";
import { levelOf, totalXp } from "@/lib/progress";
import { useSync } from "@/lib/supabase/sync";
import { Toasts } from "@/components/ui";

const NAV = [
  { href: "/", label: "Home", icon: House }, { href: "/explore", label: "Explore Body", icon: PersonStanding }, { href: "/systems", label: "Body Systems", icon: Layers },
  { href: "/simulator", label: "Health Simulator", icon: Activity }, { href: "/medi-ai", label: "Medi AI", icon: Bot }, { href: "/learn", label: "Learning Centre", icon: BookOpen },
  { href: "/progress", label: "My Progress", icon: ChartNoAxesCombined }, { href: "/settings", label: "Settings", icon: Settings },
];
const isOn = (path: string, href: string) => href === "/" ? path === "/" : path.startsWith(href) || (href === "/explore" && /^\/(organs|compare)/.test(path)) || (href === "/learn" && path === "/challenge");

function Mark() {
  return (
    <Link href="/" className="flex items-center gap-2.5 text-xl font-bold tracking-tight">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icon.svg" alt="" className="size-8" />MediTwin
    </Link>
  );
}
function Nav({ onGo }: { onGo?: () => void }) {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {NAV.map(({ href, label, icon: I }) => {
        const on = isOn(path, href);
        return (
          <Link key={href} href={href} onClick={onGo} aria-current={on ? "page" : undefined} className={`relative flex min-h-11 items-center gap-3 rounded-lg px-3 text-[15px] font-medium transition-colors ${on ? "bg-blue/18 text-text" : "text-muted hover:bg-raise/60 hover:text-text"}`}>
            <I className={`size-5 ${on ? "text-cyan" : ""}`} aria-hidden />{label}
          </Link>
        );
      })}
    </nav>
  );
}
function LevelCard() {
  const days = useStore((s) => s.days), hydrated = useStore((s) => s.hydrated);
  const { level, into, need } = levelOf(totalXp({ days }));
  if (!hydrated) return <div className="skeleton h-16" />;
  return (
    <Link href="/progress" className="block rounded-lg border border-line px-3 py-2.5 transition-colors hover:border-blue">
      <span className="flex justify-between text-sm"><span className="font-semibold">Level {level}</span><span className="text-muted">{into}/{need} XP</span></span>
      <span className="mt-2 block h-1 overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full bg-violet transition-[width] duration-700" style={{ width: `${(into / need) * 100}%` }} /></span>
    </Link>
  );
}

interface Hit { id: string; title: string; kind: string; href: string; terms: string }
const INDEX: Hit[] = [
  ...organs.map((o) => ({ id: `o-${o.id}`, title: o.name, kind: "Organ", href: `/explore?organ=${o.id}`, terms: `${o.name} ${o.latin} ${o.system}` })),
  ...systems.map((s) => ({ id: `s-${s.id}`, title: s.name, kind: "System", href: `/systems/${s.id}`, terms: `${s.name} ${s.structures.join(" ")}` })),
  ...lessons.map((l) => ({ id: `l-${l.id}`, title: l.title, kind: "Lesson", href: `/learn/${l.id}`, terms: `${l.title} ${l.category} ${l.summary}` })),
  ...[["Compare organs", "/compare"], ["Anatomy challenge", "/challenge"], ["My learning path", "/learn/path"], ["Health Simulator", "/simulator"], ["Medi AI", "/medi-ai"]].map(([title, href]) => ({ id: href, title, kind: "Page", href, terms: title })),
];
export function searchIndex(q: string) {
  const t = q.trim().toLowerCase();
  if (!t) return INDEX.slice(0, 10);
  const words = t.split(/\s+/);
  return INDEX.map((h) => { const n = h.title.toLowerCase(), all = h.terms.toLowerCase(); return { h, s: n === t ? 5 : n.startsWith(t) ? 4 : n.includes(t) ? 3 : words.every((w) => all.includes(w)) ? 1 : 0 }; })
    .filter((x) => x.s).sort((a, b) => b.s - a.s).map((x) => x.h).slice(0, 9);
}
function Palette({ open, close }: { open: boolean; close: () => void }) {
  const [q, setQ] = useState(""), [at, setAt] = useState(0), ref = useRef<HTMLDialogElement>(null), router = useRouter();
  const hits = useMemo(() => searchIndex(q), [q]);
  useEffect(() => { const d = ref.current!; if (open && !d.open) { setQ(""); setAt(0); d.showModal(); } if (!open && d.open) d.close(); }, [open]);
  const go = (h?: Hit) => { if (h) { close(); router.push(h.href); } };
  return (
    <dialog ref={ref} onClose={close} onClick={(e) => { if (e.target === ref.current) close(); }} aria-label="Search" className="mx-auto mt-[12vh] w-[min(38rem,calc(100vw-2rem))] rounded-2xl border border-blue/50 bg-deep p-0 text-text shadow-2xl backdrop:bg-ink/75 backdrop:backdrop-blur-sm">
      <div className="flex items-center gap-3 border-b border-line px-4"><Search className="size-5 text-muted" aria-hidden />
        <input autoFocus value={q} onChange={(e) => { setQ(e.target.value); setAt(0); }} placeholder="Search organs, systems and lessons" aria-label="Search organs, systems and lessons" role="combobox" aria-expanded aria-controls="hits" aria-activedescendant={hits[at] ? `hit-${at}` : undefined}
          className="h-14 flex-1 bg-transparent text-lg outline-none placeholder:text-muted"
          onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setAt((a) => Math.min(hits.length - 1, a + 1)); } if (e.key === "ArrowUp") { e.preventDefault(); setAt((a) => Math.max(0, a - 1)); } if (e.key === "Enter") go(hits[at]); }} />
        <button onClick={close} aria-label="Close search" className="p-2 text-muted hover:text-text"><X className="size-5" /></button>
      </div>
      <ul id="hits" role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
        {hits.map((h, i) => <li key={h.id} id={`hit-${i}`} role="option" aria-selected={i === at} onMouseEnter={() => setAt(i)} onClick={() => go(h)} className={`flex cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 ${i === at ? "bg-raise" : ""}`}><span>{h.title}</span><span className="text-sm text-muted">{h.kind}</span></li>)}
        {!hits.length && <li className="px-3 py-6 text-center text-muted">Nothing matches &ldquo;{q}&rdquo;. Try an organ, such as liver, or a topic, such as sleep.</li>}
      </ul>
    </dialog>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname(), [menu, setMenu] = useState(false), [search, setSearch] = useState(false);
  const calm = useStore((s) => s.settings.reduceMotion), full = ["/explore", "/challenge", "/medi-ai"].includes(path);
  useSync();
  useEffect(() => { void useStore.persist.rehydrate(); }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearch((v) => !v); } if (e.key === "Escape") setMenu(false); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, []);
  return (
    <MotionConfig reducedMotion={calm ? "always" : "user"}>
      <div className={`lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] ${calm ? "calm" : ""}`}>
        <a href="#main" className="sr-only z-[90] rounded-lg bg-cyan px-4 py-2 font-semibold text-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Skip to content</a>
        <aside className="sticky top-0 hidden h-dvh flex-col gap-6 border-r border-line/70 bg-ink/60 px-4 py-5 backdrop-blur lg:flex">
          <Mark />
          <button onClick={() => setSearch(true)} className="field flex items-center gap-2 text-left text-muted hover:border-blue"><Search className="size-4" aria-hidden />Search<kbd className="ml-auto rounded border border-line px-1.5 font-mono text-xs">Ctrl K</kbd></button>
          <Nav /><div className="mt-auto space-y-3"><LevelCard /><p className="px-1 text-[13px] leading-snug text-muted">For education only. MediTwin doesn&apos;t give medical advice.</p></div>
        </aside>
        <div className="flex min-h-dvh min-w-0 flex-col">
          <header className="sticky top-0 z-50 flex h-16 shrink-0 items-center justify-between border-b border-line/70 bg-ink/85 px-4 backdrop-blur lg:hidden">
            <Mark /><div className="flex gap-2"><button className="icon-btn" aria-label="Search" onClick={() => setSearch(true)}><Search className="size-5" /></button><button className="icon-btn" aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X className="size-5" /> : <Menu className="size-5" />}</button></div>
          </header>
          <AnimatePresence>{menu && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 top-16 z-40 overflow-y-auto bg-ink/97 p-4 lg:hidden"><Nav onGo={() => setMenu(false)} /><div className="mt-6"><LevelCard /></div><p className="mt-4 text-sm text-muted">For education only. MediTwin doesn&apos;t give medical advice.</p></motion.div>
          )}</AnimatePresence>
          <motion.main id="main" key={path} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }} className="min-w-0 flex-1">{children}</motion.main>
          {!full && <footer className="mx-auto w-full max-w-6xl px-4 pt-8 pb-10 text-sm text-muted sm:px-8">Anatomy models: BodyParts3D, © The Database Center for Life Science, CC BY 4.0, simplified. <Link className="link" href="/settings#credits">Credits and model limits</Link></footer>}
        </div>
      </div>
      <Palette open={search} close={() => setSearch(false)} /><Toasts />
    </MotionConfig>
  );
}
