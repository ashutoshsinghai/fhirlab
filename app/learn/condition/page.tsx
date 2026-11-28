import type { Metadata } from "next";
import LessonHeader from "@/components/LessonHeader";
import LessonFooter from "@/components/LessonFooter";
import HttpRunner from "@/components/HttpRunner";

export const metadata: Metadata = {
  title: "Condition — the diagnosis",
  description:
    "Problems, diagnoses, and health concerns in FHIR. Create a Condition on the HAPI sandbox, learn the two orthogonal status axes, and see how a diagnosis gets resolved.",
};

export default function Page() {
  return (
    <>
      <LessonHeader slug="condition" />

      <div className="prose-lesson">
        <h2>What&apos;s wrong — or was wrong — with this patient?</h2>
        <p>
          That&apos;s the question <code>Condition</code> answers. Hypertension.
          Type 2 diabetes. A broken wrist from last October. Post-operative
          atrial fibrillation that resolved by discharge. Anything that belongs
          on a problem list, a discharge summary, or an insurance claim as a
          diagnosis — this is the resource.
        </p>
        <p>
          A natural question: haven&apos;t we already done this with{" "}
          <code>Observation</code>? No — and the distinction matters. An
          Observation is a <em>measurement</em>: a thermometer said 38.6°C, a
          lab said the glucose was 11.2 mmol/L. A Condition is a{" "}
          <em>judgment</em>: a clinician looked at those measurements, plus the
          history, plus the exam, and concluded &quot;this person has
          diabetes.&quot; Data vs assessment. FHIR separates them on purpose.
        </p>

        <h2>Anatomy of a Condition</h2>
        <ul>
          <li>
            <code>subject</code> — the only strictly required field. A
            reference, almost always to a <code>Patient</code>. A Condition
            without a subject is meaningless.
          </li>
          <li>
            <code>clinicalStatus</code> — is this condition currently going on?{" "}
            <code>active</code>, <code>recurrence</code>, <code>relapse</code>,{" "}
            <code>inactive</code>, <code>remission</code>, <code>resolved</code>.
          </li>
          <li>
            <code>verificationStatus</code> — how sure are we that it&apos;s
            real? <code>unconfirmed</code>, <code>provisional</code>,{" "}
            <code>differential</code>, <code>confirmed</code>, <code>refuted</code>,{" "}
            <code>entered-in-error</code>.
          </li>
          <li>
            <code>code</code> — what the condition actually <em>is</em>. A
            CodeableConcept, usually SNOMED CT or ICD-10.
          </li>
          <li>
            <code>category</code> — how it&apos;s being tracked:{" "}
            <code>problem-list-item</code> (an ongoing problem) or{" "}
            <code>encounter-diagnosis</code> (the reason for one specific visit).
          </li>
          <li>
            <code>onset[x]</code> and <code>abatement[x]</code> — when it began
            and when it ended. Polymorphic: <code>onsetDateTime</code>,{" "}
            <code>onsetAge</code>, <code>onsetPeriod</code>, or just a{" "}
            <code>onsetString</code> like &quot;in childhood.&quot;
          </li>
        </ul>

        <h3>Why two status fields?</h3>
        <p>
          This trips everyone up the first time. Clinicians distinguish two
          independent things: <em>are we sure of the diagnosis</em>, and{" "}
          <em>is it currently happening</em>. A patient can have{" "}
          <code>verificationStatus: confirmed</code> hypertension that&apos;s
          now <code>clinicalStatus: inactive</code> because medication is
          keeping it under control. A patient can have{" "}
          <code>verificationStatus: provisional</code> pneumonia that&apos;s
          very much <code>clinicalStatus: active</code> while we wait for the
          chest X-ray. Collapsing them into one field would lose information
          every clinician needs.
        </p>

        <h2>1 · Create a Condition</h2>
        <p>
          Press <strong>Run</strong>. You&apos;re recording that this patient
          has confirmed, active hypertension, tracked as an ongoing problem.
          The <code>code</code> is SNOMED CT <code>38341003</code> — the
          universal code for &quot;Hypertensive disorder.&quot; The{" "}
          <code>subject</code> points at <code>Patient/example</code>; swap in
          an <code>id</code> from the first lesson if you kept one.
        </p>

        <HttpRunner
          title="POST /Condition"
          description="Create a Condition for hypertension. Edit the code, the status, the onset — anything — and press Run again."
          method="POST"
          path="/Condition"
          linkedType="Condition"
          initialBody={{
            resourceType: "Condition",
            identifier: [
              { system: "https://fhirlab.netlify.app/learner", value: "{UID}" },
            ],
            clinicalStatus: {
              coding: [
                {
                  system:
                    "http://terminology.hl7.org/CodeSystem/condition-clinical",
                  code: "active",
                  display: "Active",
                },
              ],
            },
            verificationStatus: {
              coding: [
                {
                  system:
                    "http://terminology.hl7.org/CodeSystem/condition-ver-status",
                  code: "confirmed",
                  display: "Confirmed",
                },
              ],
            },
            category: [
              {
                coding: [
                  {
                    system:
                      "http://terminology.hl7.org/CodeSystem/condition-category",
                    code: "problem-list-item",
                    display: "Problem List Item",
                  },
                ],
              },
            ],
            code: {
              coding: [
                {
                  system: "http://snomed.info/sct",
                  code: "38341003",
                  display: "Hypertensive disorder",
                },
              ],
              text: "Hypertension",
            },
            subject: { reference: "Patient/example" },
            onsetDateTime: "2024-03-14",
            recordedDate: "2026-11-28",
          }}
        />

        <blockquote>
          In the <strong>JSONPath</strong> tab, try{" "}
          <code>$.clinicalStatus.coding[0].code</code> and{" "}
          <code>$.code.coding[0].display</code>. Those two paths, combined,
          express the entire clinical intent of the resource.
        </blockquote>

        <h2>2 · Read it back</h2>
        <p>
          The <code>id</code> from the response above auto-fills below. Press
          Run to fetch the same Condition back by its canonical URL.
        </p>

        <HttpRunner
          title="GET /Condition/{id}"
          description="Fetch the Condition you just created. The id auto-fills from the POST above."
          method="GET"
          path="/Condition/{ID}"
          autoStampUser={false}
          linkedType="Condition"
        />

        <h2>3 · A resolved condition</h2>
        <p>
          Conditions have a lifecycle. A sprained ankle heals. A chest
          infection clears. Even a chronic condition can enter remission. When
          that happens you don&apos;t delete the Condition — you update its
          status and fill in <code>abatementDateTime</code>. Here&apos;s what
          the same resource looks like after the clinician marks it resolved:
        </p>

        <pre><code>{`{
  "resourceType": "Condition",
  "clinicalStatus": {
    "coding": [{
      "system": "http://terminology.hl7.org/CodeSystem/condition-clinical",
      "code": "resolved",
      "display": "Resolved"
    }]
  },
  "verificationStatus": {
    "coding": [{
      "system": "http://terminology.hl7.org/CodeSystem/condition-ver-status",
      "code": "confirmed",
      "display": "Confirmed"
    }]
  },
  "code": {
    "coding": [{
      "system": "http://snomed.info/sct",
      "code": "38341003",
      "display": "Hypertensive disorder"
    }]
  },
  "subject": { "reference": "Patient/example" },
  "onsetDateTime": "2024-03-14",
  "abatementDateTime": "2026-09-02"
}`}</code></pre>

        <p>
          Same code, same subject — only the status flipped and{" "}
          <code>abatementDateTime</code> appeared. A clean audit trail of a
          clinical story, start to finish, in one JSON document.
        </p>

        <h2>4 · Find all your Conditions</h2>
        <p>
          Same learner-tag trick as the earlier lessons. Every Condition you
          POST through the course gets stamped so you can fish them back out of
          the shared sandbox.
        </p>

        <HttpRunner
          title="GET /Condition?_tag=...|{YOUR_UID}"
          description="Every Condition you've created in this lesson, newest first."
          method="GET"
          path="/Condition?_tag=https://fhirlab.netlify.app/user|{UID}&_sort=-_lastUpdated&_count=10"
          pathUsesUid
          autoStampUser={false}
        />

        <p>
          Try <code>$.entry[*].resource.code.coding[0].display</code> in the
          JSONPath tab for a quick list of diagnoses, or{" "}
          <code>$.entry[*].resource.clinicalStatus.coding[0].code</code> to see
          which are still active.
        </p>

        <h2>What just happened</h2>
        <ul>
          <li>
            You recorded a clinical <em>judgment</em>, not a measurement — the
            difference between <code>Condition</code> and <code>Observation</code>.
          </li>
          <li>
            You used two orthogonal status fields —{" "}
            <code>clinicalStatus</code> and <code>verificationStatus</code> —
            because real clinicians need to separate &quot;is it happening&quot;
            from &quot;are we sure.&quot;
          </li>
          <li>
            You cited SNOMED CT for the diagnosis and the HL7 terminology
            server for the status codes. That URL-first vocabulary discipline
            is how FHIR keeps a problem list portable across continents.
          </li>
        </ul>

        <p>
          Up next: <code>Practitioner</code>. Someone had to make the judgment
          you just recorded — and in a real system, who made it matters for
          audit, billing, and liability. We&apos;ll meet the resource that
          names the clinician behind every entry so far.
        </p>
      </div>

      <LessonFooter slug="condition" />
    </>
  );
}
