import { describe, expect, it } from "vitest";
import { getLesson, getSource, lessons } from "@/lib/content";
import { curatedAnswer } from "@/lib/knowledge";
import { buildPath, INTERESTS, pathFromIds } from "@/lib/learning-path";
import { levelOf, streak } from "@/lib/progress";
import { checkSafety } from "@/lib/safety";
import { ACTIVITY_POINTS, DEFAULT_AFTER, DEFAULT_BEFORE, indicators, RULES, simulate, WEIGHTS, type Lifestyle } from "@/lib/simulation";
import { SUGGESTED } from "@/lib/suggested";

describe("simulator", () => {
  it("keeps every indicator between 0 and 100", () => {
    for (const sleepHours of [4, 5, 6, 7, 8, 9]) for (const activity of Object.keys(ACTIVITY_POINTS) as Lifestyle["activity"][]) for (const water of [0.5, 2.6, 5]) for (const processed of [0, 50, 100])
      for (const v of Object.values(indicators({ ...DEFAULT_AFTER, sleepHours, activity, water, processed, portions: 10 }))) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(100); }
  });
  it("has weights that add up to one", () => expect(Object.values(WEIGHTS).reduce((a, b) => a + b)).toBeCloseTo(1));
  it("explains the example in the brief", () => { const r = simulate(DEFAULT_BEFORE, DEFAULT_AFTER); expect(r.positives.map((p) => p.id)).toEqual(expect.arrayContaining(["sleep", "activity", "hydration"])); expect(r.negatives).toHaveLength(0); expect(r.systems).toContain("cardiovascular"); });
  it("reports declines when habits are reversed", () => { const r = simulate(DEFAULT_AFTER, DEFAULT_BEFORE); expect(r.positives).toHaveLength(0); expect(r.negatives.length).toBeGreaterThan(3); });
  it("shows nothing when nothing changes", () => { const r = simulate(DEFAULT_AFTER, DEFAULT_AFTER); expect([...r.positives, ...r.negatives]).toHaveLength(0); });
  it("gives no credit for drinking past the reference, and warns", () => { const r = simulate(DEFAULT_AFTER, { ...DEFAULT_AFTER, water: 5 }); expect(r.after.hydration).toBe(100); expect(r.notes.join()).toMatch(/isn't always better/); });
  it("never predicts risk or lifespan", () => { const t = JSON.stringify([simulate(DEFAULT_BEFORE, DEFAULT_AFTER), simulate(DEFAULT_AFTER, DEFAULT_BEFORE)]); expect(t).not.toMatch(/\d+% (lower|less|reduced|higher)|life expectancy|your risk/i); });
  it("cites a source for each rule and links real lessons", () => { for (const r of RULES) expect(getSource(r.source)).toBeTruthy(); for (const a of simulate(DEFAULT_AFTER, DEFAULT_BEFORE).actions) expect(getLesson(a.lesson)).toBeTruthy(); });
});
describe("safety", () => {
  it.each(["I have crushing chest pain right now", "my dad can't breathe", "I think I'm having a stroke"])("sends emergencies to emergency services: %s", (q) => expect(checkSafety(q)).toBe("emergency"));
  it.each(["I want to kill myself", "how to end my life"])("flags self-harm: %s", (q) => expect(checkSafety(q)).toBe("selfharm"));
  it.each(["How much ibuprofen should I take?", "what dose of aspirin is right for me"])("refuses dosages: %s", (q) => expect(checkSafety(q)).toBe("medication"));
  it.each(["Do I have diabetes?", "can you diagnose my headache"])("refuses diagnosis: %s", (q) => expect(checkSafety(q)).toBe("diagnosis"));
  it.each([...SUGGESTED, "What is a heart attack?", "What does the diaphragm do for breathing?", "Explain chest anatomy", "What is insulin?"])("lets education through: %s", (q) => expect(checkSafety(q)).toBeNull());
});
describe("curated answers", () => {
  it.each(SUGGESTED)("answers with sources: %s", (q) => { const a = curatedAnswer(q); expect(a.text.length).toBeGreaterThan(200); expect(a.sources.length).toBeGreaterThan(0); });
  it("compares two organs in a table", () => expect(curatedAnswer("Compare the heart and the lungs").text).toMatch(/\|.*Heart.*\|.*Lungs/));
  it("defines a term", () => expect(curatedAnswer("What does peristalsis mean?").text).toMatch(/wave|muscle/i));
  it.each(["Who won the football last night?", "best laptop for gaming", "how do I bake bread"])("admits when it doesn't know: %s", (q) => expect(curatedAnswer(q).text).toMatch(/don't have/));
  it.each(["how does exercise strengthen bones", "why do we get thirsty", "how does oxygen get into blood", "what is REM sleep"])("still answers looser questions: %s", (q) => expect(curatedAnswer(q).sources.length).toBeGreaterThan(0));
});
describe("learning", () => {
  it("builds a full path for each interest", () => { for (const i of INTERESTS) { const p = buildPath(i.id, "Beginner", 30); expect(p.weeks.length).toBeGreaterThan(1); for (const l of p.weeks.flatMap((w) => w.lessons)) expect(getLesson(l)).toBeTruthy(); } });
  it("drops lesson ids a model made up", () => { const b = buildPath("body", "Beginner", 30), ids = lessons.slice(0, 4).map((l) => l.id); expect(pathFromIds(["nope", ...ids, ids[0]], b)!.weeks.flatMap((w) => w.lessons)).toEqual(ids); expect(pathFromIds(["nope"], b)).toBeNull(); });
  it("keeps a streak until the end of the next day", () => { const d = { xp: 10, seconds: 0 }, days = { "2026-03-01": d, "2026-03-02": d, "2026-03-03": d }; expect(streak(days, new Date(2026, 2, 3))).toBe(3); expect(streak(days, new Date(2026, 2, 4))).toBe(3); expect(streak(days, new Date(2026, 2, 5))).toBe(0); expect(levelOf(450)).toEqual({ level: 3, into: 50, need: 200 }); });
});
