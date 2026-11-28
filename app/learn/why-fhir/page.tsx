import type { Metadata } from "next";
import LessonHeader from "@/components/LessonHeader";
import LessonFooter from "@/components/LessonFooter";

export const metadata: Metadata = {
  title: "Why FHIR exists",
  description:
    "Before FHIR there was HL7v2 — pipe-delimited messages every vendor interpreted differently. Feel the pain, then feel the relief.",
};

export default function Page() {
  return (
    <>
      <LessonHeader slug="why-fhir" />

      <div className="prose-lesson max-w-[70ch]">
        <h2>The pain, in one line</h2>
        <p>
          Before FHIR, when a hospital in Bangalore wanted to send a lab result to a
          clinic across town, both systems had to agree on a format that looked like this:
        </p>

        <pre className="bg-[var(--code-bg)] text-[var(--code-fg)] rounded-lg p-4 overflow-auto text-[12.5px] leading-6">
{`MSH|^~\\&|LAB|CENTRAL|EMR|CLINIC|20240115||ORU^R01|842|P|2.5
PID|1||893082^^^MRN||SINGHAI^ASHUTOSH||19980512|M
OBR|1|||8310-5^BODY TEMPERATURE^LN
OBX|1|NM|8310-5^BODY TEMPERATURE^LN||38.6|Cel|36-37.5|H|||F`}
        </pre>

        <p>
          That is HL7 version 2. Pipe-delimited. Caret-subdelimited.
          Position-dependent. Readable only if you have the spec open on another
          monitor and plenty of coffee. And here&apos;s the kicker: every vendor
          interpreted the spec slightly differently. &quot;Interoperable&quot; in theory.
          A career of bespoke integrations in practice.
        </p>

        <h2>The shape of the relief</h2>
        <p>
          FHIR (Fast Healthcare Interoperability Resources, pronounced{" "}
          <em>fire</em>) looked at HL7v2, looked at how the rest of the internet had
          evolved — JSON, REST, OAuth — and said:{" "}
          <em>let&apos;s model healthcare as resources, and move them over HTTP like
          every other modern system.</em>
        </p>
        <p>The same lab result in FHIR:</p>

        <pre className="bg-[var(--code-bg)] text-[var(--code-fg)] rounded-lg p-4 overflow-auto text-[12.5px] leading-6">
{`POST /Observation
Content-Type: application/fhir+json

{
  "resourceType": "Observation",
  "status": "final",
  "code": {
    "coding": [{ "system": "http://loinc.org", "code": "8310-5", "display": "Body temperature" }]
  },
  "subject": { "reference": "Patient/893082" },
  "valueQuantity": { "value": 38.6, "unit": "Cel", "system": "http://unitsofmeasure.org" }
}`}
        </pre>

        <p>
          Same information. Explicit field names. Standard codes referenced by URL.
          A real HTTP verb on a real resource URL. If you&apos;ve ever used a REST
          API, you already know 80% of FHIR.
        </p>

        <h2>Three ideas that make FHIR click</h2>

        <h3>1. Everything is a resource</h3>
        <p>
          A patient is a <code>Patient</code>. A visit is an <code>Encounter</code>.
          A blood-pressure reading is an <code>Observation</code>. A prescription is
          a <code>MedicationRequest</code>. There are about 150 resource types —
          but you&apos;ll use ~15 for 80% of real work. Each has a well-known JSON
          shape and lives at <code>/ResourceType/{"{id}"}</code>.
        </p>

        <h3>2. Resources point at each other with URLs</h3>
        <p>
          FHIR doesn&apos;t embed one resource inside another. It <em>links</em>.
          An <code>Observation</code> doesn&apos;t include the patient&apos;s name
          and birthday — it holds a <code>subject.reference</code> like{" "}
          <code>&quot;Patient/893082&quot;</code>. That one choice gives you
          deduplication, consistency, and the ability to update a patient&apos;s
          record once and have every observation of theirs automatically reflect it.
        </p>

        <h3>3. Codes come from real vocabularies</h3>
        <p>
          FHIR refuses to invent its own clinical codes. &quot;Body temperature&quot; is
          <code> LOINC 8310-5</code>. &quot;Hypertension&quot; is{" "}
          <code>SNOMED 38341003</code>. &quot;Cel&quot; (Celsius) is{" "}
          <code>UCUM Cel</code>. Each code carries its source{" "}
          <code>system</code> URL alongside it — so a computer in Bangalore and one
          in Boston agree on what you mean, even if their software stacks share
          zero code.
        </p>

        <blockquote>
          If you take away one thing from this lesson: FHIR is REST + JSON +
          standard vocabularies, applied to healthcare.
        </blockquote>

        <h2>What you&apos;ll do next</h2>
        <p>
          In the next lesson you&apos;ll create your very first FHIR resource —
          a real <code>Patient</code> — against the public HAPI sandbox. You&apos;ll
          watch the request fly, read it back, and poke at the response with a
          JSONPath explorer. No setup. Just click Run.
        </p>
      </div>

      <LessonFooter slug="why-fhir" />
    </>
  );
}
