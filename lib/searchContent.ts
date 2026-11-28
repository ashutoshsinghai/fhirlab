// Build-time static search index. Combines lesson metadata, lesson headings,
// Console templates, and top-level pages. MiniSearch consumes this.

import { COURSE } from "./course";
import { TEMPLATES } from "./consoleTemplates";

export type SearchItem = {
  id: string;
  kind: "lesson" | "template" | "page" | "heading";
  title: string;
  description: string;
  path: string;
  keywords?: string;
  chapter?: string;
  method?: string;
};

// Hand-curated per-lesson headings. Keep in sync when editing a lesson file.
// These are what `MiniSearch` matches against for "jump to a specific
// section inside a lesson".
const LESSON_HEADINGS: Record<string, string[]> = {
  "why-fhir": [
    "The pain, in one line",
    "The shape of the relief",
    "Three ideas that make FHIR click",
    "Everything is a resource",
    "Resources point at each other with URLs",
    "Codes come from real vocabularies",
  ],
  "first-patient": [
    "The smallest real thing you can do in FHIR",
    "Create a Patient",
    "Read it back",
    "Find all the patients YOU created",
  ],
  observation: [
    "What did you measure, when, and what did it say?",
    "Anatomy of an Observation",
    "The value[x] trick",
    "Create an Observation body temperature",
    "One shape, many values",
    "Find all your Observations",
  ],
  encounter: [
    "One visit, one envelope",
    "Anatomy of an Encounter",
    "Create an Encounter",
    "Linking an Observation to this Encounter",
    "Find everything that happened during one Encounter",
    "Find all your Encounters",
  ],
  condition: [
    "What's wrong — or was wrong — with this patient?",
    "Anatomy of a Condition",
    "Why two status fields?",
    "Create a Condition",
    "A resolved condition",
    "Find all your Conditions",
  ],
  practitioner: [
    "Someone did the doing",
    "Anatomy of a Practitioner",
    "Create a Practitioner",
    "Where Practitioners show up",
    "Find all your Practitioners",
  ],
  references: [
    "The hyperlink, applied to healthcare",
    "Three ways to write a reference",
    "Relative reference",
    "Absolute reference",
    "Contained reference",
    "Reference is an object, not a string",
    "Chained search",
    "_include — pulling the referenced resource back",
  ],
  search: [
    "The REST you already know, with a tiny grammar on top",
    "Search by id vs search by params",
    "Basic string search",
    "Parameter types matter",
    "Search by token (code)",
    "Date range",
    "_summary=count — quick totals",
    "_include and _revinclude",
  ],
};

// Keywords to boost matches on common FHIR terms a learner might search for.
const LESSON_KEYWORDS: Record<string, string> = {
  "why-fhir": "HL7v2 REST JSON resources history interoperability",
  "first-patient": "Patient POST GET create read id meta tag",
  observation: "Observation vital signs LOINC blood pressure temperature value quantity",
  encounter: "Encounter visit ambulatory inpatient participant period",
  condition: "Condition diagnosis problem clinical verification status SNOMED ICD",
  practitioner: "Practitioner clinician doctor PractitionerRole qualification",
  references: "reference Reference pointer link relative absolute contained urn:uuid",
  search: "search query parameters chained include revinclude summary count sort",
};

function slug(s: string) {
  return s
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60);
}

function buildIndex(): SearchItem[] {
  const items: SearchItem[] = [];

  // Pages
  items.push({
    id: "page:home",
    kind: "page",
    title: "fhirlab — the intuitive FHIR course",
    description:
      "Landing page. Course overview, curriculum, and philosophy.",
    path: "/",
    keywords: "home landing start intro",
  });
  items.push({
    id: "page:console",
    kind: "page",
    title: "Console",
    description:
      "Freeform FHIR REST client with templates, saved requests, and local history.",
    path: "/console/",
    keywords: "playground REST client postman request response",
  });

  // Lessons (and their headings)
  for (const ch of COURSE) {
    for (const l of ch.lessons) {
      if (l.status !== "ready") continue;
      items.push({
        id: `lesson:${l.slug}`,
        kind: "lesson",
        title: l.title,
        description: l.summary,
        path: `/learn/${l.slug}/`,
        chapter: ch.title,
        keywords: LESSON_KEYWORDS[l.slug] ?? "",
      });
      for (const h of LESSON_HEADINGS[l.slug] ?? []) {
        items.push({
          id: `heading:${l.slug}:${slug(h)}`,
          kind: "heading",
          title: h,
          description: `${l.title} — section`,
          path: `/learn/${l.slug}/#${slug(h)}`,
          chapter: ch.title,
        });
      }
    }
  }

  // Console templates
  for (const t of TEMPLATES) {
    items.push({
      id: `template:${t.id}`,
      kind: "template",
      title: t.name,
      description: t.description,
      path: `/console/`,
      method: t.method,
      chapter: t.group,
      keywords: `${t.group} ${t.method} ${t.path}`,
    });
  }

  return items;
}

export const SEARCH_INDEX = buildIndex();
