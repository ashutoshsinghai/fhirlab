import type { Metadata } from "next";
import LessonHeader from "@/components/LessonHeader";
import LessonFooter from "@/components/LessonFooter";
import HttpRunner from "@/components/HttpRunner";

export const metadata: Metadata = {
  title: "Encounter — the visit",
  description:
    "An Encounter is the envelope for a single clinical visit. Create one, read it back, and pull every Observation that happened during it with one search.",
};

export default function Page() {
  return (
    <>
      <LessonHeader slug="encounter" />

      <div className="prose-lesson">
        <h2>One visit, one envelope</h2>
        <p>
          A patient walks into an outpatient clinic on a Tuesday morning. A nurse
          records their temperature and blood pressure. The doctor notes a
          diagnosis of mild hypertension and orders a lipid panel. An hour later
          the patient walks out.
        </p>
        <p>
          That whole episode — the <em>who</em>, <em>where</em>, <em>when</em>,{" "}
          <em>in what status</em>, and everything that came out of it — is one{" "}
          <code>Encounter</code>. The observations, the condition, the procedure
          orders: each is its own FHIR resource, and each points back at the same{" "}
          <code>Encounter</code>. That&apos;s the moment FHIR&apos;s graph-shape
          clicks. The Encounter is the thread; the clinical facts are the beads.
        </p>

        <h2>Anatomy of an Encounter</h2>
        <p>
          Only two fields are required, and both are small:
        </p>
        <ul>
          <li>
            <code>status</code> — where this visit sits in its lifecycle. The
            state machine is{" "}
            <code>planned → arrived → in-progress → finished</code>, with{" "}
            <code>cancelled</code> as the escape hatch at any point (plus a few
            less-common states like <code>triaged</code>,{" "}
            <code>onleave</code>, and <code>entered-in-error</code>).
          </li>
          <li>
            <code>class</code> — the <em>kind</em> of visit. Coded against{" "}
            <code>http://terminology.hl7.org/CodeSystem/v3-ActCode</code>:{" "}
            <code>AMB</code> (ambulatory / outpatient), <code>IMP</code>{" "}
            (inpatient), <code>EMER</code> (emergency), <code>HH</code> (home
            health), <code>VR</code> (virtual).
          </li>
        </ul>
        <p>
          Everything else is optional but almost always present in real data:
        </p>
        <ul>
          <li>
            <code>subject</code> — who the visit is for. A reference to a{" "}
            <code>Patient</code>.
          </li>
          <li>
            <code>period</code> — <code>start</code> and <code>end</code>{" "}
            timestamps for the visit.
          </li>
          <li>
            <code>participant</code> — the clinicians involved, each a
            reference to a <code>Practitioner</code>.
          </li>
          <li>
            <code>reasonCode</code> — the chief complaint or reason for the
            visit, as a coded concept.
          </li>
          <li>
            <code>serviceProvider</code> — the <code>Organization</code>{" "}
            responsible for the visit (the hospital, the clinic).
          </li>
        </ul>

        <h2>1 · Create an Encounter</h2>
        <p>
          Below is an outpatient visit that has already concluded —{" "}
          <code>status: &quot;finished&quot;</code>, <code>class: AMB</code>. The{" "}
          <code>subject.reference</code> is a literal Patient id you can swap for
          one you created in the last lesson. Press <strong>Run</strong>.
        </p>

        <HttpRunner
          title="POST /Encounter"
          description="Create an outpatient Encounter on the HAPI sandbox. Swap the subject reference for your own Patient id if you have one."
          method="POST"
          path="/Encounter"
          linkedType="Encounter"
          initialBody={{
            resourceType: "Encounter",
            status: "finished",
            class: {
              system: "http://terminology.hl7.org/CodeSystem/v3-ActCode",
              code: "AMB",
              display: "ambulatory",
            },
            identifier: [
              {
                system: "https://fhirlab.netlify.app/learner",
                value: "visit-{UID}",
              },
            ],
            subject: { reference: "Patient/example" },
            period: {
              start: "2026-11-24T09:15:00+05:30",
              end: "2026-11-24T10:05:00+05:30",
            },
            reasonCode: [
              {
                text: "Routine follow-up for hypertension",
              },
            ],
          }}
        />

        <blockquote>
          The server responds with a server-assigned <code>id</code> and a{" "}
          <code>meta.versionId</code>. Note it down — the next two runners will
          auto-fill it.
        </blockquote>

        <h2>2 · Read it back</h2>
        <p>
          Same URL shape as every other FHIR resource:{" "}
          <code>/Encounter/{"{id}"}</code>. The id auto-fills from the Encounter
          you just created.
        </p>

        <HttpRunner
          title="GET /Encounter/{id}"
          description="Fetch the Encounter you just created."
          method="GET"
          path="/Encounter/{ID}"
          autoStampUser={false}
          linkedType="Encounter"
        />

        <h2>3 · Linking an Observation to this Encounter</h2>
        <p>
          Here&apos;s where the graph takes shape. An <code>Observation</code> —
          say, the blood-pressure reading taken during this visit — carries two
          references: one to the patient, and one to the encounter it happened
          in. We&apos;re not going to POST this one (that&apos;s the next
          lesson), but study the shape:
        </p>

        <pre className="bg-[var(--code-bg)] text-[var(--code-fg)] rounded-lg p-4 overflow-auto text-[12.5px] leading-6">
{`{
  "resourceType": "Observation",
  "status": "final",
  "code": {
    "coding": [
      { "system": "http://loinc.org", "code": "8480-6", "display": "Systolic blood pressure" }
    ]
  },
  "subject":   { "reference": "Patient/example" },
  "encounter": { "reference": "Encounter/{id}" },
  "valueQuantity": { "value": 142, "unit": "mmHg", "system": "http://unitsofmeasure.org", "code": "mm[Hg]" }
}`}
        </pre>

        <p>
          That one field — <code>encounter.reference</code> — is the whole
          mechanism. Any resource that happened during a visit (Observations,
          Conditions, Procedures, DiagnosticReports, MedicationAdministrations)
          can point at the Encounter the same way. Different resources, one
          anchor.
        </p>

        <h2>4 · Find everything that happened during one Encounter</h2>
        <p>
          This is the payoff. Because every clinical resource points back at the
          Encounter by reference, you can ask the server:{" "}
          <em>&quot;give me every Observation whose encounter is this one.&quot;</em>{" "}
          One search, one Bundle, every reading from that visit.
        </p>

        <HttpRunner
          title="GET /Observation?encounter=Encounter/{id}"
          description="Search for every Observation linked to this Encounter. Expect an empty Bundle for now — you haven't posted any Observations yet. Come back after the next lesson and try again."
          method="GET"
          path="/Observation?encounter=Encounter/{ID}"
          autoStampUser={false}
          linkedType="Encounter"
        />

        <p>
          You&apos;ll get back a <code>Bundle</code> of type{" "}
          <code>searchset</code> — empty for now, because we haven&apos;t linked
          any Observations yet. After the next lesson, come back and run this
          again. Every vital sign you posted against this Encounter will show
          up here.
        </p>

        <h2>5 · Find all your Encounters</h2>
        <p>
          Same tag trick as last lesson. Every resource you create through this
          course is stamped with your anonymous learner ID, so one search pulls
          back just the Encounters <em>you</em> have created.
        </p>

        <HttpRunner
          title="GET /Encounter?_tag=...|{YOUR_UID}"
          description="Your ten most recent Encounters on the sandbox, newest first."
          method="GET"
          path="/Encounter?_tag=https://fhirlab.netlify.app/user|{UID}&_sort=-_lastUpdated&_count=10"
          pathUsesUid
          autoStampUser={false}
        />

        <h2>What just happened</h2>
        <ul>
          <li>
            You created an <code>Encounter</code> — a FHIR resource whose entire
            job is to be an <em>envelope</em> for a clinical visit.
          </li>
          <li>
            You saw the two required fields (<code>status</code>,{" "}
            <code>class</code>) and the state machine they move through:{" "}
            <code>planned → arrived → in-progress → finished</code>.
          </li>
          <li>
            You saw how an <code>Observation</code> ties itself to a visit with
            a single <code>encounter.reference</code> — the same pattern every
            clinical resource uses.
          </li>
          <li>
            You searched by <code>?encounter=Encounter/{"{id}"}</code> and saw
            how one query can reconstruct everything that happened during a
            single visit.
          </li>
        </ul>

        <p>
          Up next: <code>Observation</code>, up close. Vital signs, labs,
          measurements — one resource for all of them. We&apos;ll POST a few
          against the Encounter you just created, then come back here and watch
          Section 4 light up with real data. After that, the{" "}
          <em>References</em> chapter unpacks exactly what{" "}
          <code>&quot;Encounter/{"{id}"}&quot;</code> means to a FHIR server, and
          why that one string is doing so much work.
        </p>
      </div>

      <LessonFooter slug="encounter" />
    </>
  );
}
