"use client";
import { useEffect, useSyncExternalStore } from "react";
import type { User } from "@supabase/supabase-js";
import { useStore, type Progress } from "../store";
import { supabase } from "./client";

/** Merges the signed-in user's rows into the local store, then writes the union back. */
async function pull(uid: string) {
  const db = supabase!;
  const [lp, oe, qr, sim, fav, days] = await Promise.all([
    db.from("user_progress").select("lesson_id, completed_at").eq("user_id", uid).eq("completion_status", "completed"),
    db.from("organ_views").select("organ_id, first_viewed_at").eq("user_id", uid),
    db.from("quiz_results").select("id, quiz_id, score, total, created_at").eq("user_id", uid).order("created_at", { ascending: false }).limit(500),
    db.from("simulations").select("id, input_parameters, educational_results, created_at").eq("user_id", uid).order("created_at", { ascending: false }).limit(30),
    db.from("favourites").select("organ_id, lesson_id").eq("user_id", uid),
    db.from("activity_days").select("day, xp, seconds").eq("user_id", uid),
  ]);
  const bad = [lp, oe, qr, sim, fav, days].find((r) => r.error); if (bad?.error) throw bad.error;
  const remote: Partial<Progress> = {
    lessons: Object.fromEntries((lp.data ?? []).map((r) => [r.lesson_id, r.completed_at])),
    organs: Object.fromEntries((oe.data ?? []).map((r) => [r.organ_id, r.first_viewed_at])),
    quizzes: (qr.data ?? []).map((r) => ({ id: r.id, quizId: r.quiz_id, correct: r.score, total: r.total, at: r.created_at })),
    simulations: (sim.data ?? []).map((r) => ({ id: r.id, ...r.input_parameters, results: r.educational_results, at: r.created_at })),
    favouriteOrgans: (fav.data ?? []).flatMap((r) => (r.organ_id ? [r.organ_id] : [])),
    favouriteLessons: (fav.data ?? []).flatMap((r) => (r.lesson_id ? [r.lesson_id] : [])),
    days: Object.fromEntries((days.data ?? []).map((r) => [r.day, { xp: r.xp, seconds: r.seconds }])),
  };
  useStore.getState().mergeRemote(remote);
}
async function push(uid: string) {
  const db = supabase!, s = useStore.getState(), jobs: PromiseLike<{ error: unknown }>[] = [];
  const up = (table: string, rows: object[], onConflict: string) => { if (rows.length) jobs.push(db.from(table).upsert(rows, { onConflict })); };
  up("user_progress", Object.entries(s.lessons).map(([lesson_id, completed_at]) => ({ user_id: uid, lesson_id, completion_status: "completed", completed_at })), "user_id,lesson_id");
  up("organ_views", Object.entries(s.organs).map(([organ_id, first_viewed_at]) => ({ user_id: uid, organ_id, first_viewed_at })), "user_id,organ_id");
  up("quiz_results", s.quizzes.slice(-200).map((q) => ({ id: q.id, user_id: uid, quiz_id: q.quizId, score: q.correct, total: q.total, created_at: q.at })), "id");
  up("simulations", s.simulations.map((x) => ({ id: x.id, user_id: uid, input_parameters: { before: x.before, after: x.after }, educational_results: x.results, created_at: x.at })), "id");
  up("activity_days", Object.entries(s.days).map(([day, d]) => ({ user_id: uid, day, xp: d.xp, seconds: Math.round(d.seconds) })), "user_id,day");
  const res = await Promise.all(jobs); const bad = res.find((r) => r.error); if (bad) throw bad.error;
  // Favourites and completed lessons can be removed, so replace favourites and clear un-ticked lessons.
  const del = await db.from("favourites").delete().eq("user_id", uid); if (del.error) throw del.error;
  const favs = [...s.favouriteOrgans.map((organ_id) => ({ user_id: uid, organ_id, lesson_id: null })), ...s.favouriteLessons.map((lesson_id) => ({ user_id: uid, organ_id: null, lesson_id }))];
  if (favs.length) { const r = await db.from("favourites").insert(favs); if (r.error) throw r.error; }
  const keep = Object.keys(s.lessons), q = db.from("user_progress").delete().eq("user_id", uid);
  const gone = await (keep.length ? q.not("lesson_id", "in", `(${keep.join(",")})`) : q); if (gone.error) throw gone.error;
}

let current: User | null = null; const listeners = new Set<() => void>();
const setUser = (u: User | null) => { current = u; listeners.forEach((l) => l()); };
export function useUser() {
  return useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, () => current, () => null);
}
/** Mounted once in the shell. Does nothing unless Supabase is configured and someone is signed in. */
export function useSync() {
  const user = useUser(), hydrated = useStore((s) => s.hydrated);
  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_e, session) => { if (session?.user.id !== current?.id) setUser(session?.user ?? null); });
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!supabase || !user || !hydrated) return;
    let timer: ReturnType<typeof setTimeout> | undefined, live = true, running = false, again = false, unsub = () => {};
    const fail = (e: unknown) => { console.warn("[sync]", e); if (live) useStore.getState().toast("Couldn't sync", "Your progress is safe in this browser. We'll try again after your next change."); };
    const save = async () => { if (running) { again = true; return; } running = true; try { await push(user.id); } catch (e) { fail(e); } finally { running = false; if (again) { again = false; void save(); } } };
    pull(user.id).then(() => {
      if (!live) return;
      void save();
      unsub = useStore.subscribe((s, p) => {
        const keys = ["lessons", "organs", "quizzes", "simulations", "favouriteOrgans", "favouriteLessons", "days"] as const;
        if (keys.every((k) => s[k] === p[k])) return;
        clearTimeout(timer); timer = setTimeout(() => void save(), 2500);
      });
    }).catch(fail);
    return () => { live = false; clearTimeout(timer); unsub(); };
  }, [user, hydrated]);
}
