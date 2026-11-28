# fhirlab

> The intuitive, hands-on FHIR R4 course — free, no signup, runs in your browser against the public HAPI sandbox.

🔗 **Live site:** https://fhirlab.netlify.app

HL7 FHIR is the modern standard for healthcare interoperability, but most learning resources are written as a *reference*, not a *teacher*. This project walks learners chapter-by-chapter through FHIR with:

- **Intuition first** — every resource begins with a clinical story.
- **A real sandbox on every page** — wired to [hapi.fhir.org](https://hapi.fhir.org/).
- **Inline live HTTP** — `POST`, `GET`, and search right inside the lesson, with a JSON tree viewer and a live JSONPath evaluator over every response.
- **Your own tagged corner** of the shared sandbox — an anonymous ID (stored redundantly across localStorage + IndexedDB + cookie) stamps every resource you create so you can always find your way back.

## Curriculum

1. **Foundations** — Why FHIR exists · Your first Patient
2. **Clinical Core** — Observation · Encounter · Condition · Practitioner
3. **The glue** — References · Bundles · Search · Terminologies (LOINC / SNOMED / UCUM)
4. **Where FHIR goes next** — Profiles · SMART on FHIR · Subscriptions · Bulk Data

## Stack

- Next.js 16 (static export)
- Tailwind CSS 4
- CodeMirror 6 (JSON editor)
- jsonpath-plus (live JSONPath evaluation)
- Zustand (progress tracking)
- Deployed on Netlify

## Local development

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## License

MIT
