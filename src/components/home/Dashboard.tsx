"use client";
import Link from "next/link";
import { useState } from "react";
import { Activity, ArrowRight, BookOpen, Bot, ChartNoAxesCombined, FlaskConical, HeartPulse, PersonStanding, Target, type LucideIcon } from "lucide-react";
import { LazyHero } from "@/components/Lazy";
import { Options } from "@/components/Quiz";
import { ago } from "@/components/ProgressView";
import { Bar, Empty } from "@/components/ui";
import { dayKey, factOfDay, getSource, lessons, questionOfDay } from "@/lib/content";
import { DEFAULT_AFTER, energyHabits, indicators } from "@/lib/simulation";
import { useStore, type ActivityItem } from "@/lib/store";

/** A middling example, so nobody mistakes the placeholder for a perfect result of their own. */
const EXAMPLE = { ...DEFAULT_AFTER, sleepHours: 6, regularity: "mostly", activity: "light", water: 1.8, portions: 3, processed: 40 } as const;
const ICON: Record<ActivityItem["kind"], LucideIcon> = { organ: HeartPulse, lesson: BookOpen, simulation: FlaskConical, quiz: Target, challenge: Target };
function Overview() {
  const sims = useStore((s) => s.simulations), done = useStore((s) => Object.keys(s.lessons).length);
  const mine = sims[0], v = mine ? indicators(mine.after) : indicators(EXAMPLE);
  const rows: [string, number, string][] = [["Energy habits", energyHabits(v), "var(--color-cyan)"], ["Sleep consistency", v.sleep, "var(--color-cyan)"], ["Physical activity", v.activity, "var(--color-cyan)"], ["Hydration habits", v.hydration, "var(--color-cyan)"], ["Learning progress", Math.round((done / lessons.length) * 100), "var(--color-violet)"]];
  return (
    <section aria-labelledby="ov" className="panel p-5">
      <h2 id="ov" className="text-lg">Health overview</h2>
      <p className="mt-0.5 text-sm text-muted">{mine ? "From your last simulation" : "Example values until you run a simulation"}</p>
      <dl className="mt-4 space-y-3.5">{rows.map(([l, n, c]) => <div key={l}><div className="mb-1.5 flex justify-between text-[15px]"><dt>{l}</dt><dd className="font-mono text-sm tabular-nums">{n}%</dd></div><Bar label={l} value={n} color={c} /></div>)}</dl>
      <p className="mt-4 text-sm text-muted">Shows how closely habits match general guidance. It isn&apos;t a health score. <Link href="/simulator" className="link">{mine ? "Run another" : "Try yours"}</Link></p>
    </section>
  );
}
const CARDS: { href: string; title: string; text: string; icon: LucideIcon; tint: string }[] = [
  { href: "/explore", title: "Explore anatomy", text: "Peel back skin, muscle and bone, and name any structure you point at.", icon: PersonStanding, tint: "text-cyan" },
  { href: "/simulator", title: "Health simulator", text: "Change sleep, movement, food and water, then compare before and after.", icon: Activity, tint: "text-violet" },
  { href: "/organs", title: "Learn about organs", text: "Take ten organs apart and watch how each one works.", icon: HeartPulse, tint: "text-bad" },
  { href: "/medi-ai", title: "Ask Medi AI", text: "Get clear, sourced answers to questions about the body.", icon: Bot, tint: "text-blue" },
  { href: "/progress", title: "My progress", text: "Follow your streak, quiz accuracy and achievements.", icon: ChartNoAxesCombined, tint: "text-good" },
];
export function Dashboard() {
  const { hydrated, activity, dailyDone, answerDaily, settings } = useStore(), [choice, setChoice] = useState<number | null>(null);
  const day = dayKey(), fact = factOfDay(day), src = getSource(fact.source), q = questionOfDay(day), answered = day in dailyDone;
  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-line/60">
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(38%_52%_at_50%_48%,#1b3f97b3,transparent),radial-gradient(30%_40%_at_66%_70%,#5a2fc266,transparent)]" />
        <div className="mx-auto grid max-w-[88rem] px-4 sm:px-8 xl:min-h-[min(50rem,100dvh)] xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)_18.5rem] xl:items-center xl:gap-4">
          <div className="relative z-10 pt-10 xl:py-10">
            <p className="text-lg font-medium text-cyan">{hydrated && settings.name ? `Welcome back, ${settings.name}` : "MediTwin"}</p>
            <h1 className="mt-3 text-[clamp(2.6rem,5vw,4.25rem)] leading-[1.02] font-bold tracking-[-0.035em]">Explore Your Body. Understand Your Health.</h1>
            <p className="mt-5 max-w-lg text-lg text-muted">A digital laboratory for the human body. Take real anatomical models apart, follow blood, breath and food through them, and see how everyday habits connect to it all.</p>
            <div className="mt-7 flex flex-wrap gap-3"><Link href="/explore" className="btn btn-primary min-h-12! px-6! text-lg">Explore Your Body<ArrowRight className="size-5" /></Link><Link href="/simulator" className="btn btn-ghost min-h-12! px-5!">Run a simulation</Link></div>
          </div>
          <div className="relative h-[32rem] sm:h-[40rem] xl:-mx-16 xl:h-[min(50rem,100dvh)]"><LazyHero /></div>
          <div className="relative z-10 pb-10 xl:py-10">{hydrated ? <Overview /> : <div className="skeleton h-96" />}</div>
        </div>
      </section>
      <div className="mx-auto max-w-[88rem] px-4 py-12 sm:px-8">
        <h2 className="sr-only">Quick access</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {CARDS.map(({ href, title, text, icon: I, tint }, i) => <Link key={href} href={href} className={`panel panel-link group p-6 ${i < 2 ? "lg:col-span-3" : "lg:col-span-2"}`}><I className={`size-7 ${tint}`} aria-hidden /><h3 className="mt-4 flex items-center gap-2 text-xl">{title}<ArrowRight className="size-4.5 -translate-x-1 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" aria-hidden /></h3><p className="mt-1 text-muted">{text}</p></Link>)}
        </div>
        <div className="mt-14 grid gap-x-14 gap-y-12 lg:grid-cols-[1.15fr_1fr]">
          <section aria-labelledby="dq"><h2 id="dq" className="text-2xl">Daily biology challenge</h2>
            {!hydrated ? <div className="skeleton mt-4 h-64" /> : <><p className="mt-3 mb-4 text-lg">{q.q}</p><Options q={q} choice={answered && choice === null ? q.answer : choice} onChoose={(i) => { setChoice(i); answerDaily(i === q.answer); }} />
              <div aria-live="polite">{(choice !== null || answered) && <p className="mt-4"><strong>{choice === null ? "Done for today. " : choice === q.answer ? "Correct. " : "Not quite. "}</strong>{q.why} <Link className="link" href={q.href}>Learn more: {q.from}</Link></p>}</div></>}</section>
          <div className="space-y-12">
            <section aria-labelledby="df"><h2 id="df" className="text-2xl">Fact of the day</h2>{hydrated ? <figure className="mt-3"><blockquote className="text-xl leading-snug">{fact.text}</blockquote><figcaption className="mt-3 text-[15px] text-muted">Source: <a className="link" href={src.url} target="_blank" rel="noreferrer">{src.title}</a>, {src.org}</figcaption></figure> : <div className="skeleton mt-3 h-24" />}</section>
            <section aria-labelledby="ra"><h2 id="ra" className="mb-3 text-2xl">Recent activity</h2>
              {!hydrated ? <div className="skeleton h-40" /> : activity.length ? <ul className="divide-y divide-line">{activity.slice(0, 6).map((a) => { const I = ICON[a.kind]; return <li key={a.id}><Link href={a.href} className="group flex items-center gap-3 py-3"><I className="size-5 text-muted group-hover:text-cyan" aria-hidden /><span className="min-w-0 flex-1 truncate group-hover:text-cyan">{a.label}</span><span className="shrink-0 text-sm text-muted">{ago(a.at)}</span></Link></li>; })}</ul> : <Empty title="Your lab notebook is empty" action={{ href: "/explore?organ=heart", label: "Start with the heart" }}>Organs you explore, lessons you finish and simulations you run will show up here.</Empty>}</section>
          </div>
        </div>
      </div>
    </>
  );
}
