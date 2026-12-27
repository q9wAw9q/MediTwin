"use client";
import Image from "next/image";
import Link from "next/link";
import { Check } from "lucide-react";
import { useStore } from "@/lib/store";
import type { OrganId } from "@/lib/types";
/** Uses pre-rendered stills of our own models: ten live WebGL views on one page would be too heavy. */
export function OrganCard({ id, name, system, tagline }: { id: OrganId; name: string; system: string; tagline: string }) {
  const seen = useStore((s) => !!s.organs[id]);
  return (
    <Link href={`/organs/${id}`} className="panel panel-link group flex items-center gap-4 p-4">
      <Image src={`/stills/${id}.webp`} alt="" width={112} height={112} className="size-28 shrink-0 object-contain transition-transform duration-300 group-hover:scale-105" />
      <span className="min-w-0"><span className="flex items-center gap-2 text-lg font-semibold">{name}{seen && <Check className="size-4 text-good" aria-label="Explored" />}</span><span className="block text-sm text-muted">{system}</span><span className="mt-1.5 block text-[15px]">{tagline}</span></span>
    </Link>
  );
}
