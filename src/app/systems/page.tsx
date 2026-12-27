import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Page, PageHead } from "@/components/ui";
import { systems } from "@/lib/content";
export const metadata: Metadata = { title: "Body Systems" };
export default function P() {
  return (
    <Page wide>
      <PageHead title="Body systems">Organs never work alone. Open a system to see its parts in 3D and follow one process from start to finish.</PageHead>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {systems.map((s) => (
          <Link key={s.id} href={`/systems/${s.id}`} className="panel panel-link group flex flex-col overflow-hidden">
            <span className="relative block h-64 bg-[radial-gradient(circle_at_50%_45%,#1a3170,transparent_72%)]"><Image src={`/stills/${s.id}.webp`} alt="" fill sizes="20rem" loading="eager" className="object-contain p-3 transition-transform duration-500 group-hover:scale-[1.04]" /></span>
            <span className="block p-5 pt-3"><span className="flex items-center gap-2.5 text-xl font-semibold"><span className="size-2.5 rounded-full" style={{ background: s.color }} aria-hidden />{s.name}</span><span className="mt-1.5 block text-[15px] text-muted">{s.tagline}</span></span>
          </Link>
        ))}
      </div>
    </Page>
  );
}
