import { z } from "zod";
import { aiConfigured, describeError, orderLessons } from "@/lib/ai/claude";
import { buildPath, INTERESTS, pathFromIds, type InterestId } from "@/lib/learning-path";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export const maxDuration = 60;
const Body = z.object({
  interest: z.enum(INTERESTS.map((i) => i.id) as [InterestId, ...InterestId[]]),
  level: z.enum(["Beginner", "Intermediate", "Advanced"]),
  minutesPerWeek: z.number().int().min(15).max(180),
  goal: z.string().max(300).default(""),
});
export async function POST(req: Request) {
  if (!rateLimit(`path:${clientKey(req)}`, 10)) return Response.json({ error: "Please wait a minute before building another path." }, { status: 429 });
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return Response.json({ error: "Please choose an interest, a level and a weekly time." }, { status: 400 });
  const base = buildPath(b.data.interest, b.data.level, b.data.minutesPerWeek);
  if (aiConfigured()) {
    try {
      const out = await orderLessons(base, b.data.goal);
      const path = pathFromIds(out.lessonIds, base);
      if (path) return Response.json({ path, note: out.note.slice(0, 400) });
    } catch (e) { console.error("[path] using rule-based plan:", describeError(e)); }
  }
  return Response.json({ path: base, note: null });
}
