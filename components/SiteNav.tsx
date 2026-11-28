"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ensureUserId } from "@/lib/identity";
import { Activity, Search } from "lucide-react";
import ProgressChip from "./ProgressChip";
import SearchPalette from "./SearchPalette";

export default function SiteNav() {
  const [uid, setUid] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [isMac, setIsMac] = useState(false);

  useEffect(() => {
    ensureUserId().then(setUid);
    setIsMac(/Mac|iPhone|iPad|iPod/.test(navigator.platform));
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setSearchOpen((o) => !o);
      } else if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        // Avoid intercepting typing inside inputs
        const tgt = e.target as HTMLElement | null;
        const tag = tgt?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tgt?.isContentEditable) return;
        e.preventDefault();
        setSearchOpen(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <header className="border-b border-[var(--border)] bg-[var(--background)]/80 backdrop-blur sticky top-0 z-40">
        <div className="w-full px-6 h-14 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight shrink-0">
            <span className="w-7 h-7 rounded-md bg-[var(--accent)] text-[var(--accent-fg)] grid place-items-center">
              <Activity size={16} strokeWidth={2.5} />
            </span>
            <span>fhirlab</span>
          </Link>

          <button
            onClick={() => setSearchOpen(true)}
            className="hidden sm:flex items-center gap-2 text-[13px] text-[var(--muted)] bg-[var(--muted-bg)] border border-[var(--border)] rounded-lg px-3 py-1.5 hover:text-[var(--foreground)] hover:border-[var(--muted)]/40 cursor-pointer transition flex-1 max-w-[320px]"
            aria-label="Search"
          >
            <Search size={13} />
            <span className="flex-1 text-left">Search lessons, templates…</span>
            <kbd className="font-mono text-[10px] border border-[var(--border)] rounded px-1 bg-[var(--card)] text-[var(--muted)]">
              {isMac ? "⌘K" : "Ctrl K"}
            </kbd>
          </button>

          <nav className="flex items-center gap-5 text-sm shrink-0">
            <button
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className="sm:hidden text-[var(--muted)] hover:text-[var(--foreground)] cursor-pointer"
            >
              <Search size={16} />
            </button>
            <Link href="/#curriculum" className="hidden md:inline text-[var(--muted)] hover:text-[var(--foreground)]">
              Curriculum
            </Link>
            <Link href="/learn/why-fhir/" className="hidden md:inline text-[var(--muted)] hover:text-[var(--foreground)]">
              Start
            </Link>
            <Link href="/console/" className="text-[var(--muted)] hover:text-[var(--foreground)]">
              Console
            </Link>
            <a
              href="https://github.com/ashutoshsinghai/fhirlab"
              target="_blank"
              rel="noreferrer"
              className="hidden md:inline text-[var(--muted)] hover:text-[var(--foreground)] text-xs font-mono"
            >
              GitHub
            </a>
            <ProgressChip />
            {uid && (
              <span
                title={`Your anonymous ID: ${uid}\nStored in localStorage, IndexedDB, and cookie.\nEvery resource you create is tagged with this ID so you can find them again.`}
                className="hidden lg:inline font-mono text-[10px] text-[var(--muted)] border border-[var(--border)] rounded px-2 py-1"
              >
                {uid.slice(0, 8)}
              </span>
            )}
          </nav>
        </div>
      </header>
      <SearchPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
