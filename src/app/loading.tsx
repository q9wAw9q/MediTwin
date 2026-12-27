import { Page } from "@/components/ui";
export default function Loading() { return <Page><div role="status" aria-label="Loading" className="space-y-5"><div className="skeleton h-10 w-72" /><div className="skeleton h-5 w-96 max-w-full" /><div className="skeleton h-80" /></div></Page>; }
