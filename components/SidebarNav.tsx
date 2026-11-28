"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { COURSE } from "@/lib/course";
import { ChevronRight } from "lucide-react";

export default function SidebarNav() {
  const pathname = usePathname();
  const currentSlug = pathname?.split("/").filter(Boolean).pop() ?? "";

  const chapterOfCurrent =
    COURSE.find((c) => c.lessons.some((l) => l.slug === currentSlug))?.slug ?? COURSE[0].slug;

  const [openChapter, setOpenChapter] = useState(chapterOfCurrent);
  useEffect(() => setOpenChapter(chapterOfCurrent), [chapterOfCurrent]);

  return (
    <nav className="text-sm">
      <div className="text-[10px] font-mono uppercase tracking-[0.15em] text-[var(--muted)] mb-4 px-2">
        Course
      </div>
      <ul className="space-y-0.5">
        {COURSE.map((ch, idx) => {
          const open = openChapter === ch.slug;
          const readyCount = ch.lessons.filter((l) => l.status === "ready").length;
          return (
            <li key={ch.slug}>
              <button
                onClick={() => setOpenChapter(open ? "" : ch.slug)}
                className={`w-full flex items-center gap-2 px-2 py-2 rounded-md text-left transition ${
                  open ? "text-[var(--foreground)]" : "text-[var(--muted)] hover:text-[var(--foreground)]"
                }`}
              >
                <ChevronRight
                  size={13}
                  className={`shrink-0 transition-transform ${open ? "rotate-90" : ""}`}
                />
                <span className="font-mono text-[11px] text-[var(--muted)] tabular-nums shrink-0">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span className="font-medium truncate">{ch.title}</span>
                <span className="ml-auto font-mono text-[10px] text-[var(--muted)] shrink-0">
                  {readyCount}/{ch.lessons.length}
                </span>
              </button>
              {open && (
                <ul className="pl-7 mt-0.5 mb-2 space-y-px border-l border-[var(--border)] ml-[14px]">
                  {ch.lessons.map((l) => {
                    const isCurrent = l.slug === currentSlug;
                    const ready = l.status === "ready";
                    return (
                      <li key={l.slug} className="relative">
                        {isCurrent && (
                          <span className="absolute -left-[1px] top-1 bottom-1 w-[2px] bg-[var(--accent)] rounded-full" />
                        )}
                        {ready ? (
                          <Link
                            href={`/learn/${l.slug}/`}
                            className={`block px-2.5 py-1.5 rounded text-[13px] leading-snug transition ${
                              isCurrent
                                ? "text-[var(--foreground)] font-medium bg-[var(--muted-bg)]"
                                : "text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--muted-bg)]"
                            }`}
                          >
                            {l.title}
                          </Link>
                        ) : (
                          <div className="px-2.5 py-1.5 text-[13px] leading-snug text-[var(--muted)]/70 flex items-center justify-between gap-2">
                            <span className="truncate">{l.title}</span>
                            <span className="text-[9.5px] font-mono uppercase tracking-wider text-[var(--muted)]/80 shrink-0">
                              soon
                            </span>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
