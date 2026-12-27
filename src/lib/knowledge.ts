/** Curated knowledge base: retrieval for grounding the AI model, and a full answer engine when no model is configured. */
import { faqs, getSource, glossary, hash, lessons, organs, questionPool, systems } from "./content";
import type { Organ, Source, BodySystem } from "./types";
import { checkSafety, SAFETY_REPLY } from "./safety";

export interface Answer { text: string; sources: Source[]; followUps: string[] }

const STOP = new Set("a an the of in on to and or is are was be do does did how what why when where which who with for from about me my i you your it its that this these those can could would should tell explain describe give please happen happens inside body human someone people work works function functions step by quiz compare between vs versus difference summarise summarize simple language terms means mean".split(" "));
const howWorks = (name: string) => `How ${/^(lungs|kidneys)$/i.test(name) ? "do" : "does"} the ${name.toLowerCase()} work?`;
const stem = (w: string) => w.replace(/(ies)$/, "y").replace(/(ing|ed|es|s)$/, "");
export const tokens = (s: string) => (s.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((w) => w.length > 1 && !STOP.has(w)).map(stem);

interface Doc { title: string; body: string; sources: string[]; words: Map<string, number>; titleWords: Set<string> }
const doc = (title: string, body: string, sources: string[]): Doc => {
  const words = new Map<string, number>();
  for (const w of tokens(`${title} ${body}`)) words.set(w, (words.get(w) ?? 0) + 1);
  return { title, body, sources, words, titleWords: new Set(tokens(title)) };
};
const docs: Doc[] = [
  ...organs.flatMap((o) => [
    doc(`${o.name}: overview`, `${o.description} ${o.howItWorks} Location: ${o.location}`, o.sources),
    doc(`${o.name}: functions and processes`, `${o.functions.join(". ")}. ${o.processes.map((p) => `${p.title}: ${p.text}`).join(" ")}`, o.sources),
    doc(`${o.name}: associated conditions and healthy habits`, `${o.conditions.map((c) => `${c.name}: ${c.text}`).join(" ")} ${o.lifestyle.join(" ")}`, o.sources),
  ]),
  ...systems.map((s) => doc(s.name, `${s.description} ${s.howItWorks} ${s.functions.join(". ")}. ${s.connections.map((c) => c.text).join(" ")}`, s.sources)),
  ...lessons.flatMap((l) => l.sections.map((s) => doc(`${l.title}: ${s.heading}`, s.body, l.sources))),
  ...faqs.map((f) => doc(f.q, `${f.answer} ${f.keywords.join(" ")}`, f.sources)),
];
const df = new Map<string, number>();
for (const d of docs) for (const w of d.words.keys()) df.set(w, (df.get(w) ?? 0) + 1);

/** Share of the question's meaningful words a document contains. Words the library has never seen count double. */
const coverage = (q: string[], d: Doc) => {
  const weight = (w: string) => (df.has(w) ? 1 : 2), all = q.reduce((n, w) => n + weight(w), 0);
  return all ? q.reduce((n, w) => n + (d.words.has(w) ? 1 : 0), 0) / all : 0;
};

export function retrieve(query: string, k = 6) {
  const q = [...new Set(tokens(query))];
  return docs
    .map((d) => ({
      d,
      score: q.reduce((n, w) => {
        const tf = d.words.get(w) ?? 0;
        if (!tf) return n;
        const idf = Math.log(1 + docs.length / (df.get(w) ?? 1));
        return n + idf * (tf / (tf + 1.2)) + (d.titleWords.has(w) ? idf * 0.8 : 0);
      }, 0),
    }))
    .filter((x) => x.score > 1.2)
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
    .map(({ d, score }) => ({ title: d.title, body: d.body, sources: d.sources, score, coverage: coverage(q, d) }));
}
export const sourcesFor = (ids: string[]): Source[] => [...new Set(ids)].map(getSource);

type Topic = { kind: "organ"; item: Organ } | { kind: "system"; item: BodySystem };
const ALIASES: Record<string, string> = {
  cardiac: "heart", lung: "lungs", kidney: "kidneys", renal: "kidneys", hepatic: "liver", gut: "small-intestine", intestine: "small-intestine",
  bowel: "large-intestine", colon: "large-intestine", bladder: "bladder", brain: "brain", heart: "heart", lungs: "lungs", kidneys: "kidneys",
  liver: "liver", stomach: "stomach", pancreas: "pancreas",
};
const SYSTEM_RE: Record<string, RegExp> = {
  nervous: /\bnervous system\b/, cardiovascular: /\b(cardiovascular|circulatory)( system)?\b/, respiratory: /\brespiratory (system|tract)\b/,
  digestive: /\bdigestive (system|tract)\b/, skeletal: /\b(skeletal system|skeleton)\b/, muscular: /\bmuscular system\b/, urinary: /\burinary (system|tract)\b/,
};
/** Finds organs and systems named in a question, in the order they appear. */
export function findTopics(text: string): Topic[] {
  const t = ` ${text.toLowerCase().replace(/[^a-z\s-]/g, " ")} `;
  const hits: { at: number; id: string; topic: Topic }[] = [];
  let rest = t;
  for (const s of systems) {
    const at = rest.search(SYSTEM_RE[s.id]);
    if (at >= 0) hits.push({ at, id: s.id, topic: { kind: "system", item: s } });
  }
  for (const [phrase, id] of [["small intestine", "small-intestine"], ["large intestine", "large-intestine"], ["urinary bladder", "bladder"]] as const) {
    const at = rest.indexOf(phrase);
    if (at >= 0) { hits.push({ at, id, topic: { kind: "organ", item: organs.find((o) => o.id === id)! } }); rest = rest.replace(phrase, " ".repeat(phrase.length)); }
  }
  for (const [word, id] of Object.entries(ALIASES)) {
    const at = rest.search(new RegExp(`\\b${word}\\b`));
    if (at >= 0 && !hits.some((h) => h.id === id)) hits.push({ at, id, topic: { kind: "organ", item: organs.find((o) => o.id === id)! } });
  }
  return hits.sort((a, b) => a.at - b.at).map((h) => h.topic);
}
const topicSources = (t: Topic) => t.item.sources;
const bullets = (a: string[]) => a.map((x) => `- ${x}`).join("\n");

function compare(a: Topic, b: Topic): Answer {
  const loc = (t: Topic) => (t.kind === "organ" ? t.item.location : t.item.structures.join(", "));
  const row = (label: string, x: string, y: string) => `| ${label} | ${x} | ${y} |`;
  return {
    text: [
      `**${a.item.name} and ${b.item.name} compared**`, "",
      row("", a.item.name, b.item.name), "| --- | --- | --- |",
      row("In short", a.item.tagline, b.item.tagline),
      row(a.kind === "organ" ? "Location" : "Main structures", loc(a), loc(b)),
      row("Main roles", a.item.functions.slice(0, 3).join("; "), b.item.functions.slice(0, 3).join("; ")),
      "", `**How it works (${a.item.name.toLowerCase()}):** ${a.item.howItWorks}`, "", `**How it works (${b.item.name.toLowerCase()}):** ${b.item.howItWorks}`,
    ].join("\n"),
    sources: sourcesFor([...topicSources(a), ...topicSources(b)]),
    followUps: [`Quiz me on the ${a.item.name.toLowerCase()}`, howWorks(b.item.name)],
  };
}
function quiz(query: string, topics: Topic[]): Answer {
  const names = topics.map((t) => t.item.name.toLowerCase());
  const words = tokens(query);
  let pool = questionPool.filter((q) => topics.length
    ? topics.some((t) => t.kind === "organ" ? q.from === t.item.name : t.item.organs.some((o) => q.href.endsWith(o)) || lessons.some((l) => l.system === t.item.id && l.title === q.from))
    : words.some((w) => tokens(`${q.from} ${q.q}`).includes(w)));
  if (pool.length < 3) pool = [...pool, ...questionPool.filter((q) => !pool.includes(q)).sort((a, b) => hash(query + a.q) - hash(query + b.q))];
  const picks = pool.slice(0, 3), L = "ABCD";
  return {
    text: [`**Quick quiz${names.length ? `: ${names.join(" and ")}` : ""}**`, "",
      ...picks.flatMap((q, i) => [`**${i + 1}. ${q.q}**`, ...q.options.map((o, j) => `- ${L[j]}. ${o}`), ""]),
      "**Answers**", ...picks.map((q, i) => `${i + 1}. **${L[q.answer]}**. ${q.why}`)].join("\n"),
    sources: topics.length ? sourcesFor(topics.flatMap(topicSources)) : sourcesFor(["openstax"]),
    followUps: ["Quiz me on something else", ...(names[0] ? [howWorks(names[0])] : ["How do nerves carry messages?"])],
  };
}

export function curatedAnswer(query: string): Answer {
  const flag = checkSafety(query);
  if (flag) return { text: SAFETY_REPLY[flag], sources: [], followUps: flag === "diagnosis" || flag === "medication" ? ["What questions should I ask at an appointment?", "How do the kidneys filter blood?"] : [] };
  const q = query.toLowerCase(), topics = findTopics(query);

  if (/\b(quiz|test me|questions? me)\b/.test(q)) return quiz(query, topics);
  if (/(compare|difference|versus|\bvs\b|differ)/.test(q) && topics.length >= 2) return compare(topics[0], topics[1]);
  if (/appointment/.test(q)) return {
    text: "**Questions people often find useful at an appointment**\n\n- What do you think is most likely, and what else could it be?\n- Do I need tests, and what would they tell us?\n- What are my options, including waiting?\n- What are the benefits and possible downsides of each?\n- What should make me come back sooner?\n\nBring a list of your symptoms with dates, your current medicines and any allergies.",
    sources: [], followUps: ["What does 'chronic' mean?", "What does 'inflammation' mean?"],
  };

  const defining = /(what (is|are|does)|define|meaning|mean\b|explain the (term|word))/.test(q);
  const term = glossary.filter((g) => new RegExp(`\\b${g.term.toLowerCase()}s?\\b`).test(q)).sort((a, b) => b.term.length - a.term.length)[0];
  if (term && defining && tokens(query).length <= 3) {
    const rel = organs.find((o) => o.id === term.related) ?? systems.find((s) => s.id === term.related);
    return {
      text: `**${term.term}**: ${term.plain}${rel ? `\n\nIt relates to the **${rel.name.toLowerCase()}**. ${rel.howItWorks}` : ""}`,
      sources: sourcesFor(rel?.sources ?? ["openstax"]), followUps: rel ? [howWorks(rel.name), `Quiz me on the ${rel.name.toLowerCase()}`] : ["How does stress affect the body?"],
    };
  }

  const qt = new Set(tokens(query));
  const best = faqs.map((f) => {
    const keys = new Set(f.keywords.map(stem)), hit = [...qt].filter((w) => keys.has(w)).length;
    return { f, score: qt.size ? hit / Math.sqrt(qt.size) : 0, hit };
  }).sort((a, b) => b.score - a.score)[0];
  if (best.score >= 0.99 && best.hit >= 1) return {
    text: best.f.answer, sources: sourcesFor(best.f.sources),
    followUps: faqs.filter((f) => f !== best.f).sort((a, b) => hash(query + a.q) - hash(query + b.q)).slice(0, 2).map((f) => f.q),
  };

  if (topics.length) {
    const t = topics[0], lifestyle = /(habit|lifestyle|healthy|keep|support|look after|care)/.test(q);
    const conditions = /(condition|disease|disorder|problem|illness)/.test(q);
    const body = t.kind === "organ" && conditions
      ? `**Conditions often associated with the ${t.item.name.toLowerCase()}**\n\n${bullets(t.item.conditions.map((c) => `**${c.name}:** ${c.text}`))}\n\nThis is general information, not a way to check symptoms.`
      : t.kind === "organ" && lifestyle
        ? `**Habits that support the ${t.item.name.toLowerCase()}**\n\n${bullets(t.item.lifestyle)}`
        : `**${t.item.name}**\n\n${t.item.description}\n\n**What it does**\n${bullets(t.item.functions)}\n\n**How it works**\n\n${t.item.howItWorks}`;
    return { text: body, sources: sourcesFor(topicSources(t)), followUps: [`Quiz me on the ${t.item.name.toLowerCase()}`, ...(t.kind === "organ" ? [`Which habits support the ${t.item.name.toLowerCase()}?`] : [])] };
  }

  const found = retrieve(query, 3).filter((f) => f.score > 3 && f.coverage >= 0.5);
  if (found.length) return {
    text: `Here is what the MediTwin library has on that.\n\n${found.slice(0, 2).map((f) => `**${f.title}**\n\n${f.body}`).join("\n\n")}`,
    sources: sourcesFor(found.slice(0, 2).flatMap((f) => f.sources)), followUps: faqs.slice(0, 2).map((f) => f.q),
  };
  return {
    text: "I don't have a curated answer for that yet, and I'd rather say so than guess.\n\nI can explain any of the ten organs or seven body systems, define a medical term, compare two organs or write you a short quiz. For wider topics, [MedlinePlus](https://medlineplus.gov) is a reliable place to look.",
    sources: [], followUps: ["Compare the heart and the lungs", "Quiz me on the kidneys", "What happens inside the body when we sleep?"],
  };
}
