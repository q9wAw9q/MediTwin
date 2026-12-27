"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Award, Check, Clock, Route, Target } from "lucide-react";
import { lessons } from "@/lib/content";
import { studyMinutes } from "@/lib/learning-path";
import { useStore } from "@/lib/store";
import type { Category, Lesson, Level } from "@/lib/types";
import { FavButton } from "@/components/ui";

const CATS = [...new Set(lessons.map((l) => l.category))] as Category[], LEVELS: Level[] = ["Beginner", "Intermediate", "Advanced"];
export function LessonRow({ l }: { l: Lesson }) {
  const done = useStore((s) => !!s.lessons[l.id]);
  return (
    <li className="group flex items-center gap-3 py-3">
      <span aria-hidden className={`grid size-8 shrink-0 place-items-center rounded-full border ${done ? "border-good bg-good/15 text-good" : "border-line text-transparent"}`}><Check className="size-4" /></span>
      <Link href={`/learn/${l.id}`} className="min-w-0 flex-1"><span className="font-semibold group-hover:text-cyan">{l.title}</span>{done && <span className="sr-only"> (completed)</span>}<span className="block text-[15px] text-muted">{l.summary}</span><span className="mt-0.5 flex items-center gap-3 text-sm text-muted"><span>{l.level}</span><span className="flex items-center gap-1"><Clock className="size-3.5" aria-hidden />{studyMinutes(l)} min</span></span></Link>
      <FavButton kind="lesson" id={l.id} name={l.title} />
    </li>
  );
}
export function Library() {
  const [level, setLevel] = useState<Level | "All">("All"), [cat, setCat] = useState<Category | "All">("All"), done = useStore((s) => s.lessons);
  const shown = useMemo(() => CATS.filter((c) => cat === "All" || c === cat).map((c) => ({ c, items: lessons.filter((l) => l.category === c && (level === "All" || l.level === level)) })), [cat, level]);
  return (
    <>
      <div className="mb-10 grid gap-4 md:grid-cols-2">
        <Link href="/learn/path" className="panel panel-link flex items-center gap-4 p-5"><Route className="size-8 shrink-0 text-violet" aria-hidden /><span><span className="block text-lg font-semibold">My learning path</span><span className="text-muted">Pick an interest and get a week-by-week plan.</span></span></Link>
        <Link href="/challenge" className="panel panel-link flex items-center gap-4 p-5"><Target className="size-8 shrink-0 text-cyan" aria-hidden /><span><span className="block text-lg font-semibold">Anatomy challenge</span><span className="text-muted">Find ten organs on the 3D body against the clock.</span></span></Link>
      </div>
      <div className="mb-8 space-y-3">
        <div role="group" aria-label="Category" className="flex flex-wrap gap-1.5">{(["All", ...CATS] as const).map((c) => <button key={c} className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{c === "All" ? "All topics" : c}</button>)}</div>
        <div role="group" aria-label="Level" className="flex flex-wrap gap-1.5">{(["All", ...LEVELS] as const).map((l) => <button key={l} className="chip" aria-pressed={level === l} onClick={() => setLevel(l)}>{l === "All" ? "Any level" : l}</button>)}</div>
      </div>
      <div className="grid gap-x-12 gap-y-10 lg:grid-cols-2">{shown.map(({ c, items }) => { const all = lessons.filter((l) => l.category === c), n = all.filter((l) => done[l.id]).length, full = n === all.length; return (
        <section key={c}><div className="flex items-baseline justify-between border-b border-line pb-2"><h2 className="text-xl">{c}</h2><span className={`flex items-center gap-1.5 text-sm ${full ? "text-good" : "text-muted"}`}>{full && <Award className="size-4" aria-hidden />}{full ? "Badge earned" : `${n} of ${all.length}`}</span></div>
          <ul className="divide-y divide-line/60">{items.map((l) => <LessonRow key={l.id} l={l} />)}</ul></section>); })}</div>
    </>
  );
}
