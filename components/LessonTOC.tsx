"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

type Item = { id: string; text: string; level: 2 | 3 };

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60);
}

export default function LessonTOC() {
  const [items, setItems] = useState<Item[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    setActiveId(null);
    const scope = document.querySelector(".prose-lesson");
    if (!scope) return;
    const headings = Array.from(
      scope.querySelectorAll<HTMLHeadingElement>("h2, h3"),
    );
    const list: Item[] = headings.map((h) => {
      if (!h.id) h.id = slugify(h.textContent ?? "");
      return {
        id: h.id,
        text: h.textContent ?? "",
        level: h.tagName === "H2" ? 2 : 3,
      };
    });
    setItems(list);

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActiveId(visible[0].target.id);
      },
      { rootMargin: "-80px 0px -70% 0px", threshold: 0 },
    );
    headings.forEach((h) => io.observe(h));
    return () => io.disconnect();
  }, [pathname]);

  if (items.length === 0) return null;

  return (
    <nav aria-label="On this page" className="text-sm">
      <div className="text-[10px] font-mono uppercase tracking-[0.15em] text-[var(--muted)] mb-3">
        On this page
      </div>
      <ul className="space-y-1 border-l border-[var(--border)]">
        {items.map((it) => {
          const active = it.id === activeId;
          return (
            <li key={it.id} className={it.level === 3 ? "pl-4" : ""}>
              <a
                href={`#${it.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  const el = document.getElementById(it.id);
                  if (el) {
                    el.scrollIntoView({ behavior: "smooth", block: "start" });
                    history.replaceState(null, "", `#${it.id}`);
                  }
                }}
                className={`block -ml-px pl-3 py-1 border-l-2 transition text-[13px] leading-snug ${
                  active
                    ? "border-[var(--accent)] text-[var(--foreground)] font-medium"
                    : "border-transparent text-[var(--muted)] hover:text-[var(--foreground)] hover:border-[var(--border)]"
                }`}
              >
                {it.text}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
