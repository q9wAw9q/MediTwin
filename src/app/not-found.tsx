import Link from "next/link";
import { Page } from "@/components/ui";
export default function NotFound() { return <Page><div className="grid min-h-[60vh] content-center justify-items-start gap-4"><h1 className="text-4xl">This page isn&apos;t in the atlas</h1><p className="max-w-md text-lg text-muted">The link may be old or mistyped. Search with Ctrl K, or go back to the body.</p><Link className="btn btn-primary" href="/explore">Explore the body</Link></div></Page>; }
