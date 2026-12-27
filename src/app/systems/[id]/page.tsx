import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, PersonStanding } from "lucide-react";
import { LazyProcessViewer } from "@/components/Lazy";
import { OrganCard } from "@/components/organ/OrganCard";
import { Track } from "@/components/organ/Track";
import { Page, Sources, SpeakButton } from "@/components/ui";
import { getOrgan, getSystem, lessons, systemName, systems } from "@/lib/content";
type Props = { params: Promise<{ id: string }> };
export const generateStaticParams = () => systems.map((o) => ({ id: o.id }));
export async function generateMetadata({ params }: Props): Promise<Metadata> { const s = getSystem((await params).id); return { title: s?.name, description: s?.description }; }
export default async function P({ params }: Props) {
  const s = getSystem((await params).id); if (!s) notFound();
  const linked = lessons.filter((l) => l.system === s.id || (l.organ && s.organs.includes(l.organ)));
  return (
    <Page wide>
      <Track />
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl"><p className="text-[15px]"><Link className="link" href="/systems">Body systems</Link></p><h1 className="mt-1 text-4xl">{s.name}</h1><p className="mt-2 text-lg text-muted">{s.tagline}</p></div>
        <div className="flex gap-2"><SpeakButton text={`${s.name}. ${s.description} ${s.howItWorks}`} /><Link className="btn btn-ghost" href={`/explore?system=${s.id}`}><PersonStanding className="size-4.5" />In the body</Link></div>
      </header>
      <LazyProcessViewer kind="system" id={s.id} name={s.name} />
      <div className="mt-10 grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="max-w-[68ch] space-y-10">
          <section><h2 className="mb-3 text-2xl">How it works</h2><p>{s.description}</p><p className="mt-3">{s.howItWorks}</p></section>
          <section><h2 className="mb-3 text-2xl">Primary functions</h2><ul className="list-disc space-y-1.5 pl-5 marker:text-cyan">{s.functions.map((f) => <li key={f}>{f}</li>)}</ul></section>
          <section><h2 className="mb-3 text-2xl">Connections</h2><dl className="divide-y divide-line">{s.connections.map((c) => <div key={c.system} className="py-3"><dt><Link className="link font-semibold" href={`/systems/${c.system}`}>{systemName(c.system)}</Link></dt><dd className="mt-0.5">{c.text}</dd></div>)}</dl></section>
        </div>
        <aside className="space-y-8">
          <section><h2 className="mb-3 text-xl">Main structures</h2><ul className="columns-2 gap-6 space-y-1 text-[15px]">{s.structures.map((x) => <li key={x}>{x}</li>)}</ul></section>
          {linked.length > 0 && <section><h2 className="mb-3 text-xl">Lessons</h2><ul className="space-y-2">{linked.slice(0, 5).map((l) => <li key={l.id}><Link className="link inline-flex items-center gap-1" href={`/learn/${l.id}`}>{l.title}<ArrowRight className="size-4" /></Link></li>)}</ul></section>}
          <Sources ids={s.sources} />
        </aside>
      </div>
      {s.organs.length > 0 && <section className="mt-12"><h2 className="mb-4 text-2xl">Main organs</h2><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{s.organs.map((r) => { const x = getOrgan(r)!; return <OrganCard key={r} id={r} name={x.name} system={systemName(x.system)} tagline={x.tagline} />; })}</div></section>}
    </Page>
  );
}
