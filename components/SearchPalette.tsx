"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import MiniSearch, { type SearchResult } from "minisearch";
import { Search, BookOpen, Hash, Terminal, Home, CornerDownLeft, X } from "lucide-react";
import { SEARCH_INDEX, type SearchItem } from "@/lib/searchContent";
import posthog from "posthog-js";

type Props = { open: boolean; onClose: () => void };

const KIND_ORDER: SearchItem["kind"][] = ["lesson", "heading", "template", "page"];
const KIND_LABEL: Record<SearchItem["kind"], string> = {
  lesson: "Lessons",
  heading: "Sections",
  template: "Templates",
  page: "Pages",
};

function iconFor(kind: SearchItem["kind"]) {
  switch (kind) {
    case "lesson":
      return <BookOpen size={14} />;
    case "heading":
      return <Hash size={14} />;
    case "template":
      return <Terminal size={14} />;
    case "page":
      return <Home size={14} />;
  }
}

export default function SearchPalette({ open, onClose }: Props) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);

  const mini = useMemo(() => {
    const m = new MiniSearch<SearchItem>({
      fields: ["title", "description", "keywords", "chapter"],
      storeFields: [
        "id",
        "kind",
        "title",
        "description",
        "path",
        "chapter",
        "method",
      ],
      searchOptions: {
        prefix: true,
        fuzzy: 0.2,
        boost: { title: 3, keywords: 2, chapter: 1.2 },
      },
    });
    m.addAll(SEARCH_INDEX);
    return m;
  }, []);

  const results = useMemo(() => {
    const q = query.trim();
    const raw: (SearchResult & SearchItem)[] = q
      ? (mini.search(q) as (SearchResult & SearchItem)[])
      : SEARCH_INDEX.slice(0, 12).map(
          (x) => ({ ...x, id: x.id, score: 0, terms: [], queryTerms: [], match: {} }) as SearchResult & SearchItem,
        );
    // Group by kind preserving ranking within groups
    const groups: Record<SearchItem["kind"], (SearchResult & SearchItem)[]> = {
      lesson: [],
      heading: [],
      template: [],
      page: [],
    };
    for (const r of raw) groups[r.kind].push(r);
    // Flatten in KIND_ORDER
    return KIND_ORDER.flatMap((k) =>
      groups[k].map((r) => ({ ...r, _kind: k as SearchItem["kind"] })),
    );
  }, [mini, query]);

  const flatResults = results;

  useEffect(() => {
    if (!open) return;
    setTimeout(() => inputRef.current?.focus(), 10);
    setQuery("");
    setActiveIdx(0);
  }, [open]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  const jump = useCallback(
    (r: SearchItem) => {
      posthog.capture("search_result_opened", {
        result_id: r.id,
        result_kind: r.kind,
      });
      onClose();
      router.push(r.path);
    },
    [onClose, router],
  );

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIdx((i) => Math.min(i + 1, Math.max(flatResults.length - 1, 0)));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIdx((i) => Math.max(i - 1, 0));
      } else if (e.key === "Enter") {
        e.preventDefault();
        const r = flatResults[activeIdx];
        if (r) jump(r);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, flatResults, activeIdx, onClose, jump]);

  if (!open) return null;

  // Group results by kind for display with headers
  const grouped: Record<SearchItem["kind"], (SearchItem & { _globalIdx: number })[]> = {
    lesson: [],
    heading: [],
    template: [],
    page: [],
  };
  flatResults.forEach((r, i) => {
    grouped[r.kind].push({ ...r, _globalIdx: i });
  });

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-start justify-center p-4 pt-[12vh]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[640px] bg-[var(--card)] border border-[var(--border)] rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--border)]">
          <Search size={16} className="text-[var(--muted)] shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search lessons, sections, templates…"
            spellCheck={false}
            className="flex-1 bg-transparent outline-none text-[14px] placeholder:text-[var(--muted)]"
          />
          <kbd className="hidden sm:inline-flex font-mono text-[10px] text-[var(--muted)] border border-[var(--border)] rounded px-1.5 py-0.5 bg-[var(--muted-bg)]">
            esc
          </kbd>
          <button
            onClick={onClose}
            className="sm:hidden text-[var(--muted)] hover:text-[var(--foreground)] cursor-pointer"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto">
          {flatResults.length === 0 ? (
            <div className="px-6 py-12 text-center text-[13px] text-[var(--muted)]">
              No results. Try &ldquo;Patient&rdquo;, &ldquo;search&rdquo;,
              &ldquo;LOINC&rdquo;, or &ldquo;bundle&rdquo;.
            </div>
          ) : (
            KIND_ORDER.map((kind) => {
              const items = grouped[kind];
              if (items.length === 0) return null;
              return (
                <div key={kind}>
                  <div className="px-4 pt-3 pb-1 text-[10px] font-mono uppercase tracking-[0.15em] text-[var(--muted)] sticky top-0 bg-[var(--card)]">
                    {KIND_LABEL[kind]}
                  </div>
                  <ul>
                    {items.map((item) => {
                      const isActive = item._globalIdx === activeIdx;
                      return (
                        <li key={item.id}>
                          <button
                            onClick={() => jump(item)}
                            onMouseMove={() => setActiveIdx(item._globalIdx)}
                            className={`w-full text-left px-4 py-2.5 flex items-start gap-3 cursor-pointer transition ${
                              isActive
                                ? "bg-[var(--accent)]/10"
                                : "hover:bg-[var(--muted-bg)]"
                            }`}
                          >
                            <span
                              className={`mt-0.5 shrink-0 w-6 h-6 grid place-items-center rounded ${
                                isActive
                                  ? "text-[var(--accent)]"
                                  : "text-[var(--muted)]"
                              }`}
                            >
                              {iconFor(item.kind)}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex items-center gap-2 flex-wrap">
                                <span className="text-[13.5px] font-medium">
                                  {item.title}
                                </span>
                                {item.method && (
                                  <span
                                    className={`font-mono text-[9px] font-semibold px-1.5 py-0.5 rounded ${
                                      item.method === "GET"
                                        ? "bg-sky-500/15 text-sky-600 dark:text-sky-400"
                                        : item.method === "POST"
                                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                        : item.method === "DELETE"
                                        ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                                        : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                                    }`}
                                  >
                                    {item.method}
                                  </span>
                                )}
                                {item.chapter && (
                                  <span className="text-[10.5px] text-[var(--muted)] font-mono">
                                    · {item.chapter}
                                  </span>
                                )}
                              </span>
                              {item.description && (
                                <span className="block text-[12px] text-[var(--muted)] mt-0.5 line-clamp-1">
                                  {item.description}
                                </span>
                              )}
                            </span>
                            {isActive && (
                              <CornerDownLeft
                                size={13}
                                className="text-[var(--accent)] shrink-0 mt-0.5"
                              />
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t border-[var(--border)] bg-[var(--muted-bg)] flex items-center gap-3 text-[11px] font-mono text-[var(--muted)]">
          <span className="inline-flex items-center gap-1">
            <kbd className="border border-[var(--border)] rounded px-1 bg-[var(--card)]">↑</kbd>
            <kbd className="border border-[var(--border)] rounded px-1 bg-[var(--card)]">↓</kbd>
            navigate
          </span>
          <span className="inline-flex items-center gap-1">
            <kbd className="border border-[var(--border)] rounded px-1 bg-[var(--card)]">↵</kbd>
            open
          </span>
          <span className="ml-auto">
            {flatResults.length} {flatResults.length === 1 ? "result" : "results"}
          </span>
        </div>
      </div>
    </div>
  );
}
