"use client";

import { useEffect, useRef, useState } from "react";
import { Info } from "lucide-react";

type Props = {
  title?: string;
  children: React.ReactNode;
};

export default function InfoHint({ title, children }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <span ref={ref} className="relative inline-flex">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          setOpen((o) => !o);
        }}
        className="inline-flex items-center justify-center w-4 h-4 rounded-full text-[var(--muted)] hover:text-[var(--foreground)] cursor-pointer transition"
        aria-label="More info"
      >
        <Info size={13} />
      </button>
      {open && (
        <span
          role="tooltip"
          className="absolute top-full right-0 mt-1.5 z-50 w-[280px] rounded-lg border border-[var(--border)] bg-[var(--card)] shadow-xl p-3 text-[12px] leading-relaxed text-[var(--foreground)] normal-case tracking-normal font-sans"
          onClick={(e) => e.stopPropagation()}
        >
          {title && (
            <div className="text-[10px] font-mono uppercase tracking-[0.15em] text-[var(--muted)] mb-1">
              {title}
            </div>
          )}
          <div className="[&_code]:font-mono [&_code]:bg-[var(--muted-bg)] [&_code]:rounded [&_code]:px-1 [&_code]:py-0.5 [&_code]:border [&_code]:border-[var(--border)] [&_code]:text-[11px]">
            {children}
          </div>
        </span>
      )}
    </span>
  );
}
