"use client";

import { useEffect, useState } from "react";
import {
  Loader2,
  AlertCircle,
  CheckCircle2,
  Stethoscope,
  ExternalLink,
  X,
} from "lucide-react";
import JsonTree from "./JsonTree";
import JsonPathBar from "./JsonPathBar";
import { diagnose, type Diagnosis } from "@/lib/diagnose";

export type HttpResponse = {
  status: number;
  ok: boolean;
  durationMs: number;
  headers: Record<string, string>;
  data: unknown;
  url: string;
  method?: string;
};

type Tab = "tree" | "pretty" | "jsonpath" | "headers";

type Props = {
  response: HttpResponse | null;
  error: string | null;
  running: boolean;
  defaultTab?: Tab;
};

export default function ResponsePanel({
  response,
  error,
  running,
  defaultTab = "tree",
}: Props) {
  const [tab, setTab] = useState<Tab>(defaultTab);

  // Diagnose button pulses until the learner clicks it. Rearms on every new error.
  const [errorSeen, setErrorSeen] = useState(false);
  const [lastErrorKey, setLastErrorKey] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const dx: Diagnosis | null = response
    ? diagnose({
        status: response.status,
        ok: response.ok,
        data: response.data,
        method: response.method ?? "GET",
        url: response.url,
      })
    : null;

  useEffect(() => {
    if (!response) return;
    const key = `${response.status}:${response.url}:${response.durationMs}`;
    if (response.ok) {
      setErrorSeen(false);
      setLastErrorKey(null);
      setModalOpen(false);
    } else if (key !== lastErrorKey) {
      setErrorSeen(false);
      setLastErrorKey(key);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [response]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setModalOpen(false);
    }
    if (modalOpen) {
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }
  }, [modalOpen]);

  function openDiagnose() {
    setModalOpen(true);
    setErrorSeen(true);
  }

  const errorUnseen = !!response && !response.ok && !errorSeen;

  if (!response && !error && !running) return null;

  const tabs: Tab[] = ["tree", "jsonpath", "pretty", "headers"];

  return (
    <div className="border-t border-[var(--border)]">
      <div className="px-3 py-2 flex items-center gap-3 bg-[var(--card)] border-b border-[var(--border)] flex-wrap">
        <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--muted)]">
          Response
        </span>
        {response && (
          <>
            <StatusChip ok={response.ok} status={response.status} />
            <span className="font-mono text-[11px] text-[var(--muted)]">
              {response.durationMs} ms
            </span>
          </>
        )}
        {running && (
          <span className="font-mono text-[11px] text-[var(--muted)] inline-flex items-center gap-1">
            <Loader2 size={11} className="animate-spin" /> sending…
          </span>
        )}

        {response && !response.ok && dx && (
          <button
            onClick={openDiagnose}
            className={`relative inline-flex items-center gap-1 text-[11px] font-mono uppercase px-2.5 py-1 rounded cursor-pointer transition ${
              errorUnseen
                ? "bg-rose-500/20 text-rose-600 dark:text-rose-400 ring-2 ring-rose-500/70 shadow-[0_0_14px_rgba(244,63,94,0.5)] animate-pulse"
                : "bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20"
            }`}
          >
            <Stethoscope size={11} /> Diagnose
            {errorUnseen && (
              <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500" />
              </span>
            )}
          </button>
        )}

        {response && (
          <div className="ml-auto flex items-center gap-1">
            {tabs.map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`text-[11px] font-mono uppercase px-2 py-1 rounded transition cursor-pointer ${
                  tab === t
                    ? "bg-[var(--muted-bg)] text-[var(--foreground)]"
                    : "text-[var(--muted)] hover:text-[var(--foreground)]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 text-sm text-rose-500 flex items-start gap-2">
          <AlertCircle size={14} className="mt-0.5" /> {error}
        </div>
      )}

      {response && tab === "tree" && (
        <div className="bg-[var(--code-bg)] text-[var(--code-fg)]">
          <JsonTree data={response.data} initialDepth={3} />
        </div>
      )}
      {response && tab === "pretty" && (
        <pre className="bg-[var(--code-bg)] text-[var(--code-fg)] text-[12.5px] p-4 overflow-auto max-h-[460px] font-mono leading-6">
          {JSON.stringify(response.data, null, 2)}
        </pre>
      )}
      {response && tab === "jsonpath" && (
        <div className="p-3">
          <JsonPathBar data={response.data} />
        </div>
      )}
      {response && tab === "headers" && (
        <div className="p-4 font-mono text-[12.5px] space-y-1 max-h-[300px] overflow-auto">
          {Object.entries(response.headers).map(([k, v]) => (
            <div key={k} className="flex gap-2">
              <span className="text-[var(--muted)]">{k}:</span>
              <span>{v}</span>
            </div>
          ))}
        </div>
      )}

      {modalOpen && dx && response && (
        <DiagnoseModal
          dx={dx}
          status={response.status}
          onClose={() => setModalOpen(false)}
        />
      )}
    </div>
  );
}

function DiagnoseModal({
  dx,
  status,
  onClose,
}: {
  dx: Diagnosis;
  status: number;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start justify-center p-4 sm:p-8 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[640px] bg-[var(--card)] border border-[var(--border)] rounded-2xl shadow-2xl my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3 p-5 border-b border-[var(--border)]">
          <div className="w-10 h-10 rounded-lg bg-rose-500/15 text-rose-600 dark:text-rose-400 grid place-items-center shrink-0">
            <Stethoscope size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className="font-mono text-[11px] bg-rose-500/15 text-rose-600 dark:text-rose-400 px-2 py-0.5 rounded">
                {status}
              </span>
              <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--muted)]">
                Diagnose
              </span>
            </div>
            <h3 className="text-[17px] font-semibold tracking-tight leading-tight">
              {dx.headline}
            </h3>
            <p className="text-[13.5px] text-[var(--muted)] mt-2 leading-relaxed">
              {dx.explain}
            </p>
          </div>
          <button
            onClick={onClose}
            className="shrink-0 w-8 h-8 grid place-items-center rounded-md text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--muted-bg)] cursor-pointer transition"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[calc(100vh-240px)] overflow-y-auto">
          {dx.serverSaid && (
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[0.15em] text-[var(--muted)] mb-2">
                What the server said
              </div>
              <blockquote className="border-l-2 border-rose-500/60 pl-3 py-1 text-[13px] font-mono text-[var(--foreground)] bg-rose-500/[0.04] rounded-r">
                {dx.serverSaid}
              </blockquote>
            </div>
          )}

          {dx.suggestions.length > 0 && (
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[0.15em] text-[var(--muted)] mb-2">
                Try this
              </div>
              <ul className="space-y-2">
                {dx.suggestions.map((s, i) => (
                  <li
                    key={i}
                    className="flex gap-2.5 text-[13px] leading-relaxed bg-[var(--muted-bg)] border border-[var(--border)] rounded-md px-3 py-2"
                  >
                    <span className="text-[var(--accent)] font-mono text-[11px] mt-0.5 shrink-0">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span dangerouslySetInnerHTML={{ __html: formatInline(s) }} />
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(() => {
            const locs = dx.issues
              .flatMap((i) => i.location ?? i.expression ?? [])
              .filter(Boolean);
            if (locs.length === 0) return null;
            return (
              <div className="flex items-center gap-2 text-[11.5px]">
                <span className="text-[var(--muted)] font-mono">at</span>
                {locs.map((loc, li) => (
                  <code
                    key={li}
                    className="font-mono text-[11px] bg-[var(--muted-bg)] rounded px-1.5 py-0.5 border border-[var(--border)]"
                  >
                    {loc}
                  </code>
                ))}
              </div>
            );
          })()}

          {dx.docLinks && dx.docLinks.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {dx.docLinks.map((d) => (
                <a
                  key={d.url}
                  href={d.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-[12px] text-[var(--accent)] border border-[var(--accent)]/40 bg-[var(--accent)]/[0.06] rounded-md px-2.5 py-1.5 hover:bg-[var(--accent)]/10 transition"
                >
                  {d.label}
                  <ExternalLink size={11} />
                </a>
              ))}
            </div>
          )}

          <div className="pt-3 border-t border-[var(--border)] space-y-1.5">
            {dx.httpHint && (
              <p className="text-[11px] text-[var(--muted)]">{dx.httpHint}</p>
            )}
            <p className="text-[11px] text-[var(--muted)]">
              Raw JSON is in the <span className="font-mono">TREE</span> /{" "}
              <span className="font-mono">PRETTY</span> tabs behind this dialog.
              Press <span className="font-mono">Esc</span> to close.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function formatInline(s: string): string {
  const escaped = s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return escaped.replace(
    /`([^`]+)`/g,
    '<code class="font-mono bg-[var(--card)] rounded px-1 py-0.5 border border-[var(--border)]">$1</code>',
  );
}

function StatusChip({ ok, status }: { ok: boolean; status: number }) {
  return (
    <span
      className={`inline-flex items-center gap-1 font-mono text-[11px] px-2 py-0.5 rounded ${
        ok
          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
          : "bg-rose-500/15 text-rose-600 dark:text-rose-400"
      }`}
    >
      {ok ? <CheckCircle2 size={11} /> : <AlertCircle size={11} />} {status}
    </span>
  );
}
