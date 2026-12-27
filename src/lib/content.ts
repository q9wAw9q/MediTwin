import sourcesJson from "@/data/sources.json";
import organsJson from "@/data/organs.json";
import systemsJson from "@/data/systems.json";
import lessonsJson from "@/data/lessons.json";
import factsJson from "@/data/facts.json";
import glossaryJson from "@/data/glossary.json";
import faqsJson from "@/data/faqs.json";
import type { BodySystem, Fact, Faq, Lesson, Organ, OrganId, Question, Source, SystemId, Term } from "./types";

/** Small deterministic hash so shuffles and daily picks match on server and client. */
export function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return (h ^ (h >>> 16)) >>> 0;
}
function shuffle(q: Question): Question {
  const right = q.options[q.answer];
  const options = [...q.options].sort((a, b) => hash(q.q + a) - hash(q.q + b));
  return { ...q, options, answer: options.indexOf(right) };
}

export const sources = sourcesJson as Source[];
export const organs = (organsJson as unknown as Organ[]).map((o) => ({ ...o, quiz: o.quiz.map(shuffle) }));
export const systems = systemsJson as unknown as BodySystem[];
export const lessons = (lessonsJson as unknown as Lesson[]).map((l) => ({ ...l, quiz: l.quiz.map(shuffle) }));
export const facts = factsJson as Fact[];
export const glossary = glossaryJson as Term[];
export const faqs = faqsJson as Faq[];

export const getOrgan = (id: string) => organs.find((o) => o.id === id);
export const getSystem = (id: string) => systems.find((s) => s.id === id);
export const getLesson = (id: string) => lessons.find((l) => l.id === id);
export const getSource = (id: string) => sources.find((s) => s.id === id)!;
export const organName = (id: OrganId) => getOrgan(id)!.name;
export const systemName = (id: SystemId) => getSystem(id)!.name;

export const questionPool: (Question & { from: string; href: string })[] = [
  ...organs.flatMap((o) => o.quiz.map((q) => ({ ...q, from: o.name, href: `/organs/${o.id}` }))),
  ...lessons.flatMap((l) => l.quiz.map((q) => ({ ...q, from: l.title, href: `/learn/${l.id}` }))),
];

/** Local calendar day, e.g. "2026-01-31". */
export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
const dayNumber = (key: string) => Math.floor(Date.parse(`${key}T00:00:00Z`) / 86_400_000);
export const factOfDay = (key: string) => facts[dayNumber(key) % facts.length];
/** Steps through the whole pool before repeating (35 is coprime with the pool size; checked in tests). */
export const questionOfDay = (key: string) => questionPool[(dayNumber(key) * 35) % questionPool.length];
