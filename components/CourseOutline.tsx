import Link from "next/link";
import { COURSE } from "@/lib/course";
import { Clock, Zap, Lock } from "lucide-react";

export default function CourseOutline() {
  return (
    <div className="space-y-10">
      {COURSE.map((ch, idx) => (
        <section key={ch.slug}>
          <div className="flex items-baseline gap-3 mb-1">
            <span className="text-xs font-mono text-[var(--muted)]">
              CHAPTER {String(idx + 1).padStart(2, "0")}
            </span>
          </div>
          <h3 className="text-xl font-semibold tracking-tight">{ch.title}</h3>
          <p className="text-[var(--muted)] text-sm mb-4">{ch.tagline}</p>
          <ul className="border border-[var(--border)] rounded-lg divide-y divide-[var(--border)] overflow-hidden bg-[var(--card)]">
            {ch.lessons.map((l) => {
              const Comp = l.status === "ready" ? Link : "div";
              const href = l.status === "ready" ? `/learn/${l.slug}/` : "#";
              return (
                <Comp
                  key={l.slug}
                  href={href as string}
                  className={`flex items-center gap-4 px-4 py-3 text-sm transition ${
                    l.status === "ready"
                      ? "hover:bg-[var(--muted-bg)] cursor-pointer"
                      : "opacity-55"
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium">{l.title}</span>
                      {l.interactive && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono bg-[var(--accent)]/10 text-[var(--accent)] px-1.5 py-0.5 rounded">
                          <Zap size={10} /> hands-on
                        </span>
                      )}
                      {l.status === "soon" && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono text-[var(--muted)] border border-[var(--border)] px-1.5 py-0.5 rounded">
                          <Lock size={10} /> coming soon
                        </span>
                      )}
                    </div>
                    <p className="text-[var(--muted)] text-[13px] mt-0.5 line-clamp-1">
                      {l.summary}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 text-[var(--muted)] font-mono text-xs shrink-0">
                    <Clock size={12} /> {l.minutes}m
                  </div>
                </Comp>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
