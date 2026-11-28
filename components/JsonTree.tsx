"use client";

import { useState, useMemo } from "react";
import { ChevronRight, Copy, Check } from "lucide-react";

type Props = {
  data: unknown;
  highlightedPaths?: Set<string>;
  initialDepth?: number;
};

export default function JsonTree({ data, highlightedPaths, initialDepth = 2 }: Props) {
  return (
    <div className="font-mono text-[12.5px] leading-6 p-3 overflow-auto max-h-[460px]">
      <Node
        name={null}
        value={data}
        path="$"
        depth={0}
        initialDepth={initialDepth}
        highlightedPaths={highlightedPaths}
        isLast
      />
    </div>
  );
}

function Node({
  name,
  value,
  path,
  depth,
  initialDepth,
  highlightedPaths,
  isLast,
}: {
  name: string | number | null;
  value: unknown;
  path: string;
  depth: number;
  initialDepth: number;
  highlightedPaths?: Set<string>;
  isLast: boolean;
}) {
  const [open, setOpen] = useState(depth < initialDepth);
  const isObj = value !== null && typeof value === "object";
  const isArr = Array.isArray(value);
  const highlighted = highlightedPaths?.has(path);

  const keyEl =
    name !== null ? (
      <span className="text-sky-400">
        {typeof name === "number" ? name : `"${name}"`}
      </span>
    ) : null;

  if (!isObj) {
    return (
      <div
        className={`flex items-start gap-1.5 group pl-[calc(var(--depth)*14px)] ${
          highlighted ? "bg-amber-400/15 rounded" : ""
        }`}
        style={{ ["--depth" as string]: depth }}
      >
        <span className="inline-block w-3" />
        {keyEl}
        {keyEl && <span className="text-stone-500">:</span>}
        <Primitive value={value} />
        {!isLast && <span className="text-stone-500">,</span>}
        <PathCopy path={path} />
      </div>
    );
  }

  const entries = isArr
    ? (value as unknown[]).map((v, i) => [i, v] as [number, unknown])
    : Object.entries(value as Record<string, unknown>);
  const openBrace = isArr ? "[" : "{";
  const closeBrace = isArr ? "]" : "}";

  return (
    <div
      className={`pl-[calc(var(--depth)*14px)] ${
        highlighted ? "bg-amber-400/15 rounded" : ""
      }`}
      style={{ ["--depth" as string]: depth }}
    >
      <div className="flex items-center gap-1.5 group">
        <button
          onClick={() => setOpen((o) => !o)}
          className="text-stone-500 hover:text-stone-200 transition shrink-0"
          aria-label={open ? "Collapse" : "Expand"}
        >
          <ChevronRight
            size={12}
            className={`transition-transform ${open ? "rotate-90" : ""}`}
          />
        </button>
        {keyEl}
        {keyEl && <span className="text-stone-500">:</span>}
        <span className="text-stone-400">{openBrace}</span>
        {!open && (
          <span className="text-stone-500 italic text-[11px]">
            {entries.length} {isArr ? "items" : "keys"}
          </span>
        )}
        {!open && <span className="text-stone-400">{closeBrace}</span>}
        {!open && !isLast && <span className="text-stone-500">,</span>}
        <PathCopy path={path} />
      </div>
      {open && (
        <>
          {entries.map(([k, v], i) => (
            <Node
              key={String(k)}
              name={k as string | number}
              value={v}
              path={isArr ? `${path}[${k}]` : `${path}.${k}`}
              depth={depth + 1}
              initialDepth={initialDepth}
              highlightedPaths={highlightedPaths}
              isLast={i === entries.length - 1}
            />
          ))}
          <div
            className="text-stone-400 pl-[calc(var(--depth)*14px)]"
            style={{ ["--depth" as string]: depth }}
          >
            <span className="inline-block w-3" />
            {closeBrace}
            {!isLast && <span className="text-stone-500">,</span>}
          </div>
        </>
      )}
    </div>
  );
}

function Primitive({ value }: { value: unknown }) {
  if (value === null) return <span className="text-stone-500">null</span>;
  if (typeof value === "string")
    return <span className="text-emerald-400">&quot;{value}&quot;</span>;
  if (typeof value === "number") return <span className="text-amber-400">{value}</span>;
  if (typeof value === "boolean")
    return <span className="text-rose-400">{String(value)}</span>;
  return <span>{String(value)}</span>;
}

function PathCopy({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard.writeText(path);
        setCopied(true);
        setTimeout(() => setCopied(false), 1200);
      }}
      title={`Copy JSONPath: ${path}`}
      className="opacity-0 group-hover:opacity-100 transition ml-1 text-stone-500 hover:text-stone-200"
    >
      {copied ? <Check size={11} /> : <Copy size={11} />}
    </button>
  );
}
