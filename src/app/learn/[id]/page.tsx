import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LazyOrganPreview } from "@/components/Lazy";
import { Diagram } from "@/components/learn/Diagram";
import { LessonActions } from "@/components/learn/LessonActions";
import { FavButton, Page, Sources, SpeakButton } from "@/components/ui";
import { getLesson, getOrgan, lessons, systemName } from "@/lib/content";
import { studyMinutes } from "@/lib/learning-path";
type Props = { params: Promise<{ id: string }> };
export const generateStaticParams = () => lessons.map((l) => ({ id: l.id }));
export async function generateMetadata({ params }: Props): Promise<Metadata> { const l = getLesson((await params).id); return { title: l?.title, description: l?.summary }; }
export default async function P({ params }: Props) {
  const l = getLesson((await params).id); if (!l) notFound();
  const o = l.organ ? getOrgan(l.organ) : null;
  return (
    <Page>
      <header className="mb-8"><p className="text-[15px] text-muted"><Link className="link" href="/learn">Learning centre</Link> / {l.category}</p>
        <div className="mt-1 flex flex-wrap items-start justify-between gap-4"><h1 className="max-w-2xl text-4xl">{l.title}</h1><div className="flex gap-2"><SpeakButton text={[l.title, ...l.sections.flatMap((s) => [s.heading, s.body])].join(". ")} /><FavButton kind="lesson" id={l.id} name={l.title} /></div></div>
        <p className="mt-2 text-muted">{l.level}, about {studyMinutes(l)} minutes with the quiz</p></header>
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <article className="min-w-0 space-y-9">
          {l.diagram ? <Diagram id={l.diagram} /> : (
            <figure className="panel overflow-hidden"><div className="h-72 bg-[radial-gradient(circle_at_50%_55%,#1a3478,transparent_70%)]">{o ? <LazyOrganPreview id={o.id} name={o.name} /> : l.system && <div className="relative h-full"><Image src={`/stills/${l.system}.webp`} alt={systemName(l.system)} fill sizes="40rem" className="object-contain p-4" /></div>}</div>
              <figcaption className="border-t border-line px-5 py-3 text-[15px] text-muted">{o ? <>The {o.name.toLowerCase()}, drag to turn. <Link className="link" href={`/organs/${o.id}`}>Take it apart in 3D</Link></> : <><Link className="link" href={`/systems/${l.system}`}>See the {systemName(l.system!).toLowerCase()} in 3D</Link></>}</figcaption></figure>)}
          <div className="max-w-[68ch] space-y-8 text-[17px] leading-relaxed">{l.sections.map((s) => <section key={s.heading}><h2 className="mb-2 text-2xl">{s.heading}</h2><p>{s.body}</p></section>)}</div>
          <LessonActions id={l.id} />
        </article>
        <aside className="space-y-8 lg:sticky lg:top-8 lg:self-start"><section className="border-l-2 border-cyan pl-4"><h2 className="mb-2 text-lg">Key points</h2><ul className="space-y-2 text-[15px]">{l.takeaways.map((t) => <li key={t}>{t}</li>)}</ul></section><Sources ids={l.sources} /></aside>
      </div>
    </Page>
  );
}
