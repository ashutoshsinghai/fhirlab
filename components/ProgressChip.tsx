"use client";

import { useEffect, useState } from "react";
import { useProgress } from "@/lib/progress";
import { flatLessons } from "@/lib/course";

export default function ProgressChip() {
  const completed = useProgress((s) => s.completed);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);

  const total = flatLessons().length;
  const validSlugs = new Set(flatLessons().map((l) => l.slug));
  const done = hydrated
    ? Object.keys(completed).filter((s) => validSlugs.has(s)).length
    : 0;
  const pct = total > 0 ? (done / total) * 100 : 0;

  return (
    <div
      className="hidden sm:flex items-center gap-2 border border-[var(--border)] rounded-full pl-3 pr-2 py-1 bg-[var(--card)]"
      title={`${done} of ${total} lessons complete`}
    >
      <span className="font-mono text-[11px] text-[var(--muted)] tabular-nums">
        {done}
        <span className="text-[var(--muted)]/60"> / {total}</span>
      </span>
      <div className="w-14 h-1.5 bg-[var(--muted-bg)] rounded-full overflow-hidden">
        <div
          className="h-full bg-[var(--accent)] transition-[width] duration-500 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
