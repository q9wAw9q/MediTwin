export type OrganId =
  | "brain" | "heart" | "lungs" | "liver" | "stomach" | "kidneys" | "pancreas"
  | "small-intestine" | "large-intestine" | "bladder";
export type SystemId =
  | "nervous" | "cardiovascular" | "respiratory" | "digestive" | "skeletal" | "muscular" | "urinary";

export interface Source { id: string; org: string; title: string; url: string }
export interface Question { q: string; options: string[]; answer: number; why: string }

export interface Organ {
  id: OrganId; name: string; latin: string; system: SystemId; color: string;
  tagline: string; description: string; location: string; howItWorks: string;
  functions: string[]; processes: { title: string; text: string }[]; facts: string[];
  conditions: { name: string; text: string }[]; lifestyle: string[]; related: OrganId[];
  stats: { label: string; value: string }[]; quiz: Question[]; sources: string[];
}
export interface BodySystem {
  id: SystemId; name: string; color: string; tagline: string; description: string;
  organs: OrganId[]; structures: string[]; functions: string[]; howItWorks: string;
  connections: { system: SystemId; text: string }[]; sources: string[];
}
export type Level = "Beginner" | "Intermediate" | "Advanced";
export type Category =
  | "Human anatomy" | "Organ functions" | "Body systems" | "Nutrition"
  | "Sleep science" | "Exercise physiology" | "Hydration" | "Human biology";
export type DiagramId = "alveolus" | "nephron" | "neuron" | "villus" | "sleep" | "sarcomere" | "circulation" | "water";
export interface Lesson {
  id: string; title: string; category: Category; level: Level; minutes: number; summary: string;
  diagram?: DiagramId; organ?: OrganId; system?: SystemId;
  sections: { heading: string; body: string }[]; takeaways: string[]; quiz: Question[]; sources: string[];
}
export interface Fact { text: string; source: string }
export interface Term { term: string; plain: string; related?: OrganId | SystemId }
export interface Faq { q: string; keywords: string[]; answer: string; sources: string[] }
