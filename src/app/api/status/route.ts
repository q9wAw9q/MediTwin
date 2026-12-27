import { aiConfigured } from "@/lib/ai/claude";
export const dynamic = "force-dynamic";
/** Reports which optional services are configured. Never returns key material. */
export function GET() {
  return Response.json({
    ai: aiConfigured(),
    supabase: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  });
}
