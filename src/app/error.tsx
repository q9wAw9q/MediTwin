"use client";
import { Page } from "@/components/ui";
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) { return <Page><div role="alert" className="grid min-h-[60vh] content-center justify-items-start gap-4"><h1 className="text-4xl">Something went wrong here</h1><p className="max-w-md text-lg text-muted">Your progress is safe. Try loading this part again.{error.digest && ` Reference: ${error.digest}`}</p><button className="btn btn-primary" onClick={reset}>Try again</button></div></Page>; }
