"use client";
import Link from "next/link";
import { useState } from "react";
import { Check, Route } from "lucide-react";
import { getLesson } from "@/lib/content";
import { INTERESTS, studyMinutes, type InterestId, type LearningPath } from "@/lib/learning-path";
import { useStore } from "@/lib/store";
import type { Level } from "@/lib/types";
import { Bar, Segmented, Slider } from "@/components/ui";
export function PathBuilder() {
  const { path, pathNote, lessons: done, hydrated, setPath, completeLesson, uncompleteLesson, toast } = useStore();
  const [interest, setInterest] = useState<InterestId>("body"), [level, setLevel] = useState<Level>("Beginner"), [mins, setMins] = useState(30), [goal, setGoal] = useState(""), [busy, setBusy] = useState(false);
  const build = async () => {
    setBusy(true);
    try {
      const r = await fetch("/api/path", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ interest, level, minutesPerWeek: mins, goal }) }), j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setPath(j.path as LearningPath, j.note);
    } catch (e) { toast("Couldn't build your path", e instanceof TypeError ? "Check your connection and try again." : (e as Error).message); }
    setBusy(false);
  };
  if (!hydrated) return <div className="skeleton h-96" />;
  if (!path) return (
    <div className="panel max-w-3xl space-y-7 p-6 sm:p-8">
      <Segmented<InterestId> label="What interests you most?" value={interest} options={INTERESTS.map((i) => ({ value: i.id, label: i.label }))} onChange={setInterest} />
      <Segmented<Level> label="Where are you starting from?" value={level} options={(["Beginner", "Intermediate", "Advanced"] as const).map((l) => ({ value: l, label: l }))} onChange={setLevel} />
      <Slider label="Time each week" min={15} max={120} step={5} value={mins} format={(n) => `${n} min`} onChange={setMins} />
      <div><label htmlFor="goal" className="mb-2 block font-medium">Anything specific you want to understand? <span className="font-normal text-muted">Optional</span></label><input id="goal" className="field" maxLength={300} value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="How exercise changes the heart" /><p className="mt-1 text-sm text-muted">Used to order your lessons when the AI service is connected. Please don&apos;t enter medical details.</p></div>
      <button className="btn btn-primary" disabled={busy} onClick={() => void build()}><Route className="size-4.5" />{busy ? "Building your path" : "Build my path"}</button>
    </div>
  );
  const all = path.weeks.flatMap((w) => w.lessons), n = all.filter((l) => done[l]).length, next = all.find((l) => !done[l]);
  return (
    <div className="max-w-4xl">
      <div className="panel p-5 sm:p-6"><div className="flex flex-wrap items-end justify-between gap-4"><div><h2 className="text-2xl">{INTERESTS.find((i) => i.id === path.interest)!.label}</h2><p className="mt-1 text-muted">{path.weeks.length} weeks, {all.length} lessons, about {path.totalMinutes} minutes in total. {path.author === "ai" ? "Ordered by Claude for your goal." : "Ordered from beginner to advanced."}</p></div>
        <div className="flex gap-2">{next && <Link className="btn btn-primary" href={`/learn/${next}`}>{n ? "Continue" : "Start"}</Link>}<button className="btn btn-ghost" onClick={() => setPath(null)}>Change path</button></div></div>
        {pathNote && <p className="mt-3 border-l-2 border-violet pl-3">{pathNote}</p>}<div className="mt-5"><Bar label="Path progress" value={Math.round((n / all.length) * 100)} color="var(--color-violet)" /><p className="mt-2 text-sm text-muted">{n} of {all.length} lessons complete</p></div></div>
      <ol className="mt-8 border-l border-line">{path.weeks.map((w, i) => { const full = w.lessons.every((l) => done[l]); return (
        <li key={i} className="relative pb-10 pl-7 sm:pl-10"><span aria-hidden className={`absolute top-0.5 -left-[13px] grid size-6 place-items-center rounded-full border ${full ? "border-good bg-good text-ink" : "border-blue bg-ink"}`}>{full && <Check className="size-4" />}</span>
          <h3 className="text-xl">Week {i + 1}: {w.title}</h3><p className="text-[15px] text-muted">{w.minutes} minutes. {w.goal}</p>
          <ul className="mt-3 divide-y divide-line/60 border-y border-line/60">{w.lessons.map((id) => { const l = getLesson(id)!, d = !!done[id]; return (
            <li key={id} className="flex items-center gap-3 py-2.5"><button role="checkbox" aria-checked={d} aria-label={`Mark ${l.title} complete`} onClick={() => (d ? uncompleteLesson(id) : completeLesson(id))} className={`grid size-7 shrink-0 place-items-center rounded-md border transition-colors ${d ? "border-good bg-good/20 text-good" : "border-line text-transparent hover:border-cyan"}`}><Check className="size-4.5" /></button>
              <Link href={`/learn/${id}`} className={`min-w-0 flex-1 hover:text-cyan ${d ? "text-muted" : ""}`}>{l.title}<span className="block text-sm text-muted">{l.level}, {studyMinutes(l)} min</span></Link><Link href={`/learn/${id}#quiz`} className="link shrink-0 text-[15px]">Quiz</Link></li>); })}</ul></li>); })}</ol>
    </div>
  );
}
