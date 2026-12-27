import { getLesson, lessons } from "./content";
import type { Category, Lesson, Level } from "./types";

export const INTERESTS = [
  { id: "body", label: "Understand the human body", categories: ["Human biology", "Body systems", "Human anatomy", "Organ functions"] },
  { id: "nutrition", label: "Learn about nutrition", categories: ["Nutrition", "Hydration", "Organ functions"] },
  { id: "exercise", label: "Understand exercise science", categories: ["Exercise physiology", "Hydration", "Body systems"] },
  { id: "sleep", label: "Learn about sleep", categories: ["Sleep science", "Human biology", "Body systems"] },
  { id: "anatomy", label: "Explore anatomy in depth", categories: ["Human anatomy", "Organ functions", "Body systems"] },
] as const satisfies readonly { id: string; label: string; categories: readonly Category[] }[];
export type InterestId = (typeof INTERESTS)[number]["id"];

export interface PathWeek { title: string; goal: string; lessons: string[]; minutes: number }
export interface LearningPath { interest: InterestId; level: Level; minutesPerWeek: number; weeks: PathWeek[]; totalMinutes: number; author: "rules" | "ai" }

const RANK: Record<Level, number> = { Beginner: 0, Intermediate: 1, Advanced: 2 };
/** Reading time plus about one minute per quiz question. */
export const studyMinutes = (l: Lesson) => l.minutes + l.quiz.length;

/** Groups an ordered list of lessons into weeks that fit the learner's time budget. */
export function toWeeks(ordered: Lesson[], budget: number): PathWeek[] {
  const groups: Lesson[][] = [];
  for (const l of ordered) {
    const cur = groups.at(-1);
    if (cur && cur.reduce((n, x) => n + studyMinutes(x), 0) + studyMinutes(l) <= budget) cur.push(l);
    else groups.push([l]);
  }
  return groups.map((g) => {
    const cats = [...new Set(g.map((l) => l.category))];
    return {
      title: cats.slice(0, 2).join(" and "), lessons: g.map((l) => l.id), minutes: g.reduce((n, l) => n + studyMinutes(l), 0),
      goal: `Finish ${g.length} lesson${g.length > 1 ? "s" : ""} and score at least 2 out of 3 on each quiz. By the end: ${g.at(-1)!.takeaways[0].replace(/\.$/, "").toLowerCase()}.`,
    };
  });
}
export function buildPath(interest: InterestId, level: Level, minutesPerWeek: number): LearningPath {
  const def = INTERESTS.find((i) => i.id === interest)!;
  const cats: readonly Category[] = def.categories;
  const ordered = lessons
    .filter((l) => cats.includes(l.category) && RANK[l.level] >= RANK[level])
    .sort((a, b) => RANK[a.level] - RANK[b.level] || cats.indexOf(a.category) - cats.indexOf(b.category));
  const weeks = toWeeks(ordered, minutesPerWeek);
  return { interest, level, minutesPerWeek, weeks, totalMinutes: weeks.reduce((n, w) => n + w.minutes, 0), author: "rules" };
}
/** Turns model output (lesson ids in order) into a path, discarding anything that isn't a real lesson. */
export function pathFromIds(ids: string[], base: LearningPath): LearningPath | null {
  const ordered = [...new Set(ids)].map(getLesson).filter((l): l is Lesson => !!l);
  if (ordered.length < 3) return null;
  const weeks = toWeeks(ordered, base.minutesPerWeek);
  return { ...base, weeks, totalMinutes: weeks.reduce((n, w) => n + w.minutes, 0), author: "ai" };
}
