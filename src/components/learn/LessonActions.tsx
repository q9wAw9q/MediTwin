"use client";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { Quiz } from "@/components/Quiz";
import { getLesson, lessons } from "@/lib/content";
import { useStore } from "@/lib/store";
import { useLearningTimer } from "@/lib/use-learning-timer";
export function LessonActions({ id }: { id: string }) {
  const l = getLesson(id)!, done = useStore((s) => !!s.lessons[id]), path = useStore((s) => s.path), { completeLesson, uncompleteLesson } = useStore.getState();
  useLearningTimer();
  const order = path?.weeks.flatMap((w) => w.lessons) ?? [], inPath = order.includes(id);
  const nextId = inPath ? order[order.indexOf(id) + 1] : lessons[(lessons.findIndex((x) => x.id === id) + 1) % lessons.length].id, next = nextId ? getLesson(nextId) : null;
  return (
    <>
      <section id="quiz"><h2 className="mb-1 text-2xl">Check your knowledge</h2><p className="mb-4 text-muted">Two or more correct answers complete the lesson.</p><Quiz id={`lesson:${id}`} label={l.title} href={`/learn/${id}`} questions={l.quiz} onDone={(n) => { if (n >= 2) completeLesson(id); }} /></section>
      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-6">
        {done ? <><span className="flex items-center gap-2 font-semibold text-good"><Check className="size-5" />Lesson complete</span><button className="link text-[15px]" onClick={() => uncompleteLesson(id)}>Undo</button></> : <button className="btn btn-ghost" onClick={() => completeLesson(id)}><Check className="size-4.5" />Mark complete</button>}
        {next && <Link className="btn btn-primary ml-auto" href={`/learn/${next.id}`}>{inPath ? "Next in your path" : "Next lesson"}: {next.title}<ArrowRight className="size-4.5" /></Link>}
      </div>
    </>
  );
}
