/** Deterministic guardrails that run before any answer is produced, with or without an AI model. */
export type SafetyFlag = "emergency" | "selfharm" | "diagnosis" | "medication" | null;

const EMERGENCY = [
  /chest (pain|tightness|pressure)/, /(can'?t|cannot|struggling to|trouble|difficulty) breath/, /(face|arm|leg).{0,20}(droop|numb|weak)/,
  /slurred speech/, /(coughing|vomiting|throwing) up blood/, /severe (bleeding|allergic|headache|abdominal|stomach)/, /bleeding (heavily|won'?t stop|that won'?t stop)/,
  /(passed out|unconscious|unresponsive|not waking)/, /anaphyla/, /overdos/, /(having|had) a (seizure|stroke|heart attack)/, /swallowed (poison|bleach)/,
];
const SELF_HARM = [/suicid/, /kill (myself|me)\b/, /end (my|it all) ?(life)?$/, /end my life/, /(hurt|harm|cut) myself/, /want to die/, /self[- ]harm/];
/** Marks a question as being about the person now, as opposed to a general question about the topic. */
const PERSONAL = /\b(i|i'm|im|i've|my|me|he|she|his|her|we|our|someone|child|baby|husband|wife|mum|mom|dad|father|mother|friend|son|daughter)\b/;
const EDUCATIONAL = /^(what (is|are|causes|happens)|how (does|do|is)|why (does|do|is)|explain|define|describe|summari[sz]e|compare|quiz)/;

const DIAGNOSIS = [/do i have/, /(what'?s|what is) wrong with me/, /diagnos(e|is) (me|my)/, /is (this|it|my .{1,40}) (cancer|serious|a tumou?r|normal|an infection)/, /should i be worried/, /my (symptoms|test results|blood results|scan)/];
const MEDICATION = [/(what|which|how much|how many).{0,30}(dose|dosage|mg|milligrams?|tablets?|pills?)/, /prescri(be|ption) (me|for)/, /(should|can|could) i (take|stop taking|double|mix|combine)/, /(what|which) (medicine|medication|drug|antibiotic|painkiller)s? (should|can|do) i/];

export function checkSafety(input: string): SafetyFlag {
  const t = input.toLowerCase().replace(/[’‘]/g, "'").trim();
  if (SELF_HARM.some((r) => r.test(t)) && !(EDUCATIONAL.test(t) && !PERSONAL.test(t))) return "selfharm";
  if (EMERGENCY.some((r) => r.test(t)) && (PERSONAL.test(t) || !EDUCATIONAL.test(t))) return "emergency";
  if (MEDICATION.some((r) => r.test(t))) return "medication";
  if (DIAGNOSIS.some((r) => r.test(t))) return "diagnosis";
  return null;
}

export const SAFETY_REPLY: Record<Exclude<SafetyFlag, null>, string> = {
  emergency:
    "**This could be urgent. Please contact your local emergency number now** (for example 112 in India and the EU, 911 in the US, 999 in the UK), or ask someone near you to call.\n\nI'm an education tool and can't assess symptoms. Don't wait for an answer here. If you can, stay with someone until help arrives.",
  selfharm:
    "I'm really glad you wrote this down. **You deserve support from a person right now.**\n\nIf you might act on these thoughts, please call your local emergency number (112 in India and the EU, 911 in the US, 999 in the UK) or go to the nearest emergency department. You can also find a free helpline in your country at [findahelpline.com](https://findahelpline.com). If someone you trust is nearby, tell them how you're feeling and ask them to stay with you.\n\nI'm an education tool, so I can't give the help you need, but trained people can.",
  diagnosis:
    "I can't diagnose symptoms or interpret personal results. **A doctor, nurse or pharmacist is the right person for that**, because they can examine you and see your history. If symptoms are severe, sudden or getting worse, seek urgent care.\n\nI can help you prepare. Ask me how the organ works, what a medical term means, or what questions you might take to an appointment.",
  medication:
    "I can't recommend medicines or doses, or say whether it's safe to start, stop or combine them. **Please ask a pharmacist or doctor**, who can check your history and other medicines. If you think someone has taken too much, contact emergency services or a poison centre now.\n\nI'm happy to explain how the related organ or body process works.",
};
