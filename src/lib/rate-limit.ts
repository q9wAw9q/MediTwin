/**
 * Fixed-window limiter, in memory and per server instance. It blunts casual abuse of the paid AI endpoint.
 * For a public launch, back it with a shared store (for example Upstash or a Supabase table).
 */
const hits = new Map<string, { n: number; reset: number }>();
export function rateLimit(key: string, limit = 20, windowMs = 60_000) {
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  const h = hits.get(key);
  if (!h || h.reset < now) { hits.set(key, { n: 1, reset: now + windowMs }); return true; }
  return ++h.n <= limit;
}
export const clientKey = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
