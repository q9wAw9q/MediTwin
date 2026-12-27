"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowRight, X } from "lucide-react";
import { getOrgan, organName, systemName } from "@/lib/content";
import type { OrganId } from "@/lib/types";
import { FavButton, SpeakButton } from "@/components/ui";

const OrganPreview = dynamic(() => import("@/components/three/OrganPreview"), { ssr: false, loading: () => <div className="skeleton h-full" /> });
const H = ({ children }: { children: React.ReactNode }) => <h3 className="mb-1.5 text-[15px] font-semibold text-cyan">{children}</h3>;
const List = ({ items }: { items: string[] }) => <ul className="list-disc space-y-1 pl-5 marker:text-blue">{items.map((i) => <li key={i}>{i}</li>)}</ul>;

export function OrganPanel({ id, onClose, onSelect }: { id: OrganId; onClose: () => void; onSelect: (id: OrganId) => void }) {
  const o = getOrgan(id)!;
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-3 px-5 pt-5">
        <div><h2 className="text-2xl">{o.name}</h2><p className="text-[15px] text-muted">{o.latin} · {systemName(o.system)}</p></div>
        <div className="flex gap-1.5"><SpeakButton compact text={`${o.name}. ${o.description} ${o.howItWorks}`} /><FavButton kind="organ" id={id} name={o.name} /><button className="icon-btn" aria-label="Close panel" onClick={onClose}><X className="size-5" /></button></div>
      </div>
      <div className="flex-1 space-y-5 overflow-y-auto px-5 pt-3 pb-5 text-[15px]" tabIndex={0} aria-label={`About the ${o.name.toLowerCase()}`}>
        <div className="h-48 overflow-hidden rounded-xl bg-[radial-gradient(circle_at_50%_60%,#1b3270,transparent_70%)]"><OrganPreview key={id} id={id} name={o.name} /></div>
        <section><H>Main function</H><p>{o.functions[0]}</p></section>
        <section><H>Location</H><p>{o.location}</p></section>
        <section><H>How it works</H><p>{o.howItWorks}</p></section>
        <section><H>Interesting facts</H><List items={o.facts} /></section>
        <section><H>Habits that support it</H><List items={o.lifestyle} /></section>
        <section><H>Conditions you may hear about</H>
          <dl className="space-y-2">{o.conditions.map((c) => <div key={c.name}><dt className="font-medium">{c.name}</dt><dd className="text-muted">{c.text}</dd></div>)}</dl>
          <p className="mt-2 text-sm text-muted">General education only. A health professional can advise on your own situation.</p>
        </section>
        <section><H>Related organs</H><div className="flex flex-wrap gap-1.5">{o.related.map((r) => <button key={r} className="chip" onClick={() => onSelect(r)}>{organName(r)}</button>)}</div></section>
      </div>
      <div className="border-t border-line p-4"><Link href={`/organs/${id}`} className="btn btn-primary w-full">Learn more<ArrowRight className="size-4.5" /></Link></div>
    </div>
  );
}
