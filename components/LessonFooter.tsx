"use client";

import Link from "next/link";
import { adjacentLessons } from "@/lib/course";
import { useProgress } from "@/lib/progress";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Circle } from "lucide-react";
import posthog from "posthog-js";

export default function LessonFooter({ slug }: { slug: string }) {
  const { prev, next } = adjacentLessons(slug);
  const markComplete = useProgress((s) => s.markComplete);
  const isComplete = useProgress((s) => s.isComplete);
  const completedLessonCount = useProgress((s) => Object.keys(s.completed).length);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const done = hydrated && isComplete(slug);

  function handleMarkComplete() {
    if (!done && process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN && process.env.NEXT_PUBLIC_POSTHOG_HOST) {
      posthog.capture("lesson_completed", {
        lesson_slug: slug,
        total_completed_lessons: completedLessonCount + 1,
      });
    }
    markComplete(slug);
  }

  return (
    <div className="mt-16 pt-8 border-t border-[var(--border)]">
      <button
        onClick={handleMarkComplete}
        className={`w-full flex items-center justify-center gap-2 py-3 rounded-lg border text-sm font-medium transition ${
          done
            ? "bg-[var(--accent)]/10 border-[var(--accent)]/40 text-[var(--accent)]"
            : "border-[var(--border)] hover:bg-[var(--muted-bg)]"
        }`}
      >
        {done ? <CheckCircle2 size={16} /> : <Circle size={16} />}
        {done ? "Lesson marked complete" : "Mark this lesson complete"}
      </button>

      <div className="grid grid-cols-2 gap-3 mt-6">
        {prev ? (
          <Link
            href={`/learn/${prev.slug}/`}
            className="group border border-[var(--border)] rounded-lg p-4 hover:bg-[var(--muted-bg)]"
          >
            <div className="text-xs text-[var(--muted)] flex items-center gap-1">
              <ArrowLeft size={12} /> Previous
            </div>
            <div className="font-medium mt-1 text-sm">{prev.title}</div>
          </Link>
        ) : (
          <div />
        )}
        {next ? (
          <Link
            href={`/learn/${next.slug}/`}
            className="group border border-[var(--border)] rounded-lg p-4 hover:bg-[var(--muted-bg)] text-right"
          >
            <div className="text-xs text-[var(--muted)] flex items-center gap-1 justify-end">
              Next <ArrowRight size={12} />
            </div>
            <div className="font-medium mt-1 text-sm">{next.title}</div>
          </Link>
        ) : (
          <div />
        )}
      </div>
    </div>
  );
}
