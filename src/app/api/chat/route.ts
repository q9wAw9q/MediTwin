import { z } from "zod";
import { aiConfigured, buildGrounding, describeError, streamAnswer } from "@/lib/ai/claude";
import { curatedAnswer } from "@/lib/knowledge";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { checkSafety } from "@/lib/safety";

export const maxDuration = 60;

const Body = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(6000) })).min(1).max(40),
});

/** Streams newline-delimited JSON: one `meta`, many `delta`, one `done`. */
export async function POST(req: Request) {
  if (!rateLimit(`chat:${clientKey(req)}`)) return Response.json({ error: "Too many questions in a short time. Please wait a minute." }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success || parsed.data.messages.at(-1)!.role !== "user") return Response.json({ error: "Please send a question." }, { status: 400 });
  const question = parsed.data.messages.at(-1)!.content;
  if (question.length > 2000) return Response.json({ error: "Please keep questions under 2,000 characters." }, { status: 400 });

  // The API needs a conversation that starts with the user, so trim any leading assistant turn.
  let history = parsed.data.messages.slice(-11);
  while (history[0].role !== "user") history = history.slice(1);

  const enc = new TextEncoder();
  const abort = new AbortController();
  const stream = new ReadableStream({
    async start(c) {
      const send = (o: object) => { try { c.enqueue(enc.encode(JSON.stringify(o) + "\n")); } catch { /* client left */ } };
      const curated = (reason: string) => {
        const a = curatedAnswer(question);
        send({ type: "meta", mode: "library", reason, sources: a.sources });
        send({ type: "delta", text: a.text });
        send({ type: "done", followUps: a.followUps });
      };
      const flag = checkSafety(question);
      if (flag) curated("safety");
      else if (!aiConfigured()) curated("not_configured");
      else {
        const g = buildGrounding(question);
        let started = false;
        try {
          for await (const text of streamAnswer(history, g.prompt, abort.signal)) {
            if (!started) { send({ type: "meta", mode: "ai", sources: g.sources }); started = true; }
            send({ type: "delta", text });
          }
          if (started) send({ type: "done", followUps: curatedAnswer(question).followUps });
          else curated("empty");
        } catch (e) {
          if (!abort.signal.aborted) {
            const reason = describeError(e);
            console.error("[medi-ai] falling back to library:", reason);
            if (started) send({ type: "replace" }); // drop the partial answer before sending the complete library one
            curated(reason);
          }
        }
      }
      try { c.close(); } catch { /* already closed */ }
    },
    cancel() { abort.abort(); },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" } });
}
