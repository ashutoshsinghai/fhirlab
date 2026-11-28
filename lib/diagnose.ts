// Translate FHIR / HTTP errors into direct, actionable guidance.
// Priority: a specific pattern match (based on what the server literally
// said) wins over the generic HTTP-status-based diagnosis.

export type FhirIssue = {
  severity: "fatal" | "error" | "warning" | "information";
  code?: string;
  text?: string;
  location?: string[];
  expression?: string[];
};

export type Diagnosis = {
  headline: string;          // short, direct title
  explain: string;           // 1-2 sentences, specific to the actual error
  serverSaid?: string;       // the verbatim server message to show prominently
  suggestions: string[];     // numbered, concrete steps
  issues: FhirIssue[];       // parsed OperationOutcome
  docLinks?: { label: string; url: string }[];
  httpHint?: string;         // short generic HTTP meaning, shown small
};

type AnyRec = Record<string, unknown>;

function asRecord(v: unknown): AnyRec | null {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as AnyRec) : null;
}

export function parseOperationOutcome(data: unknown): FhirIssue[] {
  const r = asRecord(data);
  if (!r) return [];
  if (r.resourceType !== "OperationOutcome") return [];
  const issues = Array.isArray(r.issue) ? r.issue : [];
  return issues.map((raw): FhirIssue => {
    const i = asRecord(raw) ?? {};
    const details = asRecord(i.details) ?? {};
    return {
      severity: (i.severity as FhirIssue["severity"]) ?? "error",
      code: typeof i.code === "string" ? i.code : undefined,
      text:
        (typeof details.text === "string" && details.text) ||
        (typeof i.diagnostics === "string" && i.diagnostics) ||
        undefined,
      location: Array.isArray(i.location) ? (i.location as string[]) : undefined,
      expression: Array.isArray(i.expression) ? (i.expression as string[]) : undefined,
    };
  });
}

type Pattern = {
  test: (text: string, ctx: { status: number; method: string; url: string }) => boolean;
  build: (
    text: string,
    ctx: { status: number; method: string; url: string },
  ) => Omit<Diagnosis, "issues">;
};

const PATTERNS: Pattern[] = [
  // Duplicate on conditional create (HAPI-2840) or similar
  {
    test: (t) =>
      /HAPI-2840/i.test(t) ||
      /duplicat(e|ing)\s+(existing\s+)?resource/i.test(t) ||
      /already exists/i.test(t),
    build: (t, ctx) => {
      // Try to pull `Patient/893258` style reference from the message
      const refMatch = t.match(/([A-Z][A-Za-z]+)\/([A-Za-z0-9._-]+)/);
      const existingRef = refMatch ? refMatch[0] : null;
      const resourceType = refMatch ? refMatch[1] : "resource";
      const suggestions: string[] = [];
      if (existingRef) {
        suggestions.push(
          `Read the one it matched — \`GET /${existingRef}\`.`,
          `If you want to update that resource instead of creating a new one, use \`PUT /${existingRef}\` with your changes.`,
        );
      }
      suggestions.push(
        `If you really want a *new* ${resourceType}, change something distinctive in your body — the server matched this request to an existing resource using the fields you sent. Common things HAPI matches on: \`identifier\` (if present), otherwise \`name\` + \`birthDate\` + \`telecom\` together.`,
      );
      return {
        headline: "You've already created this resource (or one just like it)",
        explain:
          existingRef
            ? `The server matched your request to an existing ${resourceType} (${existingRef}) and refused to create a duplicate.`
            : `The server already has a ${resourceType} that matches what you sent and refused to create a duplicate.`,
        serverSaid: t,
        suggestions,
        httpHint: `HTTP ${ctx.status} — the server matched your request against existing data and found a conflict.`,
        docLinks: [
          {
            label: "FHIR conditional create",
            url: "https://hl7.org/fhir/R4/http.html#ccreate",
          },
        ],
      };
    },
  },

  // POST with id in URL
  {
    test: (_t, ctx) =>
      ctx.method === "POST" && /\/[A-Z][A-Za-z]+\/[^?/]+$/.test(ctx.url),
    build: (t, ctx) => {
      const base = ctx.url.replace(/\/[^/]+$/, "");
      return {
        headline: "POSTing to a URL with an id isn't how creates work",
        explain:
          "FHIR servers reject POST to `/ResourceType/{id}` — the server, not you, assigns the id on create.",
        serverSaid: t || undefined,
        suggestions: [
          `Remove the id from the URL: \`POST ${base}\` (no trailing id).`,
          `If you meant to **update** an existing resource, switch to \`PUT ${ctx.url}\` and include the resource in the body with that id inside it.`,
        ],
        httpHint: `HTTP ${ctx.status}`,
      };
    },
  },

  // Reference not found
  {
    test: (t) => /reference/i.test(t) && /(not\s+found|cannot\s+be\s+resolved|unresolv)/i.test(t),
    build: (t, ctx) => {
      const refMatch = t.match(/([A-Z][A-Za-z]+)\/([A-Za-z0-9._-]+)/);
      const ref = refMatch ? refMatch[0] : null;
      return {
        headline: "A reference in your body points to nothing",
        explain: ref
          ? `Your body references \`${ref}\`, but the server can't find that resource.`
          : "Your body contains a reference (like `subject.reference` or `patient.reference`) pointing to a resource that doesn't exist on this server.",
        serverSaid: t,
        suggestions: [
          ref
            ? `Verify the reference exists — \`GET /${ref}\`. If it doesn't, create it first or use a different id.`
            : "Find the offending reference in your body. Make sure the resource it points to exists on this server.",
          "On the public HAPI sandbox, you can only reference resources that live on the same server.",
        ],
        httpHint: `HTTP ${ctx.status}`,
      };
    },
  },

  // Missing required field
  {
    test: (t) =>
      /(required|missing|must have|cannot be null|is mandatory)/i.test(t),
    build: (t, ctx) => ({
      headline: "A required field is missing",
      explain:
        "The resource passed JSON parsing but failed FHIR validation — a required field isn't present.",
      serverSaid: t,
      suggestions: [
        "Look at the `location` on the issue below — it points to the exact field that's missing.",
        "Add that field to your body, then run again.",
      ],
      httpHint: `HTTP ${ctx.status}`,
      docLinks: [
        { label: "FHIR validation", url: "https://hl7.org/fhir/R4/validation.html" },
      ],
    }),
  },

  // Invalid code / terminology
  {
    test: (t) =>
      /(invalid\s+code|not\s+a\s+valid\s+code|unknown\s+code|not\s+found\s+in\s+(valueset|system))/i.test(t),
    build: (t, ctx) => ({
      headline: "A coded value isn't recognized",
      explain:
        "FHIR codes have to come from an agreed vocabulary. The code you sent isn't in the expected system.",
      serverSaid: t,
      suggestions: [
        "Check the `system` URL and the `code` value — they must match exactly (case-sensitive).",
        "For body temperature, use `code: 8310-5` and `system: http://loinc.org`.",
        "For UCUM units like Celsius, use `code: Cel` (not `C` or `celsius`).",
      ],
      httpHint: `HTTP ${ctx.status}`,
    }),
  },

  // Resource type mismatch
  {
    test: (t) =>
      /resource.?type/i.test(t) && /(mismatch|not\s+match|doesn't\s+match|does not match)/i.test(t),
    build: (t, ctx) => ({
      headline: "The URL and the body disagree on resource type",
      explain:
        "You POSTed to one resource type but the JSON body declares a different `resourceType`.",
      serverSaid: t,
      suggestions: [
        "Make the body's `resourceType` match the URL path exactly.",
        "Example: `POST /Patient` requires `\"resourceType\": \"Patient\"` in the body.",
      ],
      httpHint: `HTTP ${ctx.status}`,
    }),
  },

  // Invalid JSON / parse
  {
    test: (t) =>
      /(parse|parsing|invalid\s+json|syntax)/i.test(t) && !/jsonpath/i.test(t),
    build: (t, ctx) => ({
      headline: "The server couldn't parse your JSON",
      explain:
        "Your request body isn't valid JSON — likely a trailing comma, unquoted key, or mismatched braces.",
      serverSaid: t,
      suggestions: [
        "Scan the body for trailing commas or unquoted keys.",
        "Paste the body into a JSON formatter to find the offending line.",
      ],
      httpHint: `HTTP ${ctx.status}`,
    }),
  },

  // Deleted resource
  {
    test: (_t, ctx) => ctx.status === 410,
    build: (t, ctx) => ({
      headline: "That resource was deleted",
      explain:
        "The id you asked for used to exist on this server, but has been deleted. FHIR distinguishes this from 'never existed' (404).",
      serverSaid: t || undefined,
      suggestions: [
        "Pick a different id, or create a fresh resource.",
      ],
      httpHint: `HTTP ${ctx.status}`,
    }),
  },

  // Rate limited
  {
    test: (_t, ctx) => ctx.status === 429,
    build: (t, ctx) => ({
      headline: "You're hitting the server too fast",
      explain:
        "The public HAPI sandbox rate-limits aggressive clients to protect everyone.",
      serverSaid: t || undefined,
      suggestions: [
        "Wait a few seconds and retry.",
        "Combine multiple writes into a single transaction `Bundle` if you need to send many at once.",
      ],
      httpHint: `HTTP ${ctx.status}`,
    }),
  },
];

// Generic fallbacks keyed on HTTP status — used only when no pattern matches.
const GENERIC: Record<number, Omit<Diagnosis, "issues" | "serverSaid">> = {
  400: {
    headline: "The server couldn't parse your request",
    explain:
      "The body is malformed, or the resource shape isn't what the URL expects.",
    suggestions: [
      "Check that the JSON is syntactically valid.",
      "Confirm `resourceType` matches the URL.",
    ],
    httpHint: "HTTP 400 — bad request.",
  },
  401: {
    headline: "This endpoint wants authentication",
    explain:
      "The server requires a token. The public HAPI sandbox normally doesn't — you may be hitting a protected server.",
    suggestions: [
      "Confirm the URL starts with `hapi.fhir.org/baseR4`.",
    ],
    httpHint: "HTTP 401 — unauthenticated.",
  },
  403: {
    headline: "The server refused this operation",
    explain:
      "You're authenticated but not allowed to do this. Rare on public HAPI.",
    suggestions: ["Try a different resource you created, or use the public sandbox."],
    httpHint: "HTTP 403 — forbidden.",
  },
  404: {
    headline: "No resource at that URL",
    explain:
      "Either the resource type is mistyped or the id doesn't exist. FHIR URLs are case-sensitive.",
    suggestions: [
      "Resource types are PascalCase: `Patient`, not `patient`.",
      "Run a search to confirm the server has records: `GET /Patient?_count=1`.",
    ],
    httpHint: "HTTP 404 — not found.",
  },
  405: {
    headline: "Wrong HTTP method for this URL",
    explain:
      "Common slip: `POST /Patient/123` (should be `POST /Patient` or `PUT /Patient/123`).",
    suggestions: [
      "Create: `POST /ResourceType` (no id).",
      "Update: `PUT /ResourceType/{id}` with the full resource in body.",
      "Read: `GET /ResourceType/{id}`.",
    ],
    httpHint: "HTTP 405 — method not allowed.",
  },
  409: {
    headline: "Version conflict",
    explain:
      "Someone updated this resource between your read and your write. FHIR won't silently overwrite.",
    suggestions: [
      "Re-read the resource to get the current version, then retry your update.",
    ],
    httpHint: "HTTP 409 — conflict.",
  },
  412: {
    headline: "A precondition on your request wasn't met",
    explain:
      "Usually a version-match header failed, or a conditional create/update rule rejected your request.",
    suggestions: [
      "Try running again — on public HAPI, 412 can be transient.",
      "If updating with `If-Match`, re-fetch first and send the new version.",
    ],
    httpHint: "HTTP 412 — precondition failed.",
    docLinks: [
      { label: "FHIR HTTP concurrency", url: "https://hl7.org/fhir/R4/http.html#concurrency" },
    ],
  },
  422: {
    headline: "Your resource is invalid",
    explain:
      "The JSON parsed fine, but FHIR validation flagged a problem.",
    suggestions: [
      "Look at the issue list below — each one points at the offending field.",
    ],
    httpHint: "HTTP 422 — unprocessable entity.",
    docLinks: [
      { label: "FHIR validation", url: "https://hl7.org/fhir/R4/validation.html" },
    ],
  },
  500: {
    headline: "Server-side error",
    explain: "Not your fault. Usually transient on public HAPI.",
    suggestions: ["Wait a moment, then retry."],
    httpHint: "HTTP 500 — internal server error.",
  },
  502: { headline: "Bad gateway", explain: "The server's upstream failed.", suggestions: ["Retry in a few seconds."], httpHint: "HTTP 502." },
  503: { headline: "Server temporarily unavailable", explain: "Maintenance or overload.", suggestions: ["Wait 30 seconds, then retry."], httpHint: "HTTP 503." },
  504: { headline: "Server timed out", explain: "Your request took too long.", suggestions: ["Narrow your search filters or `_count`."], httpHint: "HTTP 504." },
};

export function diagnose({
  status,
  ok,
  data,
  method,
  url,
}: {
  status: number;
  ok: boolean;
  data: unknown;
  method: string;
  url: string;
}): Diagnosis | null {
  if (ok) return null;

  const issues = parseOperationOutcome(data);
  const joinedText = issues
    .map((i) => i.text)
    .filter(Boolean)
    .join(" | ");
  const ctx = { status, method, url };

  // 1. Specific pattern match wins
  for (const p of PATTERNS) {
    if (p.test(joinedText, ctx)) {
      return { ...p.build(joinedText, ctx), issues };
    }
  }

  // 2. Fallback to generic by status
  const generic = GENERIC[status] ?? (status >= 500 ? GENERIC[500] : GENERIC[400]);
  return {
    ...generic,
    serverSaid: joinedText || undefined,
    issues,
  };
}
