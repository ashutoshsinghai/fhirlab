"use client";

import { useEffect, useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { json as cmJson } from "@codemirror/lang-json";
import { oneDark } from "@codemirror/theme-one-dark";
import { EditorView } from "@codemirror/view";
import { Play, Copy, Check, Loader2, AlertCircle } from "lucide-react";
import ResponsePanel, { type HttpResponse } from "./ResponsePanel";
import InfoHint from "./InfoHint";
import { ensureUserId } from "@/lib/identity";
import { stampUser, FHIR_BASE } from "@/lib/fhir";
import { useSessionResources } from "@/lib/sessionResources";
import { fhirRequestLogger } from "@/lib/posthogLogs";
import posthog from "posthog-js";

export type HttpRunnerProps = {
  title?: string;
  description?: string;
  method: "GET" | "POST" | "PUT" | "DELETE";
  path: string; // appended to FHIR_BASE, or absolute URL. May contain {UID} and {ID}.
  initialBody?: unknown;
  autoStampUser?: boolean;
  pathUsesUid?: boolean;
  // If set, this runner will:
  //   - on successful POST, store response.id under this resourceType in the session
  //   - on mount, prefill {ID} in path from session's last id of this type (if any)
  linkedType?: string;
};

function isAbsolute(p: string) {
  return /^https?:\/\//.test(p);
}

export default function HttpRunner({
  title,
  description,
  method,
  path,
  initialBody,
  autoStampUser = true,
  pathUsesUid = false,
  linkedType,
}: HttpRunnerProps) {
  const [uid, setUid] = useState<string | null>(null);
  const sessionId = useSessionResources((s) =>
    linkedType ? s.lastIdByType[linkedType] : undefined,
  );
  const setLast = useSessionResources((s) => s.setLast);

  const buildPath = (rawPath: string, uidValue: string | null, idValue?: string) => {
    let p = rawPath;
    if (pathUsesUid && uidValue) p = p.replaceAll("{UID}", uidValue);
    if (linkedType && idValue) p = p.replaceAll("{ID}", idValue);
    return p;
  };

  const [editablePath, setEditablePath] = useState<string>(() =>
    buildPath(path, null, sessionId),
  );
  const [touched, setTouched] = useState(false);

  // Re-sync editablePath when uid or sessionId resolves, unless the user has edited.
  useEffect(() => {
    if (touched) return;
    setEditablePath(buildPath(path, uid, sessionId));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, sessionId, path]);

  const [body, setBody] = useState<string>(
    initialBody ? JSON.stringify(initialBody, null, 2) : "",
  );
  const [running, setRunning] = useState(false);
  const [response, setResponse] = useState<HttpResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    ensureUserId().then(setUid);
  }, []);

  const hasUnresolvedTokens = /\{UID\}|\{ID\}/.test(editablePath);
  const fullUrl = isAbsolute(editablePath)
    ? editablePath
    : `${FHIR_BASE}${editablePath.startsWith("/") ? "" : "/"}${editablePath}`;

  async function run() {
    if (!uid && autoStampUser) return;
    setRunning(true);
    setError(null);
    setResponse(null);
    try {
      let payload: string | undefined;
      if (method === "POST" || method === "PUT") {
        try {
          // Substitute {UID} tokens inside the body before parsing so templates
          // can inject per-learner uniqueness into business fields (name,
          // email, identifier) and avoid HAPI dedup collisions.
          const bodyText = uid ? body.replaceAll("{UID}", uid) : body;
          const parsed = bodyText.trim() ? JSON.parse(bodyText) : {};
          const stamped =
            autoStampUser && uid ? stampUser(parsed, uid) : parsed;
          payload = JSON.stringify(stamped);
        } catch (e) {
          setError("Request body is not valid JSON: " + (e as Error).message);
          setRunning(false);
          return;
        }
      }
      const start = performance.now();
      const res = await fetch(fullUrl, {
        method,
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
      const durationMs = Math.round(performance.now() - start);
      setResponse({
        status: res.status,
        ok: res.ok,
        durationMs,
        headers,
        data,
        url: fullUrl,
        method,
      });
      posthog.capture("fhir_request_completed", {
        request_surface: "guided_lesson",
        method,
        outcome: res.ok ? "success" : "http_error",
        status_code: res.status,
        duration_ms: durationMs,
      });
      fhirRequestLogger.completed({
        request_surface: "guided_lesson",
        method,
        outcome: res.ok ? "success" : "http_error",
        status_code: res.status,
        duration_ms: durationMs,
      });
      // After a successful POST, remember the created resource id so a later
      // GET runner in the same session can auto-fill it.
      if (res.ok && method === "POST" && data && typeof data === "object") {
        const d = data as { resourceType?: string; id?: string };
        if (d.resourceType && d.id) setLast(d.resourceType, d.id);
      }
    } catch (e) {
      fhirRequestLogger.failed({
        request_surface: "guided_lesson",
        method,
        error_type: e instanceof Error ? e.name : "unknown_error",
      });
      setError((e as Error).message);
    } finally {
      setRunning(false);
    }
  }

  function toCurl() {
    const lines = [`curl -X ${method} '${fullUrl}' \\`];
    lines.push(`  -H 'Accept: application/fhir+json'`);
    if (method === "POST" || method === "PUT") {
      lines.push(` \\\n  -H 'Content-Type: application/fhir+json'`);
      try {
        const parsed = body.trim() ? JSON.parse(body) : {};
        const stamped = autoStampUser && uid ? stampUser(parsed, uid) : parsed;
        lines.push(` \\\n  -d '${JSON.stringify(stamped)}'`);
      } catch {
        lines.push(` \\\n  -d '${body}'`);
      }
    }
    return lines.join("");
  }

  return (
    <div className="my-6 border border-[var(--border)] rounded-xl overflow-hidden bg-[var(--card)] shadow-sm">
      {(title || description) && (
        <div className="px-4 pt-4 pb-3 border-b border-[var(--border)]">
          {title && (
            <div className="text-sm font-semibold tracking-tight">{title}</div>
          )}
          {description && (
            <div className="text-[13px] text-[var(--muted)] mt-0.5">
              {description}
            </div>
          )}
        </div>
      )}

      {/* Request bar */}
      <div className="px-3 py-3 flex items-center gap-2 bg-[var(--muted-bg)] border-b border-[var(--border)]">
        <span
          className={`font-mono text-[11px] font-semibold px-2 py-1 rounded shrink-0 ${
            method === "GET"
              ? "bg-sky-500/15 text-sky-600 dark:text-sky-400"
              : method === "POST"
              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
              : method === "DELETE"
              ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
              : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
          }`}
        >
          {method}
        </span>
        <div className="flex-1 min-w-0 flex items-center gap-0 font-mono text-[12.5px] bg-[var(--card)] border border-[var(--border)] rounded px-2 py-1 focus-within:border-[var(--accent)]/60 transition">
          {!isAbsolute(editablePath) && (
            <span className="text-[var(--muted)] whitespace-nowrap select-all">
              {FHIR_BASE}
              {editablePath.startsWith("/") ? "" : "/"}
            </span>
          )}
          <input
            value={editablePath}
            onChange={(e) => {
              setTouched(true);
              setEditablePath(e.target.value);
            }}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            className="flex-1 min-w-0 bg-transparent outline-none text-[var(--foreground)]"
          />
          {touched && (
            <button
              onClick={() => {
                setTouched(false);
                setEditablePath(buildPath(path, uid, sessionId));
              }}
              title="Reset to default"
              className="text-[10px] text-[var(--muted)] hover:text-[var(--foreground)] px-1.5"
            >
              reset
            </button>
          )}
        </div>
        <CopyBtn text={fullUrl} label="Copy URL" />
        <button
          onClick={run}
          disabled={running || hasUnresolvedTokens || ((autoStampUser || pathUsesUid) && !uid)}
          className="shrink-0 inline-flex items-center gap-1.5 bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-medium px-3 py-1.5 rounded-md hover:opacity-90 disabled:opacity-50 transition"
        >
          {running ? (
            <Loader2 size={13} className="animate-spin" />
          ) : (
            <Play size={13} />
          )}
          Run
        </button>
      </div>

      {hasUnresolvedTokens && (
        <div className="px-3 py-2 text-[12px] text-amber-600 dark:text-amber-400 border-b border-[var(--border)] bg-amber-500/[0.06] flex items-start gap-2">
          <AlertCircle size={13} className="mt-0.5 shrink-0" />
          <span>
            URL still contains a placeholder (
            <code className="font-mono bg-[var(--card)] px-1 py-0.5 rounded border border-[var(--border)]">
              {editablePath.match(/\{UID\}|\{ID\}/)?.[0]}
            </code>
            ).{" "}
            {editablePath.includes("{ID}")
              ? `Create a ${linkedType ?? "resource"} first above, or paste an id here.`
              : "Waiting for your anonymous ID…"}
          </span>
        </div>
      )}

      {(method === "POST" || method === "PUT") && (
        <div>
          <div className="px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider text-[var(--muted)] border-b border-[var(--border)] bg-[var(--card)]">
            Request body
          </div>
          <CodeMirror
            value={body}
            theme={oneDark}
            extensions={[cmJson(), EditorView.lineWrapping]}
            onChange={setBody}
            basicSetup={{ lineNumbers: true, foldGutter: true, highlightActiveLine: false }}
            minHeight="80px"
            maxHeight="260px"
          />
          {autoStampUser && (
            <div className="px-3 py-1.5 text-[11px] text-[var(--muted)] border-t border-[var(--border)] bg-[var(--muted-bg)] flex items-center gap-2 flex-wrap">
              <span>
                Your learner tag{" "}
                <code className="font-mono bg-[var(--card)] px-1.5 py-0.5 rounded border border-[var(--border)]">
                  meta.tag: {uid ? uid.slice(0, 8) + "…" : "loading"}
                </code>{" "}
                is added automatically so you can find this resource later.
              </span>
              <InfoHint title="Why this matters">
                The HAPI sandbox is{" "}
                <strong>shared with everyone on the internet</strong>. With a
                learner tag on every resource you create, you can later query
                just <em>your</em> resources via{" "}
                <code>?_tag=…|YOUR_UID</code> — no one else&apos;s Patients
                mixed in.
              </InfoHint>
            </div>
          )}
        </div>
      )}

      <ResponsePanel response={response} error={error} running={running} />

      {/* Footer: copy curl */}
      <div className="px-3 py-2 border-t border-[var(--border)] bg-[var(--muted-bg)] flex items-center justify-end">
        <CopyBtn text={toCurl()} label="Copy as cURL" />
      </div>
    </div>
  );
}


function CopyBtn({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="inline-flex items-center gap-1 text-[11px] font-mono text-[var(--muted)] hover:text-[var(--foreground)] px-2 py-1 rounded border border-[var(--border)] bg-[var(--card)] transition"
    >
      {copied ? <Check size={11} /> : <Copy size={11} />} {copied ? "Copied" : label}
    </button>
  );
}
