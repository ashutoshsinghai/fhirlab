export type Template = {
  id: string;
  group: string;
  name: string;
  description: string;
  method: "GET" | "POST" | "PUT" | "DELETE";
  path: string;
  body?: unknown;
  lessonSlug?: string;
};

export const TEMPLATES: Template[] = [
  // ---------- Patient ----------
  {
    id: "patient-create",
    group: "Patient",
    name: "Create a Patient",
    description:
      "POST a minimal Patient resource. Fields are tagged with your learner UID so the shared sandbox stays yours.",
    method: "POST",
    path: "/Patient",
    body: {
      resourceType: "Patient",
      active: true,
      name: [{ use: "official", family: "Curie", given: ["Marie"] }],
      gender: "female",
      birthDate: "1867-11-07",
      telecom: [{ system: "email", value: "marie+{UID}@example.com" }],
    },
    lessonSlug: "first-patient",
  },
  {
    id: "patient-read",
    group: "Patient",
    name: "Read a Patient by id",
    description: "Replace {ID} with a Patient id (auto-fills from your last created Patient).",
    method: "GET",
    path: "/Patient/{ID}",
    lessonSlug: "first-patient",
  },
  {
    id: "patient-search-mine",
    group: "Patient",
    name: "Find all Patients I've created",
    description:
      "Search Patients tagged with your learner UID. Returns a Bundle.",
    method: "GET",
    path: "/Patient?_tag=https://fhirlab.netlify.app/user|{UID}&_sort=-_lastUpdated&_count=10",
    lessonSlug: "first-patient",
  },
  {
    id: "patient-search-name",
    group: "Patient",
    name: "Search Patients by family name",
    description: "Classic text search. Case-insensitive, partial match.",
    method: "GET",
    path: "/Patient?family=Curie&_count=5",
  },
  {
    id: "patient-delete",
    group: "Patient",
    name: "Delete a Patient",
    description: "Hard-delete. HAPI returns 204 No Content.",
    method: "DELETE",
    path: "/Patient/{ID}",
  },

  // ---------- Observation ----------
  {
    id: "observation-body-temp",
    group: "Observation",
    name: "Record a body temperature",
    description:
      "LOINC 8310-5 · UCUM Cel. Links to a Patient via subject.reference.",
    method: "POST",
    path: "/Observation",
    body: {
      resourceType: "Observation",
      status: "final",
      category: [
        {
          coding: [
            {
              system: "http://terminology.hl7.org/CodeSystem/observation-category",
              code: "vital-signs",
            },
          ],
        },
      ],
      code: {
        coding: [
          {
            system: "http://loinc.org",
            code: "8310-5",
            display: "Body temperature",
          },
        ],
      },
      subject: { reference: "Patient/{ID}" },
      valueQuantity: {
        value: 38.6,
        unit: "Cel",
        system: "http://unitsofmeasure.org",
        code: "Cel",
      },
      effectiveDateTime: new Date().toISOString(),
    },
  },
  {
    id: "observation-search-patient",
    group: "Observation",
    name: "All Observations for a patient",
    description: "Find every Observation linked to a specific Patient.",
    method: "GET",
    path: "/Observation?subject=Patient/{ID}&_sort=-_lastUpdated&_count=20",
  },

  // ---------- Bundle / Transactions ----------
  {
    id: "bundle-transaction",
    group: "Bundle",
    name: "Transaction: Patient + Observation together",
    description:
      "Create two linked resources in a single atomic POST. urn:uuid references inside the Bundle resolve to the newly-assigned ids.",
    method: "POST",
    path: "/",
    body: {
      resourceType: "Bundle",
      type: "transaction",
      entry: [
        {
          fullUrl: "urn:uuid:patient-1",
          resource: {
            resourceType: "Patient",
            name: [{ family: "Lovelace", given: ["Ada"] }],
            gender: "female",
          },
          request: { method: "POST", url: "Patient" },
        },
        {
          resource: {
            resourceType: "Observation",
            status: "final",
            code: {
              coding: [
                { system: "http://loinc.org", code: "8310-5", display: "Body temperature" },
              ],
            },
            subject: { reference: "urn:uuid:patient-1" },
            valueQuantity: { value: 37.2, unit: "Cel", system: "http://unitsofmeasure.org", code: "Cel" },
          },
          request: { method: "POST", url: "Observation" },
        },
      ],
    },
  },

  // ---------- Server ----------
  {
    id: "metadata",
    group: "Server",
    name: "Capability statement",
    description:
      "What does this FHIR server actually support? Every FHIR server exposes this at /metadata.",
    method: "GET",
    path: "/metadata",
  },
];

export function templatesByGroup() {
  const map = new Map<string, Template[]>();
  for (const t of TEMPLATES) {
    const arr = map.get(t.group) ?? [];
    arr.push(t);
    map.set(t.group, arr);
  }
  return Array.from(map.entries());
}
