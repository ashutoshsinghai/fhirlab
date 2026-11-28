export const FHIR_BASE = "https://hapi.fhir.org/baseR4";
export const TAG_SYSTEM = "https://fhirlab.netlify.app/user";

type AnyResource = {
  resourceType: string;
  meta?: {
    tag?: Array<{ system?: string; code?: string; display?: string }>;
    [k: string]: unknown;
  };
  [k: string]: unknown;
};

export function stampUser<T extends AnyResource>(resource: T, uid: string): T {
  const existing = resource.meta?.tag ?? [];
  const already = existing.some((t) => t.system === TAG_SYSTEM && t.code === uid);
  if (already) return resource;
  return {
    ...resource,
    meta: {
      ...(resource.meta ?? {}),
      tag: [
        ...existing.filter((t) => t.system !== TAG_SYSTEM),
        { system: TAG_SYSTEM, code: uid, display: "fhir-tutor learner" },
      ],
    },
  };
}

export type FhirResult<T = unknown> = {
  ok: boolean;
  status: number;
  durationMs: number;
  body: T | null;
  url: string;
  method: string;
};

export async function fhirCreate<T = AnyResource>(
  resourceType: string,
  body: AnyResource,
  uid: string,
): Promise<FhirResult<T>> {
  const stamped = stampUser({ ...body, resourceType }, uid);
  const url = `${FHIR_BASE}/${resourceType}`;
  const start = performance.now();
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/fhir+json",
      Accept: "application/fhir+json",
    },
    body: JSON.stringify(stamped),
  });
  const text = await res.text();
  let parsed: T | null = null;
  try {
    parsed = text ? (JSON.parse(text) as T) : null;
  } catch {
    parsed = null;
  }
  return {
    ok: res.ok,
    status: res.status,
    durationMs: Math.round(performance.now() - start),
    body: parsed,
    url,
    method: "POST",
  };
}

export async function fhirRead<T = AnyResource>(
  resourceType: string,
  id: string,
): Promise<FhirResult<T>> {
  const url = `${FHIR_BASE}/${resourceType}/${id}`;
  const start = performance.now();
  const res = await fetch(url, { headers: { Accept: "application/fhir+json" } });
  const text = await res.text();
  let parsed: T | null = null;
  try {
    parsed = text ? (JSON.parse(text) as T) : null;
  } catch {
    parsed = null;
  }
  return {
    ok: res.ok,
    status: res.status,
    durationMs: Math.round(performance.now() - start),
    body: parsed,
    url,
    method: "GET",
  };
}

export async function fhirSearchMine<T = AnyResource>(
  resourceType: string,
  uid: string,
  extraQuery = "",
): Promise<FhirResult<T>> {
  const tag = `${TAG_SYSTEM}|${uid}`;
  const qs = new URLSearchParams();
  qs.set("_tag", tag);
  qs.set("_sort", "-_lastUpdated");
  qs.set("_count", "20");
  const url = `${FHIR_BASE}/${resourceType}?${qs.toString()}${extraQuery ? "&" + extraQuery : ""}`;
  const start = performance.now();
  const res = await fetch(url, { headers: { Accept: "application/fhir+json" } });
  const text = await res.text();
  let parsed: T | null = null;
  try {
    parsed = text ? (JSON.parse(text) as T) : null;
  } catch {
    parsed = null;
  }
  return {
    ok: res.ok,
    status: res.status,
    durationMs: Math.round(performance.now() - start),
    body: parsed,
    url,
    method: "GET",
  };
}
