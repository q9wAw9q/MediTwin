"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeftRight } from "lucide-react";
import { LazyOrganPreview } from "@/components/Lazy";
import { getOrgan, organs, systemName } from "@/lib/content";
import type { Organ, OrganId } from "@/lib/types";
const ROWS: [string, (o: Organ) => React.ReactNode][] = [
  ["Body system", (o) => <Link className="link" href={`/systems/${o.system}`}>{systemName(o.system)}</Link>], ["Location", (o) => o.location], ["How it works", (o) => o.howItWorks],
  ["Main functions", (o) => <ul className="list-disc space-y-1 pl-5 marker:text-cyan">{o.functions.map((f) => <li key={f}>{f}</li>)}</ul>],
  ["Key figures", (o) => <dl className="space-y-1">{o.stats.map((s) => <div key={s.label}><dt className="inline text-muted">{s.label}: </dt><dd className="inline font-medium">{s.value}</dd></div>)}</dl>],
  ["Worth knowing", (o) => o.facts[0]],
];
export function Compare() {
  const p = useSearchParams(), router = useRouter();
  const a = getOrgan(p.get("a") ?? "")?.id ?? "heart", rawB = getOrgan(p.get("b") ?? "")?.id ?? (a === "lungs" ? "heart" : "lungs"), b = rawB === a ? organs.find((o) => o.id !== a)!.id : rawB;
  const set = (x: OrganId, y: OrganId) => router.replace(`/compare?a=${x}&b=${y}`, { scroll: false });
  const pair = [getOrgan(a)!, getOrgan(b)!];
  return (
    <>
      <div className="relative grid grid-cols-2 gap-3 sm:gap-5">
        {pair.map((o, i) => (
          <div key={i} className="panel overflow-hidden">
            <div className="p-3 sm:p-4"><label className="sr-only" htmlFor={`c${i}`}>{i ? "Second" : "First"} organ</label>
              <select id={`c${i}`} className="field font-semibold" value={o.id} onChange={(e) => { const v = e.target.value as OrganId; if (i) set(v === a ? b : a, v); else set(v, v === b ? a : b); }}>{organs.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
            <div className="h-56 bg-[radial-gradient(circle_at_50%_55%,#1a3478,transparent_70%)] sm:h-80"><LazyOrganPreview key={o.id} id={o.id} name={o.name} /></div>
          </div>
        ))}
        <button className="icon-btn absolute top-1/2 left-1/2 -translate-1/2 bg-deep!" aria-label="Swap sides" title="Swap sides" onClick={() => set(b, a)}><ArrowLeftRight className="size-5" /></button>
      </div>
      <div className="mt-8 divide-y divide-line">
        {ROWS.map(([label, f]) => <section key={label} className="py-5"><h2 className="mb-2 text-lg text-cyan">{label}</h2><div className="grid gap-x-10 gap-y-4 sm:grid-cols-2">{pair.map((o, i) => <div key={i}><p className="mb-1 text-sm text-muted sm:sr-only">{o.name}</p>{f(o)}</div>)}</div></section>)}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">{pair.map((o) => <Link key={o.id} href={`/organs/${o.id}`} className="btn btn-ghost">Open {o.name.toLowerCase()}</Link>)}</div>
    </>
  );
}
