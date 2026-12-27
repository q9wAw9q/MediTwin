"use client";
import Link from "next/link";
import { useState } from "react";
import { Lock, Trophy } from "lucide-react";
import { LazyDailyBars } from "@/components/Lazy";
import { CategoryBars } from "@/components/CategoryBars";
import { Bar, Empty, FavButton } from "@/components/ui";
import { getLesson, getOrgan, lessons, organs } from "@/lib/content";
import { ACHIEVEMENTS, lastDays, levelOf, quizAccuracy, streak, totalSeconds, totalXp } from "@/lib/progress";
import { useStore } from "@/lib/store";
import type { Category } from "@/lib/types";

export const ago = (iso: string) => { const m = Math.round((Date.now() - Date.parse(iso)) / 60000); return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : new Date(iso).toLocaleDateString("en", { day: "numeric", month: "short" }); };
const dur = (s: number) => (s < 3600 ? `${Math.round(s / 60)} min` : `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min`);
const CATS = [...new Set(lessons.map((l) => l.category))] as Category[];
export function ProgressView() {
  const p = useStore(), [range, setRange] = useState<14 | 30>(14), [field, setField] = useState<"xp" | "minutes">("xp");
  if (!p.hydrated) return <div className="space-y-5"><div className="skeleton h-28" /><div className="skeleton h-72" /></div>;
  const xp = totalXp(p), lv = levelOf(xp), st = streak(p.days), acc = quizAccuracy(p.quizzes), recent = Object.entries(p.lessons).sort((a, b) => b[1].localeCompare(a[1])).slice(0, 5);
  const badges = ACHIEVEMENTS.map((a) => { const [v, t] = a.progress(p); return { ...a, v: Math.min(v, t), t, on: v >= t }; });
  const stats = [["Organs explored", `${Object.keys(p.organs).length} of ${organs.length}`], ["Lessons completed", `${Object.keys(p.lessons).length} of ${lessons.length}`], ["Quiz accuracy", acc === null ? "No quizzes yet" : `${acc}%`], ["Learning streak", `${st} day${st === 1 ? "" : "s"}`], ["Learning time", dur(totalSeconds(p))], ["Achievements", `${badges.filter((b) => b.on).length} of ${badges.length}`]];
  return (
    <div className="space-y-12">
      <section className="panel p-5 sm:p-6"><div className="mb-2 flex items-baseline justify-between"><h2 className="text-2xl">Level {lv.level}</h2><p className="text-muted">{lv.need - lv.into} XP to level {lv.level + 1}</p></div><Bar label="Progress to next level" value={(lv.into / lv.need) * 100} color="var(--color-violet)" />
        <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3">{stats.map(([l, v]) => <div key={l}><dt className="text-[15px] text-muted">{l}</dt><dd className={v.length > 11 ? "text-lg font-semibold" : "text-2xl font-semibold"}>{v}</dd></div>)}</dl></section>
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="panel p-5 sm:p-6"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl">Activity over time</h2><div className="flex flex-wrap gap-1.5">{(["xp", "minutes"] as const).map((f) => <button key={f} className="chip" aria-pressed={field === f} onClick={() => setField(f)}>{f === "xp" ? "XP" : "Minutes"}</button>)}{([14, 30] as const).map((r) => <button key={r} className="chip" aria-pressed={range === r} onClick={() => setRange(r)}>{r} days</button>)}</div></div>
          {xp || totalSeconds(p) >= 60 ? <LazyDailyBars key={field} data={lastDays(p.days, range)} field={field} unit={field === "xp" ? "XP" : "minutes"} title={field === "xp" ? "XP earned per day" : "Minutes of learning per day"} /> : <Empty title="No activity yet" action={{ href: "/explore", label: "Explore the body" }}>Explore an organ or finish a lesson and your days will appear here.</Empty>}</section>
        <section className="panel p-5 sm:p-6"><h2 className="mb-4 text-xl">Lessons by topic</h2><CategoryBars data={CATS.map((c) => { const all = lessons.filter((l) => l.category === c); return { name: c, done: all.filter((l) => p.lessons[l.id]).length, total: all.length }; })} /></section>
      </div>
      <section><h2 className="mb-4 text-2xl">Achievements</h2><ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">{badges.map((b) => <li key={b.id} className="flex items-center gap-4 border-b border-line/60 py-4"><span aria-hidden className={`grid size-12 shrink-0 place-items-center rounded-full border-2 ${b.on ? "border-violet bg-purple/30 text-violet" : "border-line text-line"}`}>{b.on ? <Trophy className="size-5" /> : <Lock className="size-4.5" />}</span><div className="min-w-0"><h3 className={b.on ? "" : "text-muted"}>{b.title}</h3><p className="text-[15px] text-muted">{b.text}</p>{!b.on && b.t > 1 && <p className="text-sm text-muted tabular-nums">{b.v} of {b.t}</p>}{b.on && <p className="sr-only">Unlocked</p>}</div></li>)}</ul></section>
      <div className="grid gap-x-12 gap-y-10 lg:grid-cols-2">
        <section><h2 className="mb-3 text-2xl">Recently completed</h2>{recent.length ? <ul className="divide-y divide-line">{recent.map(([id, at]) => <li key={id} className="flex justify-between gap-4 py-3"><Link className="link" href={`/learn/${id}`}>{getLesson(id)?.title}</Link><span className="shrink-0 text-muted">{ago(at)}</span></li>)}</ul> : <Empty title="No lessons finished yet" action={{ href: "/learn", label: "Browse lessons" }}>Most take five to nine minutes.</Empty>}</section>
        <section><h2 className="mb-3 text-2xl">Favourites</h2>{p.favouriteOrgans.length + p.favouriteLessons.length ? <ul className="divide-y divide-line">{[...p.favouriteOrgans.map((id) => ({ id, kind: "organ" as const, name: getOrgan(id)?.name, href: `/organs/${id}` })), ...p.favouriteLessons.map((id) => ({ id, kind: "lesson" as const, name: getLesson(id)?.title, href: `/learn/${id}` }))].filter((f) => f.name).map((f) => <li key={f.id} className="flex items-center justify-between py-1.5"><Link className="link" href={f.href}>{f.name}</Link><FavButton kind={f.kind} id={f.id} name={f.name!} /></li>)}</ul> : <Empty title="Nothing saved yet" action={{ href: "/organs", label: "See all organs" }}>Tap the heart on any organ or lesson to keep it here.</Empty>}</section>
      </div>
    </div>
  );
}
