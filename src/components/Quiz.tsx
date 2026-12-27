"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import { Check, RotateCcw, X } from "lucide-react";
import type { Question } from "@/lib/types";
import { useStore } from "@/lib/store";

export function Options({ q, choice, onChoose }: { q: Question; choice: number | null; onChoose: (i: number) => void }) {
  return (
    <div className="grid gap-2">
      {q.options.map((o, i) => {
        const done = choice !== null, right = i === q.answer, mine = i === choice;
        return (
          <button key={o} disabled={done} onClick={() => onChoose(i)} className={`flex min-h-12 items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-left transition-colors ${!done ? "border-line hover:border-cyan hover:bg-raise/60" : right ? "border-good bg-good/12" : mine ? "border-bad bg-bad/12" : "border-line text-muted"}`}>
            {o}{done && right && <Check className="size-5 shrink-0 text-good" aria-label="Correct answer" />}{done && mine && !right && <X className="size-5 shrink-0 text-bad" aria-label="Your answer, incorrect" />}
          </button>
        );
      })}
    </div>
  );
}
export function Quiz({ id, label, href, questions, onDone }: { id: string; label: string; href: string; questions: Question[]; onDone?: (correct: number) => void }) {
  const [at, setAt] = useState(0), [choice, setChoice] = useState<number | null>(null), [right, setRight] = useState(0), [done, setDone] = useState(false);
  const addQuiz = useStore((s) => s.addQuiz), q = questions[at];
  const next = () => {
    if (at < questions.length - 1) { setAt(at + 1); setChoice(null); return; }
    addQuiz(id, label, href, right, questions.length); setDone(true); onDone?.(right);
  };
  if (done) return (
    <div className="panel p-6 text-center">
      <p className="text-4xl font-bold">{right}<span className="text-muted">/{questions.length}</span></p>
      <p className="mt-2">{right === questions.length ? "Every answer correct." : right > 0 ? "Good start. Review the explanations and try again." : "Worth another read, then try again."}</p>
      <button className="btn btn-ghost mt-4" onClick={() => { setAt(0); setChoice(null); setRight(0); setDone(false); }}><RotateCcw className="size-4" />Try again</button>
    </div>
  );
  return (
    <div className="panel p-5 sm:p-6">
      <p className="text-sm text-muted">Question {at + 1} of {questions.length}</p>
      <motion.div key={at} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }}>
        <h3 className="mt-1 mb-4 text-lg">{q.q}</h3>
        <Options q={q} choice={choice} onChoose={(i) => { setChoice(i); if (i === q.answer) setRight(right + 1); }} />
      </motion.div>
      <div aria-live="polite">{choice !== null && <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><p className="max-w-prose flex-1 basis-64"><strong>{choice === q.answer ? "Correct. " : "Not quite. "}</strong>{q.why}</p><button className="btn btn-primary" onClick={next}>{at < questions.length - 1 ? "Next question" : "See result"}</button></div>}</div>
    </div>
  );
}
