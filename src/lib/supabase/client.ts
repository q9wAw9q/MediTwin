"use client";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
/** Null when Supabase isn't configured. The app then keeps everything in this browser. */
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null;
