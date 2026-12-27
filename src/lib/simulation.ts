/**
 * Lifestyle simulation engine.
 *
 * Every indicator is a "habit alignment" value from 0 to 100: how closely the chosen habit matches
 * published general guidance. The numbers are ILLUSTRATIVE teaching rules written for this app. They are not
 * validated, not clinical and say nothing about an individual's health, disease risk or lifespan.
 */
import type { SystemId } from "./types";

export type Activity = "sedentary" | "light" | "moderate" | "high";
export type Stress = "low" | "moderate" | "high";
export type Regularity = "irregular" | "mostly" | "regular";
export type NutritionPreset = "balanced" | "processed" | "lowproduce" | "custom";

export interface Lifestyle {
  sleepHours: number; // 4–9
  regularity: Regularity;
  activity: Activity;
  water: number; // litres of drinks per day, 0.5–5
  waterReference: number; // litres of drinks per day used for comparison
  nutrition: NutritionPreset;
  portions: number; // fruit and vegetable portions, 0–10
  processed: number; // % of diet from ultra-processed foods, 0–100
  wholegrain: boolean;
  stress: Stress;
}
export type IndicatorId = "sleep" | "activity" | "hydration" | "nutrition" | "wellness";
export type Indicators = Record<IndicatorId, number>;

export const NUTRITION_PRESETS: Record<Exclude<NutritionPreset, "custom">, Pick<Lifestyle, "portions" | "processed" | "wholegrain">> = {
  balanced: { portions: 5, processed: 15, wholegrain: true },
  processed: { portions: 2, processed: 65, wholegrain: false },
  lowproduce: { portions: 1, processed: 35, wholegrain: true },
};
export const DEFAULT_BEFORE: Lifestyle = {
  sleepHours: 5, regularity: "irregular", activity: "sedentary", water: 0.9, waterReference: 2.6,
  nutrition: "processed", ...NUTRITION_PRESETS.processed, stress: "high",
};
export const DEFAULT_AFTER: Lifestyle = {
  sleepHours: 8, regularity: "regular", activity: "moderate", water: 2.6, waterReference: 2.6,
  nutrition: "balanced", ...NUTRITION_PRESETS.balanced, stress: "moderate",
};

export const SLEEP_POINTS: Record<number, number> = { 4: 20, 5: 40, 6: 65, 7: 100, 8: 100, 9: 100 };
export const REGULARITY_POINTS: Record<Regularity, number> = { irregular: 20, mostly: 65, regular: 100 };
export const ACTIVITY_POINTS: Record<Activity, number> = { sedentary: 10, light: 45, moderate: 90, high: 100 };
export const STRESS_POINTS: Record<Stress, number> = { low: 100, moderate: 65, high: 30 };
export const WEIGHTS = { sleep: 0.25, activity: 0.25, nutrition: 0.25, hydration: 0.15, stress: 0.1 };

const clamp = (v: number, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, v));

export function indicators(l: Lifestyle): Indicators {
  const hours = clamp(Math.round(l.sleepHours), 4, 9);
  const sleep = 0.7 * SLEEP_POINTS[hours] + 0.3 * REGULARITY_POINTS[l.regularity];
  const activity = ACTIVITY_POINTS[l.activity];
  const hydration = clamp((l.water / l.waterReference) * 100);
  const nutrition =
    50 * Math.min(1, l.portions / 5) + 35 * (1 - clamp((l.processed - 15) / 60, 0, 1)) + (l.wholegrain ? 15 : 0);
  const wellness =
    WEIGHTS.sleep * sleep + WEIGHTS.activity * activity + WEIGHTS.nutrition * nutrition +
    WEIGHTS.hydration * hydration + WEIGHTS.stress * STRESS_POINTS[l.stress];
  const r = (v: number) => Math.round(clamp(v));
  return { sleep: r(sleep), activity: r(activity), hydration: r(hydration), nutrition: r(nutrition), wellness: r(wellness) };
}
/** Dashboard-only blend of the habits that most shape day-to-day energy balance. */
export const energyHabits = (i: Indicators) => Math.round((i.sleep + i.activity + i.nutrition) / 3);

export const INDICATOR_LABEL: Record<IndicatorId, string> = {
  sleep: "Sleep consistency", activity: "Activity", hydration: "Hydration", nutrition: "Nutrition", wellness: "General habits",
};

export const RULES: { id: string; title: string; rule: string; basis: string; source: string }[] = [
  { id: "sleep", title: "Sleep consistency", rule: "70% sleep duration (4 h = 20, 5 h = 40, 6 h = 65, 7–9 h = 100) + 30% schedule regularity (irregular 20, mostly 65, regular 100).", basis: "CDC advises adults to sleep at least 7 hours. The points and the 70/30 split are our teaching choice.", source: "cdc-sleep" },
  { id: "activity", title: "Activity", rule: "Sedentary = 10, light = 45, moderate = 90, high = 100.", basis: "'Moderate' means about 150 to 300 minutes of moderate activity a week, the WHO range for adults.", source: "who-activity" },
  { id: "hydration", title: "Hydration", rule: "Daily drinks ÷ chosen reference × 100, capped at 100. Drinking past the reference adds nothing.", basis: "US reference intakes for total water are about 3.7 L (men) and 2.7 L (women), roughly 80% from drinks. That gives about 3.0 L and 2.2 L.", source: "nasem-water" },
  { id: "nutrition", title: "Nutrition", rule: "Up to 50 for fruit and vegetables (5 portions = full), up to 35 for a lower share of ultra-processed food (15% or less = full, 75% or more = 0), 15 for whole grains.", basis: "WHO suggests at least 400 g, about five portions, of fruit and vegetables a day plus whole grains. The split is our teaching choice.", source: "who-diet" },
  { id: "wellness", title: "General habits", rule: "25% sleep + 25% activity + 25% nutrition + 15% hydration + 10% stress level (low 100, moderate 65, high 30).", basis: "A simple weighted average so that you can see several habits move together. It isn't a health score.", source: "cdc-stress" },
];

export interface Insight { id: string; title: string; text: string; systems: SystemId[]; source: string }

const EXPLAIN: Record<string, { up: Omit<Insight, "id">; down: Omit<Insight, "id"> }> = {
  sleep: {
    up: { title: "More time for restorative sleep", text: "A longer, steadier night leaves room for more full cycles of non-REM and REM sleep. In deep sleep, heart rate and breathing fall to their lowest levels, and sleep supports memory and attention.", systems: ["nervous", "cardiovascular"], source: "ninds-sleep" },
    down: { title: "Less time for restorative sleep", text: "A shorter or irregular night cuts off later cycles, where REM periods are longest, and shifts the body clock. People commonly notice poorer attention the next day.", systems: ["nervous", "cardiovascular"], source: "ninds-sleep" },
  },
  activity: {
    up: { title: "More demand, more adaptation", text: "Working muscles ask for more oxygen, so heart rate and breathing rise during activity. Repeated over weeks, the heart can pump more blood per beat and muscles use oxygen more effectively.", systems: ["cardiovascular", "respiratory", "muscular", "skeletal"], source: "cdc-activity" },
    down: { title: "Less training stimulus", text: "Heart, muscles and bones adapt to what they are asked to do. With less movement, the stimulus that maintains those adaptations is smaller.", systems: ["cardiovascular", "muscular", "skeletal"], source: "cdc-activity" },
  },
  hydration: {
    up: { title: "Easier fluid balance", text: "Water helps carry nutrients and waste, cushions joints and supports temperature control through sweat. The kidneys can balance fluids without having to concentrate urine as strongly.", systems: ["urinary", "cardiovascular", "digestive"], source: "cdc-water" },
    down: { title: "Kidneys conserve more water", text: "With less fluid coming in, the brain triggers thirst and the kidneys reabsorb more water, producing a smaller amount of more concentrated urine.", systems: ["urinary", "nervous"], source: "niddk-kidneys" },
  },
  nutrition: {
    up: { title: "A wider supply of nutrients and fibre", text: "Vegetables, fruit and whole grains bring vitamins, minerals and fibre. Fibre supports bowel movement and feeds bacteria in the large intestine.", systems: ["digestive", "cardiovascular"], source: "who-diet" },
    down: { title: "Less fibre and variety", text: "Diets heavy in ultra-processed food tend to carry more free sugars and salt with less fibre, leaving gut bacteria less to ferment.", systems: ["digestive", "cardiovascular"], source: "who-diet" },
  },
  stress: {
    up: { title: "Fewer alarm signals", text: "With less frequent stress, the fast adrenaline response and the slower cortisol response are switched on less often, which can make it easier to wind down for sleep.", systems: ["nervous", "cardiovascular"], source: "cdc-stress" },
    down: { title: "The alarm system is on more often", text: "Stress raises heart rate within seconds through adrenaline and keeps glucose available through cortisol. When that is frequent, sleep and other habits can slip.", systems: ["nervous", "cardiovascular"], source: "cdc-stress" },
  },
};

const ACTIONS: Record<string, { text: string; lesson: string }> = {
  sleep: { text: "Learn how light and regular timing set your body clock", lesson: "body-clock" },
  activity: { text: "See what movement does within seconds, and over months", lesson: "move-basics" },
  hydration: { text: "Find out how thirst and the kidneys balance fluids", lesson: "water-roles" },
  nutrition: { text: "Review what each food group contributes", lesson: "food-groups" },
  stress: { text: "Understand the fast and slow arms of the stress response", lesson: "stress-response" },
};

export interface SimulationResult {
  before: Indicators; after: Indicators;
  positives: Insight[]; negatives: Insight[]; notes: string[];
  improvements: { id: string; label: string; value: number }[];
  actions: { text: string; lesson: string }[];
  systems: SystemId[];
}

export function simulate(from: Lifestyle, to: Lifestyle): SimulationResult {
  const before = indicators(from), after = indicators(to);
  const delta: Record<string, number> = {
    sleep: after.sleep - before.sleep, activity: after.activity - before.activity,
    hydration: after.hydration - before.hydration, nutrition: after.nutrition - before.nutrition,
    stress: STRESS_POINTS[to.stress] - STRESS_POINTS[from.stress],
  };
  const positives: Insight[] = [], negatives: Insight[] = [];
  for (const [id, d] of Object.entries(delta)) {
    if (d > 0) positives.push({ id, ...EXPLAIN[id].up });
    else if (d < 0) negatives.push({ id, ...EXPLAIN[id].down });
  }
  const levels: { id: string; label: string; value: number }[] = [
    ...(["sleep", "activity", "hydration", "nutrition"] as const).map((id) => ({ id, label: INDICATOR_LABEL[id], value: after[id] })),
    { id: "stress", label: "Stress", value: STRESS_POINTS[to.stress] },
  ];
  const improvements = levels.filter((l) => l.value < 80).sort((a, b) => a.value - b.value);
  const focus = [...improvements.map((l) => l.id), ...Object.keys(delta).filter((k) => delta[k] !== 0)];
  const actions = [...new Set(focus.length ? focus : ["sleep", "activity"])].slice(0, 4).map((id) => ACTIONS[id]);

  const notes: string[] = [];
  if (to.water > to.waterReference * 1.6)
    notes.push("More water isn't always better. Drinking far beyond what the kidneys can excrete can dilute blood sodium.");
  if (to.activity === "high" && to.water < to.waterReference)
    notes.push("Hard or hot activity increases sweat losses, so fluid needs may be higher than the reference used here.");
  if (to.activity === "high" && to.sleepHours < 7)
    notes.push("Training adaptations happen during recovery, and sleep is a large part of it.");
  if (to.sleepHours === 9) notes.push("Many adults do well on 7 to 9 hours. This tool gives no extra points for sleeping longer.");

  const systems = [...new Set([...positives, ...negatives].flatMap((i) => i.systems))];
  return { before, after, positives, negatives, notes, improvements, actions, systems };
}
