"use client";

import { useMemo, useState } from "react";
import { JSONPath } from "jsonpath-plus";
import { AlertCircle } from "lucide-react";
import JsonTree from "./JsonTree";

const SUGGESTIONS = [
  "$.id",
  "$.name[0].given",
  "$.name[*].family",
  "$..code",
  "$.entry[*].resource.id",
];

export default function JsonPathBar({ data }: { data: unknown }) {
  const [expr, setExpr] = useState("$.id");

  const { matches, paths, error } = useMemo(() => {
    if (!expr.trim()) return { matches: [], paths: [] as string[], error: null };
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const json = data as any;
      const paths = JSONPath({ path: expr, json, resultType: "path" }) as string[];
      const matches = JSONPath({ path: expr, json }) as unknown[];
      return { matches, paths, error: null };
    } catch (e) {
      return { matches: [], paths: [], error: (e as Error).message };
    }
  }, [expr, data]);

  const normalized = useMemo(() => {
    // jsonpath-plus returns paths like $['name'][0]['given']; convert to $.name[0].given style
    return new Set(
      paths.map((p) =>
        p
          .replace(/\['(\w+)'\]/g, ".$1")
          .replace(/\[(\d+)\]/g, "[$1]")
          .replace(/^\$\./, "$."),
      ),
    );
  }, [paths]);

  return (
    <div className="border border-[var(--border)] rounded-lg overflow-hidden bg-[var(--card)]">
      <div className="border-b border-[var(--border)] p-3 flex items-center gap-2 bg-[var(--muted-bg)]">
        <span className="font-mono text-sm text-[var(--muted)]">JSONPath</span>
        <input
          value={expr}
          onChange={(e) => setExpr(e.target.value)}
          placeholder="$.name[0].given"
          spellCheck={false}
          className="flex-1 bg-transparent font-mono text-sm outline-none border border-transparent focus:border-[var(--accent)]/40 rounded px-2 py-1"
        />
        <span className="font-mono text-xs text-[var(--muted)] whitespace-nowrap">
          {matches.length} {matches.length === 1 ? "match" : "matches"}
        </span>
      </div>
      <div className="flex gap-2 px-3 pt-2 flex-wrap">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => setExpr(s)}
            className="font-mono text-[11px] text-[var(--muted)] hover:text-[var(--foreground)] bg-[var(--muted-bg)] border border-[var(--border)] rounded px-2 py-0.5"
          >
            {s}
          </button>
        ))}
      </div>
      {error ? (
        <div className="p-3 text-sm text-rose-500 flex items-start gap-2">
          <AlertCircle size={14} className="mt-0.5" /> {error}
        </div>
      ) : (
        <div className="bg-[var(--code-bg)] text-[var(--code-fg)]">
          <JsonTree data={data} highlightedPaths={normalized} initialDepth={3} />
        </div>
      )}
    </div>
  );
}
