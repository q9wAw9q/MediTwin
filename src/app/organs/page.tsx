import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, GitCompareArrows } from "lucide-react";
import { OrganCard } from "@/components/organ/OrganCard";
import { Page, PageHead } from "@/components/ui";
import { organs, systemName } from "@/lib/content";
export const metadata: Metadata = { title: "Organs" };
export default function P() {
  return (
    <Page wide>
      <PageHead title="Learn about organs" aside={<Link href="/compare" className="btn btn-ghost"><GitCompareArrows className="size-4.5" />Compare two organs<ArrowRight className="size-4" /></Link>}>Ten organs, each with a 3D model you can take apart, an animated process and a short quiz.</PageHead>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{organs.map((o) => <OrganCard key={o.id} id={o.id} name={o.name} system={systemName(o.system)} tagline={o.tagline} />)}</div>
    </Page>
  );
}
