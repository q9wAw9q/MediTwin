import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, GitCompareArrows, PersonStanding } from "lucide-react";
import { LazyProcessViewer } from "@/components/Lazy";
import { Quiz } from "@/components/Quiz";
import { OrganCard } from "@/components/organ/OrganCard";
import { Track } from "@/components/organ/Track";
import { FavButton, Page, Sources, SpeakButton } from "@/components/ui";
import { getOrgan, lessons, organs, systemName } from "@/lib/content";

type Props = { params: Promise<{ id: string }> };
export const generateStaticParams = () => organs.map((o) => ({ id: o.id }));
export async function generateMetadata({ params }: Props): Promise<Metadata> { const o = getOrgan((await params).id); return { title: o?.name, description: o?.description }; }
const Ul = ({ items }: { items: string[] }) => <ul className="list-disc space-y-1.5 pl-5 marker:text-cyan">{items.map((i) => <li key={i}>{i}</li>)}</ul>;

export default async function P({ params }: Props) {
  const o = getOrgan((await params).id); if (!o) notFound();
  const linked = lessons.filter((l) => l.organ === o.id);
  return (
    <Page wide>
      <Track organ={o.id} />
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl"><p className="text-[15px] text-muted"><Link className="link" href="/organs">Organs</Link> / <Link className="link" href={`/systems/${o.system}`}>{systemName(o.system)}</Link></p>
          <h1 className="mt-1 text-4xl">{o.name} <span className="text-xl font-normal text-muted italic">{o.latin}</span></h1><p className="mt-2 text-lg text-muted">{o.tagline}</p></div>
        <div className="flex flex-wrap gap-2"><SpeakButton text={`${o.name}. ${o.description} ${o.howItWorks}`} /><FavButton kind="organ" id={o.id} name={o.name} /><Link className="btn btn-ghost" href={`/explore?organ=${o.id}`}><PersonStanding className="size-4.5" />In the body</Link><Link className="btn btn-ghost" href={`/compare?a=${o.id}`}><GitCompareArrows className="size-4.5" />Compare</Link></div>
      </header>
      <LazyProcessViewer kind="organ" id={o.id} name={o.name} />
      <dl className="mt-6 grid gap-x-8 gap-y-4 border-y border-line py-5 sm:grid-cols-3">{o.stats.map((s) => <div key={s.label}><dt className="text-sm text-muted">{s.label}</dt><dd className="mt-0.5 text-xl font-semibold">{s.value}</dd></div>)}</dl>
      <div className="mt-10 grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="max-w-[68ch] space-y-10">
          <section><h2 className="mb-3 text-2xl">Overview</h2><p>{o.description}</p><p className="mt-3"><strong>Where it is.</strong> {o.location}</p><p className="mt-3"><strong>How it works.</strong> {o.howItWorks}</p></section>
          <section><h2 className="mb-3 text-2xl">What it does</h2><Ul items={o.functions} /></section>
          <section><h2 className="mb-4 text-2xl">Biological processes</h2><div className="space-y-4">{o.processes.map((p) => <div key={p.title}><h3 className="text-lg">{p.title}</h3><p className="mt-1 text-text/90">{p.text}</p></div>)}</div></section>
          <section><h2 className="mb-3 text-2xl">Conditions you may hear about</h2><dl className="divide-y divide-line">{o.conditions.map((c) => <div key={c.name} className="py-3"><dt className="font-semibold">{c.name}</dt><dd className="text-text/90">{c.text}</dd></div>)}</dl><p className="mt-2 text-[15px] text-muted">This is background knowledge, not a way to check symptoms. If something worries you, speak to a health professional.</p></section>
          <section id="quiz"><h2 className="mb-4 text-2xl">Check your knowledge</h2><Quiz id={`organ:${o.id}`} label={o.name} href={`/organs/${o.id}`} questions={o.quiz} /></section>
        </div>
        <aside className="space-y-8">
          <section><h2 className="mb-3 text-xl">Worth knowing</h2><Ul items={o.facts} /></section>
          <section><h2 className="mb-3 text-xl">Everyday habits that support it</h2><Ul items={o.lifestyle} /></section>
          {linked.length > 0 && <section><h2 className="mb-3 text-xl">Go further</h2><ul className="space-y-2">{linked.map((l) => <li key={l.id}><Link className="link inline-flex items-center gap-1" href={`/learn/${l.id}`}>{l.title}<ArrowRight className="size-4" /></Link></li>)}</ul></section>}
          <Sources ids={o.sources} />
        </aside>
      </div>
      <section className="mt-12"><h2 className="mb-4 text-2xl">Works closely with</h2><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{o.related.map((r) => { const x = getOrgan(r)!; return <OrganCard key={r} id={r} name={x.name} system={systemName(x.system)} tagline={x.tagline} />; })}</div></section>
    </Page>
  );
}
