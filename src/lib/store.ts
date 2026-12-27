"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { dayKey, getLesson } from "./content";
import type { Indicators, Lifestyle } from "./simulation";
import type { LearningPath } from "./learning-path";
import type { OrganId, Source } from "./types";

export interface QuizResult { id: string; quizId: string; correct: number; total: number; at: string }
export interface SavedSimulation { id: string; before: Lifestyle; after: Lifestyle; results: { before: Indicators; after: Indicators }; at: string }
export interface ActivityItem { id: string; kind: "organ" | "lesson" | "simulation" | "quiz" | "challenge"; label: string; href: string; at: string }
export interface Day { xp: number; seconds: number }
export interface ChatMessage { id: string; role: "user" | "assistant"; content: string; sources?: Source[]; followUps?: string[]; mode?: "ai" | "library"; note?: string; error?: boolean }
export interface Conversation { id: string; title: string; messages: ChatMessage[]; at: string }

export interface Progress {
  organs: Partial<Record<OrganId, string>>; // organ id -> first explored
  lessons: Record<string, string>; // lesson id -> completed at
  quizzes: QuizResult[];
  simulations: SavedSimulation[];
  favouriteOrgans: OrganId[];
  favouriteLessons: string[];
  days: Record<string, Day>;
  activity: ActivityItem[];
  challengeBest: number;
  dailyDone: Record<string, boolean>; // day -> answered correctly?
}
export interface Settings { name: string; quality: "auto" | "high" | "low"; reduceMotion: boolean; labels: boolean; voiceRate: number }

const EMPTY: Progress = {
  organs: {}, lessons: {}, quizzes: [], simulations: [], favouriteOrgans: [], favouriteLessons: [],
  days: {}, activity: [], challengeBest: 0, dailyDone: {},
};
const SETTINGS: Settings = { name: "", quality: "auto", reduceMotion: false, labels: true, voiceRate: 1 };

/** randomUUID only exists on https and localhost, so fall back when testing over a LAN address. */
export const uid = () => crypto.randomUUID?.() ?? "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (Number(c) ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (Number(c) / 4)))).toString(16));
const now = () => new Date().toISOString();

interface State extends Progress {
  settings: Settings; path: LearningPath | null; pathNote: string | null; conversations: Conversation[]; hydrated: boolean;
  toasts: { id: string; title: string; text?: string }[];
  exploreOrgan(id: OrganId, name: string): void;
  completeLesson(id: string): void;
  uncompleteLesson(id: string): void;
  addQuiz(quizId: string, label: string, href: string, correct: number, total: number): void;
  addSimulation(before: Lifestyle, after: Lifestyle, results: SavedSimulation["results"]): void;
  toggleOrgan(id: OrganId): void;
  toggleLesson(id: string): void;
  addSeconds(s: number): void;
  answerDaily(correct: boolean): void;
  finishChallenge(score: number, correct: number, total: number): void;
  setPath(p: LearningPath | null, note?: string | null): void;
  saveConversation(c: Conversation): void;
  deleteConversation(id: string): void;
  setSettings(s: Partial<Settings>): void;
  mergeRemote(p: Partial<Progress>): void;
  reset(): void;
  toast(title: string, text?: string): void;
  dismiss(id: string): void;
}

export const useStore = create<State>()(
  persist(
    (set, get) => {
      const award = (xp: number, days = get().days) => {
        const k = dayKey(), d = days[k] ?? { xp: 0, seconds: 0 };
        return { days: { ...days, [k]: { ...d, xp: d.xp + xp } } };
      };
      const log = (kind: ActivityItem["kind"], label: string, href: string) =>
        ({ activity: [{ id: uid(), kind, label, href, at: now() }, ...get().activity.filter((a) => !(a.kind === kind && a.href === href && a.label === label))].slice(0, 40) });
      return {
        ...EMPTY, settings: SETTINGS, path: null, pathNote: null, conversations: [], hydrated: false, toasts: [],
        exploreOrgan(id, name) {
          const first = !get().organs[id];
          set({ ...log("organ", name, `/organs/${id}`), ...(first ? { organs: { ...get().organs, [id]: now() }, ...award(10) } : award(0)) });
        },
        completeLesson(id) {
          if (get().lessons[id]) return;
          const l = getLesson(id); if (!l) return;
          set({ lessons: { ...get().lessons, [id]: now() }, ...award(50), ...log("lesson", l.title, `/learn/${id}`) });
          get().toast("Lesson complete", `${l.title}: +50 XP`);
        },
        uncompleteLesson(id) { const { [id]: _drop, ...rest } = get().lessons; void _drop; set({ lessons: rest }); },
        addQuiz(quizId, label, href, correct, total) {
          // XP only for beating your previous best, so repeating a quiz can't farm points.
          const best = Math.max(0, ...get().quizzes.filter((q) => q.quizId === quizId).map((q) => q.correct));
          set({ quizzes: [...get().quizzes, { id: uid(), quizId, correct, total, at: now() }], ...award(Math.max(0, correct - best) * 10), ...log("quiz", `${label} quiz: ${correct}/${total}`, href) });
        },
        addSimulation(before, after, results) {
          set({ simulations: [{ id: uid(), before, after, results, at: now() }, ...get().simulations].slice(0, 30), ...award(get().simulations.length < 10 ? 15 : 0), ...log("simulation", "Lifestyle simulation", "/simulator") });
        },
        toggleOrgan(id) { const f = get().favouriteOrgans; set({ favouriteOrgans: f.includes(id) ? f.filter((x) => x !== id) : [...f, id] }); },
        toggleLesson(id) { const f = get().favouriteLessons; set({ favouriteLessons: f.includes(id) ? f.filter((x) => x !== id) : [...f, id] }); },
        addSeconds(s) { const k = dayKey(), d = get().days[k] ?? { xp: 0, seconds: 0 }; set({ days: { ...get().days, [k]: { ...d, seconds: d.seconds + s } } }); },
        answerDaily(correct) {
          const k = dayKey(); if (k in get().dailyDone) return;
          set({ dailyDone: { ...get().dailyDone, [k]: correct }, ...award(correct ? 25 : 5), ...log("challenge", "Daily biology challenge", "/") });
        },
        finishChallenge(score, correct, total) {
          const gain = Math.max(0, score - get().challengeBest);
          set({ challengeBest: Math.max(score, get().challengeBest), ...award(Math.round(gain / 10)), ...log("challenge", `Anatomy challenge: ${correct}/${total} found`, "/challenge") });
        },
        setPath: (path, note = null) => set({ path, pathNote: note }),
        saveConversation: (c) => set({ conversations: [c, ...get().conversations.filter((x) => x.id !== c.id)].slice(0, 30) }),
        deleteConversation: (id) => set({ conversations: get().conversations.filter((c) => c.id !== id) }),
        setSettings: (s) => set({ settings: { ...get().settings, ...s } }),
        mergeRemote(p) {
          const s = get();
          const byId = <T extends { id: string; at: string }>(a: T[], b: T[] = []) => [...new Map([...a, ...b].map((x) => [x.id, x])).values()];
          const days = { ...s.days };
          for (const [k, d] of Object.entries(p.days ?? {})) days[k] = { xp: Math.max(d.xp, days[k]?.xp ?? 0), seconds: Math.max(d.seconds, days[k]?.seconds ?? 0) };
          set({
            organs: { ...s.organs, ...p.organs }, lessons: { ...s.lessons, ...p.lessons }, days,
            quizzes: byId(s.quizzes, p.quizzes).sort((a, b) => a.at.localeCompare(b.at)),
            simulations: byId(s.simulations, p.simulations).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 30),
            favouriteOrgans: [...new Set([...s.favouriteOrgans, ...(p.favouriteOrgans ?? [])])],
            favouriteLessons: [...new Set([...s.favouriteLessons, ...(p.favouriteLessons ?? [])])],
          });
        },
        reset: () => set({ ...EMPTY, path: null, pathNote: null, conversations: [] }),
        toast(title, text) {
          const id = uid(); set({ toasts: [...get().toasts, { id, title, text }].slice(-3) });
          setTimeout(() => get().dismiss(id), 4500);
        },
        dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
      };
    },
    {
      name: "meditwin-v1", skipHydration: true,
      partialize: ({ organs, lessons, quizzes, simulations, favouriteOrgans, favouriteLessons, days, activity, challengeBest, dailyDone, settings, path, pathNote, conversations }) =>
        ({ organs, lessons, quizzes, simulations, favouriteOrgans, favouriteLessons, days, activity, challengeBest, dailyDone, settings, path, pathNote, conversations }),
      onRehydrateStorage: () => () => useStore.setState({ hydrated: true }),
    },
  ),
);
