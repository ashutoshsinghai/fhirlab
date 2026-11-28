"use client";

import { useEffect, useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { json as cmJson } from "@codemirror/lang-json";
import { oneDark } from "@codemirror/theme-one-dark";
import { EditorView } from "@codemirror/view";
import { Play, Copy, Check, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import JsonTree from "./JsonTree";
import JsonPathBar from "./JsonPathBar";
import { ensureUserId } from "@/lib/identity";
import { stampUser, FHIR_BASE } from "@/lib/fhir";
import posthog from "posthog-js";

export type HttpRunnerProps = {
  title?: string;
  description?: string;
  method: "GET" | "POST" | "PUT" | "DELETE";
  path: string; // appended to FHIR_BASE, or absolute URL
  initialBody?: unknown; // for POST/PUT
  autoStampUser?: boolean; // stamp meta.tag with uid
  pathUsesUid?: boolean; // if true, replace {UID} in path
};

export default function HttpRunner({
  title,
  description,
  method,
  path,
  initialBody,
  autoStampUser = true,
  pathUsesUid = false,
}: HttpRunnerProps) {
  const [uid, setUid] = useState<string | null>(null);
  const [body, setBody] = useState<string>(
    initialBody ? JSON.stringify(initialBody, null, 2) : "",
  );
  const [running, setRunning] = useState(false);
  const [response, setResponse] = useState<{
    status: number;
    ok: boolean;
    durationMs: number;
    headers: Record<string, string>;
    data: unknown;
    url: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"pretty" | "tree" | "jsonpath" | "headers">(
    "tree",
  );

  useEffect(() => {
    ensureUserId().then(setUid);
  }, []);

  const resolvedPath = pathUsesUid && uid ? path.replaceAll("{UID}", uid) : path;
  const fullUrl = resolvedPath.startsWith("http")
    ? resolvedPath
    : `${FHIR_BASE}${resolvedPath.startsWith("/") ? "" : "/"}${resolvedPath}`;
  const resourcePath = new URL(fullUrl).pathname.replace(
    new URL(FHIR_BASE).pathname,
    "",
  );
  const resourceType = resourcePath.split("/").filter(Boolean)[0] ?? "unknown";

  async function run() {
    if (!uid && autoStampUser) return;
    setRunning(true);
    setError(null);
    setResponse(null);
    try {
      let payload: string | undefined;
      if (method === "POST" || method === "PUT") {
        try {
          const parsed = body.trim() ? JSON.parse(body) : {};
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
      });
      if (process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN && process.env.NEXT_PUBLIC_POSTHOG_HOST) {
        const requestAttributes = {
          request_method: method,
          resource_type: resourceType,
          response_status: res.status,
          response_succeeded: res.ok,
          duration_ms: durationMs,
        };

        posthog.capture("fhir_request_completed", requestAttributes);

        const fhirSandboxLogger = posthog.logger;
        if (res.ok) {
          fhirSandboxLogger.info("fhir_sandbox_request_completed", requestAttributes);
        } else {
          fhirSandboxLogger.warn("fhir_sandbox_request_completed", requestAttributes);
        }
      }
      setTab("tree");
    } catch (e) {
      if (process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN && process.env.NEXT_PUBLIC_POSTHOG_HOST) {
        const fhirSandboxLogger = posthog.logger;
        fhirSandboxLogger.warn("fhir_sandbox_request_failed", {
          request_method: method,
          resource_type: resourceType,
        });
      }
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
        <code className="flex-1 min-w-0 truncate font-mono text-[12.5px] text-[var(--foreground)]">
          {fullUrl}
        </code>
        <CopyBtn text={fullUrl} label="Copy URL" />
        <button
          onClick={run}
          disabled={running || (autoStampUser && !uid)}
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
            <div className="px-3 py-1.5 text-[11px] text-[var(--muted)] border-t border-[var(--border)] bg-[var(--muted-bg)]">
              Your learner tag{" "}
              <code className="font-mono bg-[var(--card)] px-1.5 py-0.5 rounded border border-[var(--border)]">
                meta.tag: {uid ? uid.slice(0, 8) + "…" : "loading"}
              </code>{" "}
              is added automatically so you can find this resource later.
            </div>
          )}
        </div>
      )}

      {/* Response panel */}
      {(response || error || running) && (
        <div className="border-t border-[var(--border)]">
          <div className="px-3 py-2 flex items-center gap-3 bg-[var(--card)] border-b border-[var(--border)]">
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
            {response && (
              <div className="ml-auto flex items-center gap-1">
                {(["tree", "jsonpath", "pretty", "headers"] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setTab(t)}
                    className={`text-[11px] font-mono uppercase px-2 py-1 rounded transition ${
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
        </div>
      )}

      {/* Footer: copy curl */}
      <div className="px-3 py-2 border-t border-[var(--border)] bg-[var(--muted-bg)] flex items-center justify-end">
        <CopyBtn text={toCurl()} label="Copy as cURL" />
      </div>
    </div>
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
