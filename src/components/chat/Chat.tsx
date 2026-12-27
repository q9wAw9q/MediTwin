"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, History, Plus, Square, Trash2, X } from "lucide-react";
import { SUGGESTED } from "@/lib/suggested";
import { uid, useStore, type ChatMessage, type Conversation } from "@/lib/store";
import { SpeakButton } from "@/components/ui";
import { useLearningTimer } from "@/lib/use-learning-timer";
import { Markdown } from "./Markdown";

const REASON: Record<string, string> = { safety: "Safety guidance", not_configured: "From the MediTwin library" };
export function Chat() {
  const conversations = useStore((s) => s.conversations), hydrated = useStore((s) => s.hydrated);
  const [id, setId] = useState<string | null>(null), [draft, setDraft] = useState<ChatMessage[]>([]), [busy, setBusy] = useState(false), [q, setQ] = useState(""), [ai, setAi] = useState<boolean | null>(null), [side, setSide] = useState(false);
  const abort = useRef<AbortController | null>(null), end = useRef<HTMLDivElement>(null), box = useRef<HTMLTextAreaElement>(null), stick = useRef(true), scroller = useRef<HTMLDivElement>(null);
  useLearningTimer();
  useEffect(() => { fetch("/api/status").then((r) => r.json()).then((s) => setAi(s.ai)).catch(() => setAi(false)); return () => abort.current?.abort(); }, []);
  useEffect(() => { if (draft.length && stick.current && scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight; }, [draft]);
  const open = (c: Conversation | null) => { abort.current?.abort(); setId(c?.id ?? null); setDraft(c?.messages ?? []); setSide(false); stick.current = true; };
  const ask = async (text: string) => {
    text = text.trim(); if (!text || busy) return;
    if (text.length > 2000) { useStore.getState().toast("That question is too long", "Please keep it under 2,000 characters."); return; }
    const cid = id ?? uid(), user: ChatMessage = { id: uid(), role: "user", content: text }, prior = draft.filter((m) => !m.error);
    let bot: ChatMessage = { id: uid(), role: "assistant", content: "" };
    setId(cid); setQ(""); setBusy(true); stick.current = true; if (box.current) box.current.style.height = "";
    const paint = (p: Partial<ChatMessage>) => { bot = { ...bot, ...p }; setDraft([...prior, user, bot]); };
    paint({}); const ctl = (abort.current = new AbortController());
    try {
      const res = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, signal: ctl.signal, body: JSON.stringify({ messages: [...prior, user].slice(-20).map(({ role, content }) => ({ role, content: content.slice(0, 6000) })) }) });
      if (!res.ok || !res.body) throw new Error((await res.json().catch(() => null))?.error ?? "Medi AI didn't respond.");
      const rd = res.body.getReader(), dec = new TextDecoder(); let buf = "", done = false;
      while (true) {
        const { value, done: fin } = await rd.read(); if (fin) break;
        buf += dec.decode(value, { stream: true }); const lines = buf.split("\n"); buf = lines.pop()!;
        for (const l of lines) { if (!l) continue; const e = JSON.parse(l);
          if (e.type === "meta") paint({ mode: e.mode, sources: e.sources, note: e.reason });
          else if (e.type === "delta") paint({ content: bot.content + e.text });
          else if (e.type === "replace") paint({ content: "" });
          else if (e.type === "done") { done = true; paint({ followUps: e.followUps }); } }
      }
      if (!done) throw new Error("The answer was cut off.");
    } catch (e) {
      if (ctl.signal.aborted) paint({ content: bot.content ? `${bot.content}\n\n*Stopped.*` : "*Stopped.*" });
      else paint({ error: true, content: `${e instanceof TypeError ? "I couldn't reach the server. Check your connection and try again." : (e as Error).message}` });
    }
    setBusy(false); const messages = [...prior, user, bot];
    const { conversations: all, saveConversation } = useStore.getState();
    saveConversation({ id: cid, title: all.find((c) => c.id === cid)?.title ?? text.slice(0, 60), messages, at: new Date().toISOString() });
  };
  const list = (
    <div className="flex h-full flex-col p-4">
      <button className="btn btn-ghost w-full" onClick={() => { open(null); box.current?.focus(); }}><Plus className="size-4.5" />New conversation</button>
      <h2 className="mt-6 mb-2 text-sm text-muted">History</h2>
      {!hydrated ? <div className="skeleton h-24" /> : !conversations.length ? <p className="text-[15px] text-muted">Your conversations will be kept here, in this browser only.</p> :
        <ul className="-mx-2 flex-1 space-y-0.5 overflow-y-auto">{conversations.map((c) => <li key={c.id} className={`group flex items-center rounded-lg ${c.id === id ? "bg-raise" : "hover:bg-raise/50"}`}><button className="min-w-0 flex-1 truncate px-3 py-2.5 text-left text-[15px]" onClick={() => open(c)}>{c.title}</button><button aria-label={`Delete ${c.title}`} className="p-2.5 text-muted opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:text-bad max-lg:opacity-100" onClick={() => { useStore.getState().deleteConversation(c.id); if (c.id === id) open(null); }}><Trash2 className="size-4" /></button></li>)}</ul>}
    </div>
  );
  return (
    <div className="grid h-[calc(100dvh-4rem)] lg:h-dvh lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="hidden border-r border-line/70 lg:block">{list}</aside>
      {side && <div className="fixed inset-0 top-16 z-40 bg-deep lg:hidden"><button className="icon-btn absolute top-4 right-4 z-10 bg-deep!" aria-label="Close history" onClick={() => setSide(false)}><X className="size-5" /></button><div className="h-full pt-14">{list}</div></div>}
      <section className="flex min-h-0 min-w-0 flex-col" aria-label="Medi AI conversation">
        <header className="flex items-center justify-between gap-3 border-b border-line/70 px-4 py-3 sm:px-8">
          <div><h1 className="text-xl">Medi AI</h1><p className="text-sm text-muted">{ai === null ? "Checking service" : ai ? "Answers by Claude, grounded in the MediTwin library" : "Library mode: curated, sourced answers"}. Not a doctor.</p></div>
          <button className="icon-btn lg:hidden" aria-label="Conversation history" onClick={() => setSide(true)}><History className="size-5" /></button>
        </header>
        <div ref={scroller} onScroll={(e) => { const t = e.currentTarget; stick.current = t.scrollHeight - t.scrollTop - t.clientHeight < 80; }} className="min-h-0 flex-1 overflow-y-auto px-4 sm:px-8" tabIndex={0} aria-label="Messages">
          <div className="mx-auto max-w-3xl py-8">
            {!draft.length ? (
              <div className="grid min-h-[48vh] content-center">
                <h2 className="text-3xl sm:text-4xl">What would you like to understand?</h2>
                <p className="mt-3 max-w-xl text-lg text-muted">Ask how something works, compare two organs, get a term in plain language or request a quiz. Factual answers link to their sources.</p>
                <ul className="mt-8 divide-y divide-line border-y border-line">{SUGGESTED.map((s) => <li key={s}><button onClick={() => void ask(s)} className="group flex w-full items-center justify-between gap-4 py-3 text-left transition-colors hover:text-cyan">{s}<ArrowUp className="size-4 shrink-0 rotate-45 text-muted group-hover:text-cyan" /></button></li>)}</ul>
              </div>
            ) : (
              <ol className="space-y-8" aria-live="polite" aria-busy={busy}>
                {draft.map((m, n) => m.role === "user" ? <li key={m.id} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-blue/25 px-4 py-2.5 whitespace-pre-wrap">{m.content}</li> : (
                  <li key={m.id}>
                    {!m.content ? <div role="status" className="space-y-2.5"><p className="text-muted">Reading the library</p><div className="skeleton h-3.5 w-4/5" /><div className="skeleton h-3.5 w-3/5" /></div> : m.error ? <div className="rounded-xl border border-bad/50 bg-bad/10 px-4 py-3">{m.content} <button className="link" onClick={() => { const u = draft[n - 1]; setDraft(draft.slice(0, n - 1)); setTimeout(() => void ask(u.content)); }}>Try again</button></div> : <Markdown text={m.content} sources={m.sources} />}
                    {!!m.sources?.length && m.followUps && <div className="mt-4 border-l-2 border-line pl-4 text-[15px]"><p className="text-sm text-muted">Sources</p><ol className="mt-1 space-y-0.5">{m.sources.map((s, i) => <li key={s.id}><span className="mr-2 font-mono text-xs text-cyan">{i + 1}</span><a className="link" href={s.url} target="_blank" rel="noreferrer">{s.title}</a> <span className="text-muted">{s.org}</span></li>)}</ol></div>}
                    {m.followUps && <div className="mt-4 flex flex-wrap items-center gap-2"><SpeakButton compact text={m.content.replace(/\[\d+\]/g, "").replace(/\]\([^)]*\)/g, "").replace(/\[/g, "")} />{n === draft.length - 1 && !busy && m.followUps.map((f) => <button key={f} className="chip text-left" onClick={() => void ask(f)}>{f}</button>)}{m.mode === "library" && <span className="text-sm text-muted">{REASON[m.note ?? ""] ?? "The AI service was unavailable, so this came from the MediTwin library"}</span>}</div>}
                  </li>))}
              </ol>)}
            <div ref={end} />
          </div>
        </div>
        <form className="border-t border-line/70 px-4 py-4 sm:px-8" onSubmit={(e) => { e.preventDefault(); void ask(q); }}>
          <div className="mx-auto flex max-w-3xl items-end gap-2"><label className="sr-only" htmlFor="ask">Ask Medi AI</label>
            <textarea id="ask" ref={box} rows={1} maxLength={2000} value={q} placeholder="Ask about the body" className="field max-h-40 resize-none py-3! text-base" onChange={(e) => { setQ(e.target.value); e.target.style.height = "auto"; e.target.style.height = `${e.target.scrollHeight}px`; }} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void ask(q); } }} />
            {busy ? <button type="button" className="btn btn-ghost h-12 w-12 p-0!" aria-label="Stop answer" onClick={() => abort.current?.abort()}><Square className="size-4 fill-current" /></button> : <button className="btn btn-primary h-12 w-12 p-0!" aria-label="Send" disabled={!q.trim()}><ArrowUp className="size-5" /></button>}</div>
          <p className="mx-auto mt-2 max-w-3xl text-sm text-muted">Education only: no diagnosis, medicines or dosages. In an emergency, call your local emergency number.</p>
        </form>
      </section>
    </div>
  );
}
