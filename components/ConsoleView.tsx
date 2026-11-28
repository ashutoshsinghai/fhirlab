"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { json as cmJson } from "@codemirror/lang-json";
import { oneDark } from "@codemirror/theme-one-dark";
import { EditorView } from "@codemirror/view";
import {
  Play,
  Loader2,
  BookOpen,
  History as HistoryIcon,
  Bookmark,
  Copy,
  Check,
  Trash2,
  ExternalLink,
  Plus,
  X,
  Save,
} from "lucide-react";
import Link from "next/link";
import { ensureUserId } from "@/lib/identity";
import { stampUser, FHIR_BASE } from "@/lib/fhir";
import { useSessionResources } from "@/lib/sessionResources";
import { TEMPLATES, templatesByGroup, type Template } from "@/lib/consoleTemplates";
import {
  addEntry,
  listEntries,
  deleteEntry,
  trimHistory,
  newEntryId,
  type ConsoleEntry,
} from "@/lib/consoleStore";
import ResponsePanel, { type HttpResponse } from "./ResponsePanel";
import InfoHint from "./InfoHint";
import {
  useConsoleTabs,
  deriveTabTitle,
  type Method,
  type RequestTab,
} from "@/lib/consoleTabs";
import { fhirRequestLogger } from "@/lib/posthogLogs";
import posthog from "posthog-js";

function isAbsolute(p: string) {
  return /^https?:\/\//.test(p);
}

function resolveTokens(s: string, uid: string | null, lastId: string | undefined) {
  let out = s;
  if (uid) out = out.replaceAll("{UID}", uid);
  if (lastId) out = out.replaceAll("{ID}", lastId);
  return out;
}

const METHOD_COLORS: Record<Method, string> = {
  GET: "bg-sky-500/15 text-sky-600 dark:text-sky-400",
  POST: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  PUT: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  DELETE: "bg-rose-500/15 text-rose-600 dark:text-rose-400",
};

type PerTabRuntime = {
  response: HttpResponse | null;
  error: string | null;
  running: boolean;
};

export default function ConsoleView() {
  const [uid, setUid] = useState<string | null>(null);
  const lastIdByType = useSessionResources((s) => s.lastIdByType);
  const setLast = useSessionResources((s) => s.setLast);

  const tabs = useConsoleTabs((s) => s.tabs);
  const activeTabId = useConsoleTabs((s) => s.activeTabId);
  const addTab = useConsoleTabs((s) => s.addTab);
  const closeTab = useConsoleTabs((s) => s.closeTab);
  const updateTab = useConsoleTabs((s) => s.updateTab);
  const setActive = useConsoleTabs((s) => s.setActive);
  const renameTab = useConsoleTabs((s) => s.renameTab);

  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);

  // Ensure at least one tab after hydration
  useEffect(() => {
    if (hydrated && tabs.length === 0) addTab();
  }, [hydrated, tabs.length, addTab]);

  // Per-tab runtime response/error/running
  const [runtime, setRuntime] = useState<Record<string, PerTabRuntime>>({});
  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];
  const activeRuntime: PerTabRuntime = activeTab
    ? runtime[activeTab.id] ?? { response: null, error: null, running: false }
    : { response: null, error: null, running: false };

  const [leftTab, setLeftTab] = useState<"templates" | "history" | "saved">(
    "templates",
  );
  const [history, setHistory] = useState<ConsoleEntry[]>([]);
  const [saved, setSaved] = useState<ConsoleEntry[]>([]);

  useEffect(() => {
    ensureUserId().then(setUid);
  }, []);

  const refreshHistory = useCallback(async () => {
    if (!uid) return;
    const rows = await listEntries(uid, "history", 25);
    setHistory(rows);
  }, [uid]);

  const refreshSaved = useCallback(async () => {
    if (!uid) return;
    const rows = await listEntries(uid, "saved", 100);
    setSaved(rows);
  }, [uid]);

  useEffect(() => {
    refreshHistory();
    refreshSaved();
  }, [refreshHistory, refreshSaved]);

  function patchActive(patch: Partial<RequestTab>) {
    if (!activeTab) return;
    updateTab(activeTab.id, patch);
  }

  function loadIntoActive(src: {
    method: Method;
    path: string;
    body?: string;
    title?: string;
    activeTemplateId?: string | null;
  }) {
    if (!activeTab) {
      const id = addTab({
        method: src.method,
        path: src.path,
        body: src.body ?? "",
        title: src.title ?? deriveTabTitle(src.method, src.path),
        activeTemplateId: src.activeTemplateId ?? null,
      });
      setActive(id);
      return;
    }
    updateTab(activeTab.id, {
      method: src.method,
      path: src.path,
      body: src.body ?? "",
      title: src.title ?? deriveTabTitle(src.method, src.path),
      activeTemplateId: src.activeTemplateId ?? null,
    });
    setRuntime((r) => ({
      ...r,
      [activeTab.id]: { response: null, error: null, running: false },
    }));
  }

  function loadTemplate(t: Template) {
    loadIntoActive({
      method: t.method,
      path: t.path,
      body: t.body ? JSON.stringify(t.body, null, 2) : "",
      title: t.name,
      activeTemplateId: t.id,
    });
  }

  function loadEntry(e: ConsoleEntry) {
    loadIntoActive({
      method: e.method,
      path: e.path,
      body: e.body ?? "",
      title: e.name ?? deriveTabTitle(e.method, e.path),
      activeTemplateId: null,
    });
  }

  async function saveAs() {
    if (!activeTab || !uid) return;
    const defaultName =
      activeTab.title !== "Untitled" ? activeTab.title : deriveTabTitle(activeTab.method, activeTab.path);
    const name = window.prompt("Name this request", defaultName);
    if (!name) return;
    await addEntry({
      id: newEntryId(),
      uid,
      kind: "saved",
      name,
      method: activeTab.method,
      path: activeTab.path,
      body: activeTab.body || undefined,
      createdAt: Date.now(),
    });
    renameTab(activeTab.id, name);
    posthog.capture("console_request_saved", {
      method: activeTab.method,
    });
    setLeftTab("saved");
    refreshSaved();
  }

  if (!hydrated || !activeTab) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-[var(--muted)] text-sm">
        <Loader2 size={16} className="animate-spin mr-2" /> Loading console…
      </div>
    );
  }

  const resolvedPath = resolveTokens(activeTab.path, uid, lastIdByType["Patient"]);
  const hasUnresolvedTokens = /\{UID\}|\{ID\}/.test(resolvedPath);
  const fullUrl = isAbsolute(resolvedPath)
    ? resolvedPath
    : `${FHIR_BASE}${resolvedPath.startsWith("/") ? "" : "/"}${resolvedPath}`;
  const needsBody = activeTab.method === "POST" || activeTab.method === "PUT";

  async function run() {
    if (!uid || !activeTab) return;
    if (hasUnresolvedTokens) return;

    setRuntime((r) => ({
      ...r,
      [activeTab.id]: { response: null, error: null, running: true },
    }));

    let payload: string | undefined;
    try {
      if (needsBody && activeTab.body.trim()) {
        const substituted = resolveTokens(activeTab.body, uid, lastIdByType["Patient"]);
        const parsed = JSON.parse(substituted);
        const stamped = activeTab.autoTag && uid ? stampUser(parsed, uid) : parsed;
        payload = JSON.stringify(stamped);
      }
    } catch (e) {
      setRuntime((r) => ({
        ...r,
        [activeTab.id]: {
          response: null,
          error: "Request body is not valid JSON: " + (e as Error).message,
          running: false,
        },
      }));
      return;
    }

    const start = performance.now();
    try {
      const res = await fetch(fullUrl, {
        method: activeTab.method,
        headers: {
          Accept: "application/fhir+json",
          ...(payload ? { "Content-Type": "application/fhir+json" } : {}),
        },
        body: payload,
      });
      const text = await res.text();
      let data: unknown = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        data = text;
      }
      const headers: Record<string, string> = {};
      res.headers.forEach((v, k) => (headers[k] = v));
      const r: HttpResponse = {
        status: res.status,
        ok: res.ok,
        durationMs: Math.round(performance.now() - start),
        headers,
        data,
        url: fullUrl,
        method: activeTab.method,
      };
      setRuntime((prev) => ({
        ...prev,
        [activeTab.id]: { response: r, error: null, running: false },
      }));
      posthog.capture("fhir_request_completed", {
        request_surface: "freeform_console",
        method: activeTab.method,
        outcome: res.ok ? "success" : "http_error",
        status_code: res.status,
        duration_ms: r.durationMs,
      });
      fhirRequestLogger.completed({
        request_surface: "freeform_console",
        method: activeTab.method,
        outcome: res.ok ? "success" : "http_error",
        status_code: res.status,
        duration_ms: r.durationMs,
      });
      if (res.ok && activeTab.method === "POST" && data && typeof data === "object") {
        const d = data as { resourceType?: string; id?: string };
        if (d.resourceType && d.id) setLast(d.resourceType, d.id);
      }
      await addEntry({
        id: newEntryId(),
        uid,
        kind: "history",
        method: activeTab.method,
        path: activeTab.path,
        body: needsBody ? activeTab.body : undefined,
        createdAt: Date.now(),
        status: r.status,
        durationMs: r.durationMs,
      });
      await trimHistory(uid, 25);
      refreshHistory();
    } catch (e) {
      fhirRequestLogger.failed({
        request_surface: "freeform_console",
        method: activeTab.method,
        error_type: e instanceof Error ? e.name : "unknown_error",
      });
      setRuntime((prev) => ({
        ...prev,
        [activeTab.id]: { response: null, error: (e as Error).message, running: false },
      }));
    }
  }

  async function removeSaved(id: string) {
    await deleteEntry(id);
    refreshSaved();
  }

  async function removeHistoryEntry(id: string) {
    await deleteEntry(id);
    refreshHistory();
  }

  return (
    <div className="w-full grid grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)]">
      {/* Left rail */}
      <aside className="border-r border-[var(--border)] bg-[var(--muted-bg)]/30">
        <div className="sticky top-14 max-h-[calc(100vh-3.5rem)] overflow-y-auto">
          <div className="flex border-b border-[var(--border)]">
            {([
              { id: "templates", icon: <BookOpen size={13} />, label: "Templates" },
              { id: "saved", icon: <Bookmark size={13} />, label: `Saved (${saved.length})` },
              { id: "history", icon: <HistoryIcon size={13} />, label: `History (${history.length})` },
            ] as const).map((t) => (
              <button
                key={t.id}
                onClick={() => setLeftTab(t.id)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-3 text-[12px] font-medium cursor-pointer transition ${
                  leftTab === t.id
                    ? "text-[var(--foreground)] bg-[var(--card)] border-b-2 border-[var(--accent)]"
                    : "text-[var(--muted)] hover:text-[var(--foreground)]"
                }`}
              >
                {t.icon} {t.label}
              </button>
            ))}
          </div>

          {leftTab === "templates" && (
            <div className="p-3 space-y-5">
              {templatesByGroup().map(([group, items]) => (
                <div key={group}>
                  <div className="text-[10px] font-mono uppercase tracking-[0.15em] text-[var(--muted)] mb-2 px-1">
                    {group}
                  </div>
                  <ul className="space-y-0.5">
                    {items.map((t) => {
                      const isActive = activeTab.activeTemplateId === t.id;
                      return (
                        <li key={t.id}>
                          <button
                            onClick={() => loadTemplate(t)}
                            className={`w-full text-left px-2 py-2 rounded-md transition cursor-pointer flex items-start gap-2 ${
                              isActive
                                ? "bg-[var(--card)] border border-[var(--border)] shadow-sm"
                                : "hover:bg-[var(--card)]"
                            }`}
                          >
                            <span
                              className={`font-mono text-[9px] font-semibold px-1.5 py-0.5 rounded shrink-0 mt-0.5 ${METHOD_COLORS[t.method]}`}
                            >
                              {t.method}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-[13px] font-medium leading-snug">
                                {t.name}
                              </span>
                              <span className="block text-[11px] text-[var(--muted)] leading-snug mt-0.5 line-clamp-2">
                                {t.description}
                              </span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {leftTab === "saved" && (
            <div className="p-3">
              {saved.length === 0 ? (
                <div className="text-[13px] text-[var(--muted)] text-center py-10 px-3 leading-relaxed">
                  Nothing saved yet.
                  <br />
                  Click <Save size={12} className="inline mb-0.5" /> Save on a
                  request to pin it here.
                </div>
              ) : (
                <ul className="space-y-0.5">
                  {saved.map((s) => (
                    <SideRow
                      key={s.id}
                      entry={s}
                      onLoad={() => loadEntry(s)}
                      onDelete={() => removeSaved(s.id)}
                    />
                  ))}
                </ul>
              )}
            </div>
          )}

          {leftTab === "history" && (
            <div className="p-3">
              {history.length === 0 ? (
                <div className="text-[13px] text-[var(--muted)] text-center py-10 px-3">
                  No requests yet. Run something — it&apos;ll show up here.
                </div>
              ) : (
                <ul className="space-y-0.5">
                  {history.map((h) => (
                    <SideRow
                      key={h.id}
                      entry={h}
                      onLoad={() => loadEntry(h)}
                      onDelete={() => removeHistoryEntry(h.id)}
                    />
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* Main */}
      <section className="min-w-0 px-4 lg:px-6 pt-3 pb-6">
        <div className="w-full">
          {/* Tab bar */}
          <div className="flex items-stretch border-b border-[var(--border)] -mb-px overflow-x-auto no-scrollbar">
            {tabs.map((t) => (
              <TabPill
                key={t.id}
                tab={t}
                active={t.id === activeTab.id}
                onActivate={() => setActive(t.id)}
                onClose={() => closeTab(t.id)}
                onRename={(title) => renameTab(t.id, title)}
                closable={tabs.length > 1}
              />
            ))}
            <button
              onClick={() => addTab()}
              aria-label="New tab"
              className="shrink-0 px-3 flex items-center justify-center text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--muted-bg)] cursor-pointer transition border-x border-[var(--border)] border-b"
            >
              <Plus size={14} />
            </button>
            {activeTab.activeTemplateId &&
              (() => {
                const t = TEMPLATES.find((x) => x.id === activeTab.activeTemplateId);
                if (!t?.lessonSlug) return null;
                return (
                  <Link
                    href={`/learn/${t.lessonSlug}/`}
                    className="ml-auto self-center mb-2 inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--accent)] border border-[var(--accent)]/40 bg-[var(--accent)]/[0.06] rounded-md px-2 py-1 whitespace-nowrap"
                  >
                    <BookOpen size={11} /> Related lesson
                    <ExternalLink size={10} />
                  </Link>
                );
              })()}
          </div>

          {/* Request panel */}
          <div className="border border-[var(--border)] rounded-b-xl rounded-tr-xl overflow-hidden bg-[var(--card)]">
            <div className="px-3 py-3 flex items-center gap-2 bg-[var(--muted-bg)] border-b border-[var(--border)]">
              <select
                value={activeTab.method}
                onChange={(e) => patchActive({ method: e.target.value as Method })}
                className={`font-mono text-[11px] font-semibold px-2 py-1 rounded shrink-0 outline-none cursor-pointer border-0 ${METHOD_COLORS[activeTab.method]}`}
              >
                {(["GET", "POST", "PUT", "DELETE"] as Method[]).map((m) => (
                  <option key={m} value={m} className="bg-[var(--card)] text-[var(--foreground)]">
                    {m}
                  </option>
                ))}
              </select>
              <div className="flex-1 min-w-0 flex items-center gap-0 font-mono text-[12.5px] bg-[var(--card)] border border-[var(--border)] rounded px-2 py-1 focus-within:border-[var(--accent)]/60 transition">
                {!isAbsolute(activeTab.path) && (
                  <span className="text-[var(--muted)] whitespace-nowrap">
                    {FHIR_BASE}
                    {activeTab.path.startsWith("/") ? "" : "/"}
                  </span>
                )}
                <input
                  value={activeTab.path}
                  onChange={(e) => patchActive({ path: e.target.value })}
                  spellCheck={false}
                  autoCapitalize="off"
                  autoCorrect="off"
                  placeholder="/Patient/{ID}"
                  className="flex-1 min-w-0 bg-transparent outline-none text-[var(--foreground)]"
                />
              </div>
              <CopyBtn text={fullUrl} />
              <button
                onClick={saveAs}
                title="Save this request"
                className="shrink-0 inline-flex items-center gap-1 text-[11px] font-mono text-[var(--muted)] hover:text-[var(--foreground)] px-2 py-1 rounded border border-[var(--border)] bg-[var(--card)] cursor-pointer transition"
              >
                <Save size={11} /> Save
              </button>
              <button
                onClick={run}
                disabled={activeRuntime.running || hasUnresolvedTokens || !uid}
                className="shrink-0 inline-flex items-center gap-1.5 bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-medium px-3 py-1.5 rounded-md hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition"
              >
                {activeRuntime.running ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />}
                Run
              </button>
            </div>

            {hasUnresolvedTokens && (
              <div className="px-3 py-2 text-[12px] text-amber-600 dark:text-amber-400 border-b border-[var(--border)] bg-amber-500/[0.06] flex items-start gap-2">
                <Loader2 size={13} className="mt-0.5 shrink-0 animate-spin" />
                <span>
                  URL still contains{" "}
                  <code className="font-mono bg-[var(--card)] px-1 py-0.5 rounded border border-[var(--border)]">
                    {resolvedPath.match(/\{UID\}|\{ID\}/)?.[0]}
                  </code>
                  . {resolvedPath.includes("{ID}")
                    ? "Create a Patient first (POST /Patient template), or replace {ID} manually."
                    : "Waiting for your anonymous ID…"}
                </span>
              </div>
            )}

            {needsBody && (
              <div>
                <div className="px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider text-[var(--muted)] border-b border-[var(--border)] bg-[var(--card)] flex items-center justify-between">
                  <span>Request body</span>
                  <div className="flex items-center gap-1.5">
                    <label className="flex items-center gap-1.5 normal-case tracking-normal text-[11px] text-[var(--muted)] cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={activeTab.autoTag}
                        onChange={(e) => patchActive({ autoTag: e.target.checked })}
                        className="accent-[var(--accent)] cursor-pointer"
                      />
                      tag with my learner id
                    </label>
                    <InfoHint title="Why this matters">
                      The HAPI sandbox is{" "}
                      <strong>shared with everyone on the internet</strong>.
                      With this on, every resource you create gets a{" "}
                      <code>meta.tag</code> containing your anonymous learner
                      id. You can then find <em>your</em> resources later via{" "}
                      <code>?_tag=…|YOUR_UID</code> — no one else&apos;s
                      Patients mixed in.
                    </InfoHint>
                  </div>
                </div>
                <CodeMirror
                  value={activeTab.body}
                  theme={oneDark}
                  extensions={[cmJson(), EditorView.lineWrapping]}
                  onChange={(v) => patchActive({ body: v })}
                  basicSetup={{ lineNumbers: true, foldGutter: true, highlightActiveLine: false }}
                  minHeight="140px"
                  maxHeight="380px"
                />
              </div>
            )}

            <ResponsePanel
              response={activeRuntime.response}
              error={activeRuntime.error}
              running={activeRuntime.running}
            />
          </div>
        </div>
      </section>
    </div>
  );
}

function TabPill({
  tab,
  active,
  onActivate,
  onClose,
  onRename,
  closable,
}: {
  tab: RequestTab;
  active: boolean;
  onActivate: () => void;
  onClose: () => void;
  onRename: (title: string) => void;
  closable: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(tab.title);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  const title =
    tab.title && tab.title !== "Untitled" ? tab.title : deriveTabTitle(tab.method, tab.path);

  return (
    <div
      className={`shrink-0 group flex items-center gap-1.5 px-3 py-2 border-x border-t border-[var(--border)] cursor-pointer transition text-[12.5px] ${
        active
          ? "bg-[var(--card)] -mb-px border-b-[var(--card)] text-[var(--foreground)]"
          : "bg-[var(--muted-bg)] text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--card)] border-b border-b-[var(--border)]"
      }`}
      onClick={() => !editing && onActivate()}
      onDoubleClick={() => {
        setDraft(title);
        setEditing(true);
      }}
    >
      <span
        className={`font-mono text-[9px] font-semibold px-1 py-0.5 rounded shrink-0 ${METHOD_COLORS[tab.method]}`}
      >
        {tab.method}
      </span>
      {editing ? (
        <input
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => {
            setEditing(false);
            if (draft.trim()) onRename(draft.trim());
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              setEditing(false);
              if (draft.trim()) onRename(draft.trim());
            } else if (e.key === "Escape") {
              setEditing(false);
              setDraft(title);
            }
          }}
          onClick={(e) => e.stopPropagation()}
          className="bg-transparent outline-none text-[12.5px] w-32"
        />
      ) : (
        <span className="max-w-[180px] truncate">{title}</span>
      )}
      {closable && (
        <span
          role="button"
          tabIndex={0}
          aria-label="Close tab"
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              e.stopPropagation();
              onClose();
            }
          }}
          className="shrink-0 opacity-50 hover:opacity-100 hover:text-rose-500 cursor-pointer p-0.5 rounded transition"
        >
          <X size={11} />
        </span>
      )}
    </div>
  );
}

function SideRow({
  entry,
  onLoad,
  onDelete,
}: {
  entry: ConsoleEntry;
  onLoad: () => void;
  onDelete: () => void;
}) {
  return (
    <li className="group">
      <div
        role="button"
        tabIndex={0}
        onClick={onLoad}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onLoad();
          }
        }}
        className="w-full text-left px-2 py-2 rounded-md hover:bg-[var(--card)] cursor-pointer transition flex items-center gap-2"
      >
        <span
          className={`font-mono text-[9px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${METHOD_COLORS[entry.method]}`}
        >
          {entry.method}
        </span>
        <span className="min-w-0 flex-1">
          {entry.name && (
            <span className="block text-[13px] font-medium leading-snug truncate">
              {entry.name}
            </span>
          )}
          <span className="block font-mono text-[11px] text-[var(--muted)] truncate">
            {entry.path}
          </span>
          {entry.kind === "history" && (
            <span className="block text-[10.5px] text-[var(--muted)] mt-0.5 flex items-center gap-2">
              <span>{entry.status ?? "—"}</span>
              <span>·</span>
              <span>{entry.durationMs ?? "—"} ms</span>
              <span>·</span>
              <span>{relativeTime(entry.createdAt)}</span>
            </span>
          )}
        </span>
        <span
          role="button"
          tabIndex={0}
          aria-label="Delete"
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              e.stopPropagation();
              onDelete();
            }
          }}
          className="opacity-0 group-hover:opacity-100 text-[var(--muted)] hover:text-rose-500 cursor-pointer transition p-1 rounded"
        >
          <Trash2 size={11} />
        </span>
      </div>
    </li>
  );
}

function CopyBtn({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="inline-flex items-center gap-1 text-[11px] font-mono text-[var(--muted)] hover:text-[var(--foreground)] px-2 py-1 rounded border border-[var(--border)] bg-[var(--card)] cursor-pointer transition"
    >
      {copied ? <Check size={11} /> : <Copy size={11} />} {copied ? "Copied" : "URL"}
    </button>
  );
}

function relativeTime(ts: number) {
  const diff = Math.round((Date.now() - ts) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}
