# fhirlab — Curriculum Design

> The single source of truth for what the course teaches, in what order, and why.
> `lib/course.ts` is derived from this file. Edit here first; update code to match.

---

## Who this is for

A working developer (any stack) who's heard of FHIR and wants to be **productive against a real FHIR server by the end of the course**. Not a clinician handbook, not an HL7v2 history class — a hands-on path to shipping.

Secondary audiences we welcome but don't optimise for:
- Clinicians / informaticists curious about the tech
- Students
- Decision-makers evaluating FHIR for a project

## What a learner walks away able to do

1. Explain what FHIR is and why it replaced HL7v2 — in one paragraph, no jargon.
2. Create, read, update, delete any FHIR resource via plain REST.
3. Discover any server's capabilities before writing a line of integration code.
4. Navigate between resources via `reference`s, including conditional refs and `urn:uuid`.
5. Use `Bundle`s for atomic multi-resource writes and for reading search results.
6. Search effectively — compose filters, chain, `_include` / `_revinclude`.
7. Work fluently with the three code systems they'll see every day (LOINC, SNOMED, UCUM) and understand `CodeableConcept`.
8. Validate resources, read `OperationOutcome`, and recover from common errors.
9. Understand profiles and extensions — when to constrain, when to extend.
10. Handle versioning, history, and concurrent-update conflicts.
11. Launch an app with SMART-on-FHIR; reason about scopes and launch context.
12. Subscribe to resource changes (classic + R5-style).
13. Export populations with Bulk Data (`$export`, NDJSON).

## Pedagogical principles

1. **Intuition before spec.** Every concept opens with a 60-second clinical story. The spec is a reference, not a teacher.
2. **Hands-on in every lesson.** No lesson ends without the learner running a real request against `hapi.fhir.org/baseR4` via `HttpRunner`.
3. **Cumulative narrative.** Resources created in Lesson N are used in Lesson N+1. The learner's own `Patient` recurs throughout — it feels like *their* dataset.
4. **Common mistakes explicit.** Each lesson lists 2-3 ways learners typically break things, paired with the `Diagnose` tab they'd see.
5. **Doc-anchored.** Every lesson closes with a short "Further reading" block linking to authoritative sources (HL7 FHIR R4 spec, HAPI docs, SMART docs, etc.), not generic blogs.
6. **Pair lesson with Console.** The Console template shelf mirrors the lessons: a learner finishing a lesson sees the same template waiting for them to experiment.

## Course shape

**6 chapters, 20 lessons, ~4 hours linear reading time.**

Every lesson has: a chapter, a slug, a target reading time, an objective, intuition hook, key concepts, hands-on components, common mistakes, further-reading links, a `ready`/`draft`/`planned` status.

The dependency between lessons is linear by default (each lesson builds on the last) with a few "optional deep dives" marked.

---

## Chapter 1 — Foundations

**Tagline:** What FHIR is, how to talk to a server at all, and what a resource looks like in the wild.

### 1.1 — Why FHIR exists `[slug: why-fhir]` · 6 min · **ready**
- **Objective**: Learner can explain in one paragraph why FHIR exists and what pain it removed.
- **Intuition**: HL7v2 pipe-delimited message vs. the same lab result as FHIR JSON.
- **Key concepts**: resource-oriented design, REST + JSON, codes come from real vocabularies (not FHIR itself).
- **Hands-on**: none (first lesson, we just show two side-by-side examples in prose).
- **Common mistakes to address later**: "FHIR replaces HL7v2" (partially true; both coexist), "FHIR is just JSON" (it's a data model that *happens* to serialize as JSON).
- **Further reading**: HL7 FHIR Overview (hl7.org/fhir/R4/overview.html), FHIR History (hl7.org/fhir/R4/history.html)

### 1.2 — Meet the server `[slug: meet-server]` · 7 min · **planned**
- **Objective**: Learner can discover any FHIR server's capabilities with one request.
- **Intuition**: "Before you wire into a new system, ask it what it can do." Every FHIR server exposes `/metadata`.
- **Key concepts**: `CapabilityStatement`, `fhirVersion`, `rest[0].resource[]`, `security.service`, supported interactions.
- **Hands-on**: `GET /metadata`; JSONPath out the list of supported resource types; `$.rest[0].resource[*].type`.
- **Common mistakes**: Assuming the server supports what the spec defines (it rarely supports all 150 resources).
- **Further reading**: CapabilityStatement (hl7.org/fhir/R4/capabilitystatement.html), HAPI public server metadata

### 1.3 — Your first Patient `[slug: first-patient]` · 10 min · **ready**
- **Objective**: Learner creates, reads, and searches for a Patient they own.
- **Intuition**: A Patient is just JSON. Every FHIR server in the world accepts this exact shape.
- **Key concepts**: `resourceType`, `id` (server-assigned on POST), `meta` (server-managed), `text.div` (auto-generated narrative), `meta.tag` for learner scoping, search by `_tag`.
- **Hands-on**: POST `/Patient`; GET `/Patient/{id}`; GET `/Patient?_tag=...|{UID}`.
- **Common mistakes**: POSTing to `/Patient/{id}` (should be `/Patient`); forgetting the body matches the URL resourceType; expecting the client to assign the id.
- **Further reading**: Patient resource (hl7.org/fhir/R4/patient.html), FHIR RESTful API (hl7.org/fhir/R4/http.html)

---

## Chapter 2 — The Clinical Core

**Tagline:** The handful of resources that cover 80% of real clinical workflows.

### 2.1 — Observation, the universal measurement `[slug: observation]` · 12 min · **planned**
- **Objective**: Learner records vital signs and lab results as `Observation`s linked to a Patient.
- **Intuition**: Body temperature, blood pressure, hemoglobin, oxygen saturation, pregnancy test — all one resource. The variety lives in `code` and `value[x]`.
- **Key concepts**: `status`, `category` (vital-signs / laboratory / etc.), `code` + `system` (LOINC), `subject.reference`, `value[x]` polymorphism (`valueQuantity`, `valueString`, `valueCodeableConcept`), `effectiveDateTime`, `component` (for multi-part obs like BP).
- **Hands-on**:
  - POST a body-temperature Observation linked to the learner's Patient
  - POST a blood-pressure Observation using `component` (systolic + diastolic)
  - GET `/Observation?subject=Patient/{ID}`
- **Common mistakes**: Confusing `code` (what was measured) with `category` (what family of measurement); forgetting UCUM units; sending a value in the wrong `value[x]` variant.
- **Further reading**: Observation (hl7.org/fhir/R4/observation.html), Vital Signs profile (hl7.org/fhir/R4/observation-vitalsigns.html)

### 2.2 — Encounter, the visit that ties things together `[slug: encounter]` · 10 min · **planned**
- **Objective**: Learner creates an Encounter and links Observations, Conditions, and Procedures to it.
- **Intuition**: Everything clinical happens *inside a visit*. An Encounter is the bag that holds the day's events.
- **Key concepts**: `status` lifecycle, `class` (ambulatory, inpatient, emergency), `subject`, `participant`, `period`, `diagnosis`, `location`, linking downstream resources via their `encounter` field.
- **Hands-on**: POST Encounter → POST an Observation with `encounter.reference` → `GET /Observation?encounter=Encounter/{ID}`.
- **Common mistakes**: Confusing Encounter with EpisodeOfCare (longer unit); forgetting to close an Encounter (status `finished`).
- **Further reading**: Encounter (hl7.org/fhir/R4/encounter.html)

### 2.3 — Condition, the diagnosis `[slug: condition]` · 8 min · **planned**
- **Objective**: Learner records diagnoses with clinical and verification status.
- **Intuition**: A diagnosis isn't a boolean. It has a lifecycle (suspected → confirmed → resolved) and a clinical status (active, resolved, recurrence).
- **Key concepts**: `code` (SNOMED CT or ICD-10), `clinicalStatus`, `verificationStatus`, `severity`, `onsetDateTime`, `subject`, `encounter`.
- **Hands-on**: POST a Condition with SNOMED code 38341003 (essential hypertension); search Conditions for a Patient.
- **Common mistakes**: Mixing up `clinicalStatus` and `verificationStatus`; using a free-text diagnosis without a code.
- **Further reading**: Condition (hl7.org/fhir/R4/condition.html)

### 2.4 — Practitioner & PractitionerRole `[slug: practitioner]` · 8 min · **planned**
- **Objective**: Learner models who did what, with professional context.
- **Intuition**: `Practitioner` is the human. `PractitionerRole` is "Dr. Shah, cardiology, at this hospital, available Tue-Thu."
- **Key concepts**: Why these are two resources; `practitioner.reference` from PractitionerRole; `qualification`; `telecom`, `address`.
- **Hands-on**: POST a Practitioner → POST a PractitionerRole referencing them → use that Practitioner in an Encounter's `participant`.
- **Common mistakes**: Putting role-specific info (specialty, location) on `Practitioner` instead of `PractitionerRole`.
- **Further reading**: Practitioner (hl7.org/fhir/R4/practitioner.html), PractitionerRole (hl7.org/fhir/R4/practitionerrole.html)

### 2.5 — Organization & Location `[slug: organization-location]` · 7 min · **planned**
- **Objective**: Learner models hospitals, departments, clinics, rooms.
- **Intuition**: The physical and legal context around care. Hospitals have departments, departments have wards, wards have rooms.
- **Key concepts**: `Organization.partOf` (hierarchy), `Location.managingOrganization`, `Location.physicalType` (building, room, bed), using Location in Encounter.
- **Hands-on**: POST an Organization → POST a Location → link it on an Encounter.
- **Common mistakes**: Using Organization for a specific department without `partOf`; confusing Location with HealthcareService.
- **Further reading**: Organization (hl7.org/fhir/R4/organization.html), Location (hl7.org/fhir/R4/location.html)

---

## Chapter 3 — The Glue

**Tagline:** How resources talk to each other, and how you find them.

### 3.1 — References: the hyperlinks of healthcare `[slug: references]` · 9 min · **planned**
- **Objective**: Learner understands every kind of FHIR reference and when to use each.
- **Intuition**: FHIR doesn't embed — it links. One choice that gives you deduplication, consistency, and update-in-one-place.
- **Key concepts**: Relative references (`Patient/123`), absolute references (full URL), `urn:uuid:` for Bundle-internal refs, logical references (`identifier` without a URL), `_type` on Reference, versioned references (`Patient/123/_history/5`).
- **Hands-on**: Create a Patient, a Practitioner, and an Encounter that references both.
- **Common mistakes**: Hard-coding absolute URLs; forgetting `_type` when the reference is ambiguous; using `urn:uuid` outside a Bundle.
- **Further reading**: References and Versions (hl7.org/fhir/R4/references.html), Bundle (hl7.org/fhir/R4/bundle.html)

### 3.2 — Search: the REST you already know `[slug: search]` · 12 min · **planned**
- **Objective**: Learner composes search queries with filters, prefixes, modifiers, and sorting.
- **Intuition**: It's URL query params — you know the syntax. The vocabulary is what's new.
- **Key concepts**: Search parameter types (token, string, date, reference, quantity, uri), prefixes (`gt`, `lt`, `ge`, `le`, `ap`, `ne`), modifiers (`:exact`, `:contains`, `:missing`, `:not`), `_sort`, `_count`, `_summary`, chaining (`?subject.name=…`), reverse chaining (`_has:…`).
- **Hands-on**: Build increasingly complex searches — "all Observations on this Patient in the last week with temperature > 38°C"; chain from Observation back to Patient.
- **Common mistakes**: URL-encoding; thinking `gt2024` means "greater than year 2024"; confusing `_sort=-date` (descending) with `_sort=date`.
- **Further reading**: Search (hl7.org/fhir/R4/search.html), Search Parameters Registry (hl7.org/fhir/R4/searchparameter-registry.html)

### 3.3 — Bundles and transactions `[slug: bundles]` · 11 min · **planned**
- **Objective**: Learner creates multi-resource atomic writes and understands Bundle types.
- **Intuition**: Sometimes you need to create a Patient and three Observations as one atomic thing — all succeed or none do. That's a transaction Bundle.
- **Key concepts**: Bundle `type` (document, message, transaction, batch, searchset, history, collection), transaction vs. batch semantics, `urn:uuid` intra-bundle refs, Bundle as search result envelope, `entry.response.status`.
- **Hands-on**: POST a transaction Bundle creating a Patient and two Observations. Watch the server resolve the `urn:uuid` references. Then intentionally break one entry and watch the whole thing roll back.
- **Common mistakes**: Mixing up transaction and batch; forgetting `entry.request`; cross-referencing resources outside the bundle with the wrong format.
- **Further reading**: Bundle (hl7.org/fhir/R4/bundle.html), Transactions (hl7.org/fhir/R4/http.html#transaction)

### 3.4 — _include and _revinclude `[slug: includes]` · 9 min · **planned**
- **Objective**: Learner returns a resource plus everything it references (or references it) in one roundtrip.
- **Intuition**: "Give me this Encounter *and all its Observations and the Patient it belongs to*" — one GET, one Bundle.
- **Key concepts**: `_include` (follow references outward), `_revinclude` (find resources that point *back*), `_include:iterate`, performance implications.
- **Hands-on**: Search a Patient and include all their Observations in the response Bundle.
- **Common mistakes**: Forgetting that `_include` returns a Bundle, not just a resource; over-including and paginating badly.
- **Further reading**: Searching with _include (hl7.org/fhir/R4/search.html#include)

---

## Chapter 4 — Codes & Vocabulary

**Tagline:** How FHIR agrees with other FHIR, worldwide, on what words mean.

### 4.1 — CodeableConcept: the pattern everywhere `[slug: codeable-concept]` · 9 min · **planned**
- **Objective**: Learner fluently reads and writes `CodeableConcept`s.
- **Intuition**: Every clinical field that *could* be coded (diagnosis, body site, medication form) uses the same shape: an array of `coding[]` + a human-readable `text`. Multiple codings let one concept carry LOINC + SNOMED + ICD simultaneously.
- **Key concepts**: `coding.system` + `coding.code` + `coding.display`, why `text` exists even when you have codes, `userSelected`.
- **Hands-on**: Build an Observation.code with two parallel codings (LOINC + SNOMED).
- **Common mistakes**: Omitting `system` (code is meaningless without it); relying on `display` to match (don't — it's a hint, not the source of truth).
- **Further reading**: Data Types: CodeableConcept (hl7.org/fhir/R4/datatypes.html#CodeableConcept)

### 4.2 — LOINC, SNOMED, UCUM, ICD — the vocabularies `[slug: terminologies]` · 10 min · **planned**
- **Objective**: Learner knows which code system to reach for and how to find codes.
- **Intuition**: LOINC = lab/measurement codes. SNOMED = clinical concepts (diagnoses, procedures, anatomy). UCUM = units of measure. ICD-10 = billing/epidemiology. Each has a URL that identifies it everywhere.
- **Key concepts**: System URLs (`http://loinc.org`, `http://snomed.info/sct`, `http://unitsofmeasure.org`, `http://hl7.org/fhir/sid/icd-10`), how to look codes up, when to use each.
- **Hands-on**: Use the Console to hit `$lookup` on the terminology server for a LOINC code; find a SNOMED concept via `$expand`.
- **Common mistakes**: Making up codes; using a US-only ICD-10-CM code when ICD-10 is enough.
- **Further reading**: LOINC (loinc.org), SNOMED International (snomed.org), UCUM (unitsofmeasure.org), FHIR Terminology (hl7.org/fhir/R4/terminologies.html)

### 4.3 — ValueSets & $expand `[slug: valuesets]` · 9 min · **planned**
- **Objective**: Learner understands how FHIR constrains "the allowed codes" for a given field.
- **Intuition**: A `ValueSet` is a curated list of codes drawn from one or more `CodeSystem`s. Fields in FHIR bind to ValueSets, not raw code systems, so implementers can tighten/loosen.
- **Key concepts**: `CodeSystem` vs. `ValueSet`, binding strengths (`required`, `extensible`, `preferred`, `example`), `$expand`, `$validate-code`.
- **Hands-on**: `$expand` a small ValueSet; try `$validate-code` with a valid and invalid code.
- **Common mistakes**: Thinking a required binding means the server will enforce it (depends on server); confusing CodeSystem with ValueSet.
- **Further reading**: Terminology Service (hl7.org/fhir/R4/terminology-service.html)

---

## Chapter 5 — Correctness

**Tagline:** How to not corrupt data and how to prove your resource is right.

### 5.1 — Versioning, history, and safe updates `[slug: versioning]` · 10 min · **planned**
- **Objective**: Learner updates resources without clobbering concurrent changes.
- **Intuition**: Two people editing the same chart at once is a real scenario. FHIR's versioning + `If-Match` give you optimistic concurrency.
- **Key concepts**: `meta.versionId`, `_history`, versioned reads (`/_history/5`), `If-Match` header, ETag, conflict (409) vs. 412, delete semantics.
- **Hands-on**: Read a Patient, note its versionId, update with `If-Match`, then try to update again with the stale version and watch it fail → re-read and retry.
- **Common mistakes**: Ignoring versions and silently overwriting; thinking `If-None-Match` applies to updates.
- **Further reading**: HTTP Concurrency (hl7.org/fhir/R4/http.html#concurrency)

### 5.2 — Validation and OperationOutcome `[slug: validation]` · 9 min · **planned**
- **Objective**: Learner validates resources explicitly and reads error responses fluently.
- **Intuition**: Don't guess if a resource is valid — ask the server. `$validate` runs the full check without committing.
- **Key concepts**: `$validate`, `OperationOutcome` structure, `issue.severity`, `issue.code`, `issue.location`, FHIRPath expressions.
- **Hands-on**: POST an invalid Observation to `$validate`; interpret the OperationOutcome; fix the body; validate again.
- **Common mistakes**: Treating all validation failures as blocking (some are warnings); ignoring `location` and `expression`.
- **Further reading**: $validate (hl7.org/fhir/R4/resource-operation-validate.html), OperationOutcome (hl7.org/fhir/R4/operationoutcome.html)

### 5.3 — Profiles and extensions `[slug: profiles]` · 11 min · **planned**
- **Objective**: Learner understands how to constrain FHIR to their use case without breaking interop.
- **Intuition**: Base FHIR is deliberately loose — it has to work for everyone. Your clinic has stricter rules ("every Patient must have an MRN"). You *profile* FHIR to say so. When base FHIR doesn't have a field you need, you *extend* it.
- **Key concepts**: `StructureDefinition`, `meta.profile`, slicing, discriminators, when to extend vs. profile, extension URL conventions, modifierExtension.
- **Hands-on**: POST a Patient with `meta.profile` claiming a US Core profile; add a simple extension (`us-core-race`); validate.
- **Common mistakes**: Extending for data that already fits a base field; profiling things that'll change (brittle).
- **Further reading**: Profiling (hl7.org/fhir/R4/profiling.html), US Core (hl7.org/fhir/us/core/), Extensibility (hl7.org/fhir/R4/extensibility.html)

---

## Chapter 6 — Real-world integration

**Tagline:** Launching apps inside an EHR, reacting to changes, exporting populations.

### 6.1 — SMART on FHIR `[slug: smart]` · 14 min · **planned**
- **Objective**: Learner launches an app inside an EHR with OAuth-scoped access to a Patient's chart.
- **Intuition**: An EHR has the patient context, your app wants access. SMART is OAuth2 wrapped in FHIR conventions — the EHR says "here's a token good for Patient 123 with these scopes."
- **Key concepts**: Launch sequence (standalone vs. EHR launch), scopes (`patient/*.read`, `openid`, `fhirUser`), `launch` parameter, `.well-known/smart-configuration`, token endpoint, launch context (`patient`, `encounter`).
- **Hands-on**: Walk through SMART Launcher (launch.smarthealthit.org) — not against HAPI since it's unauth'd, but we show the flow step by step with the live sandbox.
- **Common mistakes**: Requesting broader scopes than needed; misunderstanding `openid` vs. `fhirUser`; forgetting to refresh.
- **Further reading**: SMART App Launch Framework (hl7.org/fhir/smart-app-launch/), launch.smarthealthit.org

### 6.2 — Subscriptions `[slug: subscriptions]` · 10 min · **planned**
- **Objective**: Learner sets up a real-time notification when matching resources change.
- **Intuition**: Poll less, react more. "Tell me when a new lab result arrives for any of my patients."
- **Key concepts**: R4 `Subscription` resource (REST hooks, websockets), criteria syntax, R5 topic-based subscriptions (`SubscriptionTopic`), handshake flow, security.
- **Hands-on**: Create a Subscription against public HAPI with a webhook endpoint (walkthrough; we can't receive webhooks from a static site, so we demonstrate via a public webhook tester like webhook.site).
- **Common mistakes**: Over-broad criteria (notification storm); forgetting to acknowledge the handshake.
- **Further reading**: Subscription (hl7.org/fhir/R4/subscription.html), R5 Subscriptions (build.fhir.org/subscription.html)

### 6.3 — Bulk Data `[slug: bulk-data]` · 11 min · **planned**
- **Objective**: Learner exports population-scale data asynchronously.
- **Intuition**: You can't `GET /Patient` and page through a million patients. Bulk Data is "I'll kick off a job, come back for NDJSON files when ready."
- **Key concepts**: `$export` on `Patient`, `Group`, or whole system; kickoff → polling → file URLs → NDJSON; `_type`, `_since` parameters; SMART Backend Services auth; `_outputFormat`.
- **Hands-on**: Walk through kickoff on a Bulk-enabled public sandbox (bulk-data.smarthealthit.org); poll a job; download and preview an NDJSON file.
- **Common mistakes**: Exporting more `_type`s than needed (huge); forgetting NDJSON isn't a Bundle.
- **Further reading**: Bulk Data IG (hl7.org/fhir/uv/bulkdata/)

---

## What this course deliberately does NOT cover

- CDS Hooks — big topic, better as a separate course.
- Mapping from HL7v2 → FHIR — operational concern, not introductory.
- FHIRPath beyond what Observation and $validate require — covered in passing.
- Specific national IGs (US Core, UK Core, IPS) beyond a nod in Profiles lesson.
- Writing a FHIR server from scratch — this is a client-side course.
- Mobile SDKs and client libraries (dozens exist; pick one when you need to).

## Dependency graph (lesson → prerequisites)

```
1.1 why-fhir           →  (none)
1.2 meet-server        →  1.1
1.3 first-patient      →  1.2
2.1 observation        →  1.3
2.2 encounter          →  2.1
2.3 condition          →  2.2
2.4 practitioner       →  2.2
2.5 organization-location → 2.4
3.1 references         →  2.2
3.2 search             →  2.1
3.3 bundles            →  3.1, 3.2
3.4 includes           →  3.2, 3.3
4.1 codeable-concept   →  2.1
4.2 terminologies      →  4.1
4.3 valuesets          →  4.2
5.1 versioning         →  1.3
5.2 validation         →  2.1
5.3 profiles           →  5.2, 4.3
6.1 smart              →  1.2
6.2 subscriptions      →  3.2
6.3 bulk-data          →  3.2
```

## Lesson-template skeleton

Every lesson follows this shape so writing is boring and the learner's rhythm is predictable:

```
<LessonHeader />

## The one-line pain / scenario
Short clinical story.

## Anatomy
Prose with inline code callouts.

## Hands-on: {step 1 name}
<HttpRunner />

## Hands-on: {step 2 name}  (if needed)
<HttpRunner />

## Common mistakes
- Mistake 1 → what the server returns → what to do.
- Mistake 2 → ...

## What just happened
Bullet recap.

## Further reading
<FurtherReading links={[...]} />

<LessonFooter />
```

## Writing status at a glance

| Chapter | Lessons | Ready | Planned |
|---|---|---|---|
| 1. Foundations | 3 | 2 | 1 |
| 2. Clinical Core | 5 | 0 | 5 |
| 3. The Glue | 4 | 0 | 4 |
| 4. Codes & Vocabulary | 3 | 0 | 3 |
| 5. Correctness | 3 | 0 | 3 |
| 6. Real-world Integration | 3 | 0 | 3 |
| **Total** | **21** | **2** | **19** |

> Wait — the header said 20. Let me recount: Ch1=3, Ch2=5, Ch3=4, Ch4=3, Ch5=3, Ch6=3 → **21**.
> We let the number float rather than forcing a round figure; `Organization & Location` could be absorbed into Encounter if we need to trim.

## Open design questions (not yet decided)

1. **Should 2.5 (Organization & Location) be its own lesson or merged into Encounter?** Current lean: keep separate, because it unlocks healthcare directories later. Open to collapse.
2. **Where does OperationOutcome introduction land?** Right now it's its own lesson in Ch5. But learners encounter OOs from Lesson 1.3 onwards (our `Diagnose` panel shows them). Consider a short early sidebar.
3. **SMART hands-on**: we can't do a real OAuth flow from a static site. Live-walkthrough via launch.smarthealthit.org is the compromise. Is that enough?
4. **Should we include a "FHIR vs. v2 vs. CDA" positioning lesson somewhere?** Currently buried in 1.1. Could be an appendix.
5. **An appendix of "resource reference card"** — a one-pager with the 15 most common resources and their key fields. Low effort, high value as a shareable artifact.

---

## Changelog

- v0.1 — Initial design (this document).
