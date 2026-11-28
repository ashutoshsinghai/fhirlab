"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ensureUserId } from "@/lib/identity";
import { Activity } from "lucide-react";
import ProgressChip from "./ProgressChip";

export default function SiteNav() {
  const [uid, setUid] = useState<string | null>(null);
  useEffect(() => {
    ensureUserId().then(setUid);
  }, []);

  return (
    <header className="border-b border-[var(--border)] bg-[var(--background)]/80 backdrop-blur sticky top-0 z-40">
      <div className="w-full px-6 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="w-7 h-7 rounded-md bg-[var(--accent)] text-[var(--accent-fg)] grid place-items-center">
            <Activity size={16} strokeWidth={2.5} />
          </span>
          <span>fhirlab</span>
        </Link>
        <nav className="flex items-center gap-5 text-sm">
          <Link href="/#curriculum" className="text-[var(--muted)] hover:text-[var(--foreground)]">
            Curriculum
          </Link>
          <Link href="/learn/why-fhir/" className="text-[var(--muted)] hover:text-[var(--foreground)]">
            Start
          </Link>
          <Link href="/console/" className="text-[var(--muted)] hover:text-[var(--foreground)]">
            Console
          </Link>
          <a
            href="https://github.com/ashutoshsinghai/fhirlab"
            target="_blank"
            rel="noreferrer"
            className="text-[var(--muted)] hover:text-[var(--foreground)] text-xs font-mono"
          >
            GitHub
          </a>
          <ProgressChip />
          {uid && (
            <span
              title={`Your anonymous ID: ${uid}\nStored in localStorage, IndexedDB, and cookie.\nEvery resource you create is tagged with this ID so you can find them again.`}
              className="hidden sm:inline font-mono text-[10px] text-[var(--muted)] border border-[var(--border)] rounded px-2 py-1"
            >
              {uid.slice(0, 8)}
            </span>
          )}
        </nav>
      </div>
    </header>
  );
}
