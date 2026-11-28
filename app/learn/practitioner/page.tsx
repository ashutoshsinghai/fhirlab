import type { Metadata } from "next";
import LessonHeader from "@/components/LessonHeader";
import LessonFooter from "@/components/LessonFooter";
import HttpRunner from "@/components/HttpRunner";

export const metadata: Metadata = {
  title: "Practitioner — the clinician",
  description:
    "Every clinical act in FHIR traces back to a person. Create a Practitioner on the HAPI sandbox, read it back, and see how other resources reference the human doing the work.",
};

export default function Page() {
  return (
    <>
      <LessonHeader slug="practitioner" />

      <div className="prose-lesson">
        <h2>Someone did the doing</h2>
        <p>
          Every clinical act in FHIR traces back to a person. The physician who
          ordered the test. The nurse who recorded the vital. The specialist
          who signed off on the diagnosis. <code>Practitioner</code> is how
          FHIR represents <em>that person</em> — the human, not the job title.
        </p>
        <p>
          Worth calling out up front: a <code>Practitioner</code> is strictly
          the human being. The <em>role</em> they play at a particular
          organisation — &quot;cardiologist at Mercy Hospital,&quot;
          &quot;on-call paediatrician for the North clinic&quot; — lives in a
          separate resource called <code>PractitionerRole</code>. One doctor,
          one <code>Practitioner</code>. Three hospitals they consult at,
          three <code>PractitionerRole</code>s. We&apos;ll meet that resource
          later; today is about the person.
        </p>

        <h2>Anatomy of a Practitioner</h2>
        <p>
          Unusually for FHIR, <em>no</em> field is strictly required on a
          Practitioner — a server will accept an empty one. In the real world
          you&apos;ll almost always see:
        </p>
        <ul>
          <li>
            <code>name</code> — an array of <code>HumanName</code> objects,
            exactly the shape you learned on Patient. One <code>use: &quot;official&quot;</code>
            {" "}entry is the norm.
          </li>
          <li>
            <code>identifier</code> — the clinician&apos;s professional IDs:
            NPI in the US (<code>http://hl7.org/fhir/sid/us-npi</code>),
            medical council registration numbers elsewhere, internal hospital
            staff IDs. Each identifier is a <code>system</code> + <code>value</code>
            {" "}pair.
          </li>
          <li>
            <code>telecom</code>, <code>address</code>, <code>gender</code>,
            {" "}<code>birthDate</code> — same primitives as Patient.
          </li>
          <li>
            <code>qualification</code> — credentials. Each entry has a{" "}
            <code>code</code> (what the qualification <em>is</em> — MD, RN,
            PhD), an optional <code>period</code> (when it&apos;s valid), and
            an optional <code>issuer</code> referencing the{" "}
            <code>Organization</code> that granted it.
          </li>
        </ul>

        <h2>1 · Create a Practitioner</h2>
        <p>
          Press <strong>Run</strong>. The body below creates a fictional
          physician — Dr. Gregory House, MD — with one NPI-style identifier
          whose value is your learner UID (so every reader of this lesson gets
          a unique &quot;NPI&quot; and no one steps on anyone else&apos;s
          toes).
        </p>
        <p>
          Notice <code>qualification[0].code.text: &quot;MD&quot;</code>. A
          plain <code>text</code> on a <code>CodeableConcept</code> is valid
          FHIR when you don&apos;t have a formal coding handy — the same
          pattern you saw on Observation.
        </p>

        <HttpRunner
          title="POST /Practitioner"
          description="Create a Practitioner. Change the name, swap the NPI for a local registration ID, add another qualification — then press Run again."
          method="POST"
          path="/Practitioner"
          linkedType="Practitioner"
          initialBody={{
            resourceType: "Practitioner",
            active: true,
            identifier: [
              {
                system: "http://hl7.org/fhir/sid/us-npi",
                value: "{UID}",
              },
            ],
            name: [
              { use: "official", family: "House", given: ["Gregory"], prefix: ["Dr."] },
            ],
            gender: "male",
            birthDate: "1959-06-11",
            telecom: [
              { system: "email", value: "ghouse+{UID}@example.com" },
            ],
            qualification: [
              {
                code: { text: "MD" },
              },
            ],
          }}
        />

        <blockquote>
          Switch the response tab to <strong>JSONPath</strong> and try{" "}
          <code>$.identifier[0].value</code> — that&apos;s your UID sitting in
          a real NPI slot.
        </blockquote>

        <h2>2 · Read it back</h2>
        <p>
          Same URL pattern as everything else:{" "}
          <code>/Practitioner/{"{id}"}</code>. The <code>id</code> auto-fills
          from the POST above.
        </p>

        <HttpRunner
          title="GET /Practitioner/{id}"
          description="Fetch the Practitioner you just created."
          method="GET"
          path="/Practitioner/{ID}"
          autoStampUser={false}
          linkedType="Practitioner"
        />

        <h2>3 · Where Practitioners show up</h2>
        <p>
          You almost never post a Practitioner for its own sake. The value is
          that <em>other</em> resources reference it — once the person exists
          on the server, every clinical act they perform just points back at
          them. Here&apos;s what that looks like on an Observation:
        </p>
        <pre><code>{`{
  "resourceType": "Observation",
  "status": "final",
  "code": { "text": "Body temperature" },
  "subject":   { "reference": "Patient/123" },
  "performer": [{ "reference": "Practitioner/{id}" }],
  "valueQuantity": { "value": 38.6, "unit": "Cel" }
}`}</code></pre>
        <p>
          And on an Encounter — a clinic visit — the attending clinicians
          hang off a <code>participant</code> array:
        </p>
        <pre><code>{`{
  "resourceType": "Encounter",
  "status": "finished",
  "subject": { "reference": "Patient/123" },
  "participant": [
    { "individual": { "reference": "Practitioner/{id}" } }
  ]
}`}</code></pre>
        <p>
          The same <code>Practitioner/{"{id}"}</code> reference turns up on{" "}
          <code>Condition.recorder</code>,{" "}
          <code>MedicationRequest.requester</code>,{" "}
          <code>DiagnosticReport.performer</code>, and dozens more. One
          person, referenced from everywhere.
        </p>

        <h2>4 · Find all your Practitioners</h2>
        <p>
          Same <code>_tag</code> trick as the other lessons — your anonymous
          learner UID was stamped onto the Practitioner above, so you can
          fish it back out of the shared sandbox.
        </p>

        <HttpRunner
          title="GET /Practitioner?_tag=...|{YOUR_UID}"
          description="Every Practitioner you've created in this lesson, newest first."
          method="GET"
          path="/Practitioner?_tag=https://fhirlab.netlify.app/user|{UID}&_sort=-_lastUpdated&_count=10"
          pathUsesUid
          autoStampUser={false}
        />

        <h2>What just happened</h2>
        <ul>
          <li>
            You created a FHIR representation of a <em>person</em> — not a
            role, not a job — and gave them a globally-scoped identifier
            under the US NPI system.
          </li>
          <li>
            You saw that a Practitioner on its own is almost inert. Its
            purpose is to be <em>referenced</em> — from Observations,
            Encounters, MedicationRequests, Conditions. Clinical acts point
            at the human who did them.
          </li>
          <li>
            You met the Practitioner / PractitionerRole split: one is the
            person, the other is what they do and where. Keeping them
            separate is how FHIR lets the same clinician work across many
            organisations without duplicating the human.
          </li>
        </ul>

        <p>
          That closes Chapter 2 — the clinical resources: Patient,
          Observation, Encounter, Practitioner. In Chapter 3 we shift from
          the clinical nouns to the <em>glue</em> that holds them together:
          references, Bundles, the search grammar, and the terminologies
          (LOINC, SNOMED, UCUM) that keep every server on Earth agreeing on
          what the codes mean.
        </p>
      </div>

      <LessonFooter slug="practitioner" />
    </>
  );
}
