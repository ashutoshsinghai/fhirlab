export type Lesson = {
  slug: string;
  title: string;
  minutes: number;
  summary: string;
  interactive?: boolean;
  status: "ready" | "soon";
};

export type Chapter = {
  slug: string;
  title: string;
  tagline: string;
  lessons: Lesson[];
};

export const COURSE: Chapter[] = [
  {
    slug: "foundations",
    title: "Foundations",
    tagline: "What FHIR is, and the pain it quietly removes.",
    lessons: [
      {
        slug: "why-fhir",
        title: "Why FHIR exists",
        minutes: 6,
        summary:
          "Before FHIR there was HL7v2 — pipe-delimited messages that every vendor interpreted slightly differently. Feel the pain, then feel the relief.",
        status: "ready",
      },
      {
        slug: "first-patient",
        title: "Your first Patient",
        minutes: 10,
        summary:
          "Create a real Patient on the public HAPI sandbox. Tweak the JSON, re-send, read it back. The whole lifecycle in one page.",
        interactive: true,
        status: "ready",
      },
    ],
  },
  {
    slug: "clinical-core",
    title: "Clinical Core",
    tagline: "The handful of resources that cover 80% of real workflows.",
    lessons: [
      { slug: "observation", title: "Observation — the vital sign", minutes: 12, summary: "Body temperature, blood pressure, labs. All one resource.", interactive: true, status: "ready" },
      { slug: "encounter", title: "Encounter — the visit", minutes: 10, summary: "Tie observations, conditions, and procedures together under a single care episode.", interactive: true, status: "ready" },
      { slug: "condition", title: "Condition — the diagnosis", minutes: 8, summary: "Problems, diagnoses, and health concerns. Resolved vs active.", interactive: true, status: "ready" },
      { slug: "practitioner", title: "Practitioner — the clinician", minutes: 7, summary: "Who did what, and who is legally responsible.", interactive: true, status: "ready" },
    ],
  },
  {
    slug: "glue",
    title: "The glue that holds FHIR together",
    tagline: "References, Bundles, Search, and Terminologies.",
    lessons: [
      { slug: "references", title: "References — the hyperlinks of healthcare", minutes: 9, summary: "Why `Patient/893082` matters more than you think.", status: "ready" },
      { slug: "bundles", title: "Bundles & Transactions", minutes: 11, summary: "Send twelve resources atomically. One transaction, one response.", interactive: true, status: "soon" },
      { slug: "search", title: "Search — the REST you already know", minutes: 12, summary: "`?subject=Patient/123&date=gt2024-01-01` and the whole language behind it.", interactive: true, status: "ready" },
      { slug: "terminologies", title: "LOINC, SNOMED, ICD-10 — the vocabulary problem", minutes: 10, summary: "Why FHIR refuses to invent its own codes.", status: "soon" },
    ],
  },
  {
    slug: "advanced",
    title: "Where FHIR goes next",
    tagline: "Profiles, SMART, Subscriptions, Bulk Data.",
    lessons: [
      { slug: "profiles", title: "Profiles & Extensions", minutes: 11, summary: "How to constrain FHIR to your use case without breaking interop.", status: "soon" },
      { slug: "smart", title: "SMART on FHIR", minutes: 14, summary: "OAuth2 for clinical apps. Launch inside an EHR.", status: "soon" },
      { slug: "subscriptions", title: "Subscriptions — real-time FHIR", minutes: 9, summary: "Webhook when a lab result arrives.", status: "soon" },
      { slug: "bulk", title: "Bulk Data — population-scale exports", minutes: 10, summary: "NDJSON, async jobs, the $export operation.", status: "soon" },
    ],
  },
];

export function flatLessons() {
  return COURSE.flatMap((c) => c.lessons.map((l) => ({ ...l, chapter: c })));
}

export function findLesson(slug: string) {
  return flatLessons().find((l) => l.slug === slug);
}

export function adjacentLessons(slug: string) {
  const all = flatLessons();
  const i = all.findIndex((l) => l.slug === slug);
  return { prev: all[i - 1] ?? null, next: all[i + 1] ?? null };
}
