import { findLesson } from "@/lib/course";
import { Clock, Zap } from "lucide-react";

export default function LessonHeader({ slug }: { slug: string }) {
  const lesson = findLesson(slug);
  if (!lesson) return null;
  return (
    <header className="pb-8 mb-10 border-b border-[var(--border)]">
      <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--muted)] mb-3 flex items-center gap-2">
        <span>{lesson.chapter.title}</span>
        <span>·</span>
        <span className="inline-flex items-center gap-1">
          <Clock size={11} /> {lesson.minutes} min read
        </span>
        {lesson.interactive && (
          <>
            <span>·</span>
            <span className="inline-flex items-center gap-1 text-[var(--accent)]">
              <Zap size={11} /> hands-on
            </span>
          </>
        )}
      </div>
      <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.08]">
        {lesson.title}
      </h1>
      <p className="mt-4 text-lg text-[var(--muted)] leading-relaxed max-w-2xl">
        {lesson.summary}
      </p>
    </header>
  );
}
