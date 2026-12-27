import { dayKey, lessons } from "./content";
import type { Progress } from "./store";
import type { Category } from "./types";

export const totalXp = (p: Pick<Progress, "days">) => Object.values(p.days).reduce((n, d) => n + d.xp, 0);
export const totalSeconds = (p: Pick<Progress, "days">) => Object.values(p.days).reduce((n, d) => n + d.seconds, 0);
export const LEVEL_XP = 200;
export const levelOf = (xp: number) => ({ level: Math.floor(xp / LEVEL_XP) + 1, into: xp % LEVEL_XP, need: LEVEL_XP });

/** Consecutive active days up to today (yesterday still counts, so a streak isn't lost before you study today). */
export function streak(days: Progress["days"], today = new Date()) {
  const active = (d: Date) => { const v = days[dayKey(d)]; return !!v && (v.xp > 0 || v.seconds >= 60); };
  const d = new Date(today); let n = 0;
  if (!active(d)) d.setDate(d.getDate() - 1);
  while (active(d)) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
export function quizAccuracy(q: Progress["quizzes"]) {
  const t = q.reduce((n, x) => n + x.total, 0);
  return t ? Math.round((q.reduce((n, x) => n + x.correct, 0) / t) * 100) : null;
}
export function lastDays(days: Progress["days"], n: number, today = new Date()) {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(today); d.setDate(d.getDate() - (n - 1 - i));
    const v = days[dayKey(d)];
    return { key: dayKey(d), label: d.toLocaleDateString("en", { day: "numeric", month: "short" }), xp: v?.xp ?? 0, minutes: Math.round((v?.seconds ?? 0) / 60) };
  });
}
const doneIn = (p: Progress, c: Category) => lessons.filter((l) => l.category === c).every((l) => p.lessons[l.id]);
export const ACHIEVEMENTS: { id: string; title: string; text: string; progress: (p: Progress) => [number, number] }[] = [
  { id: "first-organ", title: "First contact", text: "Explore your first organ", progress: (p) => [Object.keys(p.organs).length, 1] },
  { id: "all-organs", title: "Full anatomy", text: "Explore all ten organs", progress: (p) => [Object.keys(p.organs).length, 10] },
  { id: "first-lesson", title: "Curious mind", text: "Complete a lesson", progress: (p) => [Object.keys(p.lessons).length, 1] },
  { id: "ten-lessons", title: "Deep reader", text: "Complete ten lessons", progress: (p) => [Object.keys(p.lessons).length, 10] },
  { id: "perfect", title: "Perfect score", text: "Answer every question in a quiz correctly", progress: (p) => [p.quizzes.some((q) => q.correct === q.total) ? 1 : 0, 1] },
  { id: "simulate", title: "Lab technician", text: "Run three simulations", progress: (p) => [p.simulations.length, 3] },
  { id: "streak-3", title: "In rhythm", text: "Learn three days in a row", progress: (p) => [streak(p.days), 3] },
  { id: "streak-7", title: "Circadian", text: "Learn seven days in a row", progress: (p) => [streak(p.days), 7] },
  { id: "locator", title: "Sharp eye", text: "Score 500 in the anatomy challenge", progress: (p) => [p.challengeBest, 500] },
  { id: "sleep-badge", title: "Sleep scholar", text: "Finish every sleep science lesson", progress: (p) => [doneIn(p, "Sleep science") ? 1 : 0, 1] },
  { id: "move-badge", title: "Movement scholar", text: "Finish every exercise physiology lesson", progress: (p) => [doneIn(p, "Exercise physiology") ? 1 : 0, 1] },
  { id: "nutrition-badge", title: "Nutrition scholar", text: "Finish every nutrition lesson", progress: (p) => [doneIn(p, "Nutrition") ? 1 : 0, 1] },
];
export const unlocked = (p: Progress) => ACHIEVEMENTS.filter((a) => { const [v, t] = a.progress(p); return v >= t; });
