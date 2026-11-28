import type { Metadata } from "next";
import LessonHeader from "@/components/LessonHeader";
import LessonFooter from "@/components/LessonFooter";
import HttpRunner from "@/components/HttpRunner";

export const metadata: Metadata = {
  title: "Observation — the vital sign",
  description:
    "One resource for every vital, every lab, every clinical score. Create a body-temperature Observation on the HAPI sandbox, read it back, and learn why value[x] is the most important polymorphism in FHIR.",
};

export default function Page() {
  return (
    <>
      <LessonHeader slug="observation" />

      <div className="prose-lesson">
        <h2>What did you measure, when, and what did it say?</h2>
        <p>
          That&apos;s the question <code>Observation</code> answers. A body
          temperature of 38.6°C. A systolic blood pressure of 142. A COVID-19
          PCR result of &quot;positive.&quot; A PHQ-9 depression score of 14.
          Different clinical worlds, wildly different units, one FHIR resource.
        </p>
        <p>
          If <code>Patient</code> is the <em>who</em>, <code>Observation</code>{" "}
          is nearly all of the <em>what</em>. In a real EHR integration you&apos;ll
          see hundreds of Observations for every Patient — and they all share
          the exact JSON shape you&apos;re about to build.
        </p>

        <h2>Anatomy of an Observation</h2>
        <p>
          FHIR R4 marks two fields as required on every Observation:
        </p>
        <ul>
          <li>
            <code>status</code> — a single code from a fixed list:{" "}
            <code>registered</code>, <code>preliminary</code>,{" "}
            <code>final</code>, <code>amended</code>, <code>corrected</code>,{" "}
            <code>cancelled</code>, <code>entered-in-error</code>,{" "}
            <code>unknown</code>. Most real observations you&apos;ll ever see
            are <code>final</code>.
          </li>
          <li>
            <code>code</code> — a <code>CodeableConcept</code> saying{" "}
            <em>what</em> was measured. This is where terminologies earn their
            keep. &quot;Body temperature&quot; is <code>LOINC 8310-5</code>.
            &quot;Heart rate&quot; is <code>LOINC 8867-4</code>. The code
            carries its source <code>system</code> URL alongside it so no one
            has to guess.
          </li>
        </ul>
        <p>
          You almost always also provide a <code>subject</code> — a reference to
          the <code>Patient</code> (or <code>Group</code>, <code>Device</code>,
          or <code>Location</code>) this measurement is about — and an{" "}
          <code>effectiveDateTime</code> saying when the measurement happened.
        </p>

        <h3>The value[x] trick</h3>
        <p>
          Here&apos;s the clever part. A temperature is a number with a unit. A
          COVID result is a coded answer. A free-text nursing note is a string.
          A &quot;was the patient fasting?&quot; flag is a boolean. FHIR
          collapses all of these into one resource via <strong>value[x]</strong>
          {" "}polymorphism — exactly one of these fields appears per Observation:
        </p>
        <ul>
          <li>
            <code>valueQuantity</code> — a number plus a UCUM unit. Temperature,
            weight, heart rate.
          </li>
          <li>
            <code>valueCodeableConcept</code> — a coded answer. &quot;Positive&quot;,
            &quot;Negative&quot;, &quot;Not detected.&quot;
          </li>
          <li>
            <code>valueString</code> — free text when nothing better fits.
          </li>
          <li>
            <code>valueBoolean</code>, <code>valueInteger</code>,{" "}
            <code>valueRange</code>, <code>valueRatio</code>,{" "}
            <code>valueDateTime</code>, <code>valuePeriod</code> — the long tail.
          </li>
        </ul>
        <p>
          One resource covers numbers, categories, and free text. That&apos;s
          why <code>Observation</code> is the workhorse of clinical FHIR.
        </p>

        <h2>1 · Create an Observation (body temperature)</h2>
        <p>
          Press <strong>Run</strong>. You&apos;re sending a complete vital-sign
          reading to the public HAPI sandbox. The <code>code</code> uses LOINC{" "}
          <code>8310-5</code> (Body temperature) and the <code>valueQuantity</code>
          {" "}uses UCUM <code>Cel</code> — the two most-used terminologies in
          clinical FHIR, both cited by URL so any server on Earth agrees what
          you mean.
        </p>
        <p>
          The <code>subject.reference</code> below points at{" "}
          <code>Patient/example</code> — a stock Patient that already exists on
          the HAPI sandbox. If you kept the <code>id</code> from the Patient you
          created in the previous lesson, swap it in.
        </p>

        <HttpRunner
          title="POST /Observation"
          description="Create a body-temperature Observation. Edit the value, the unit, the LOINC code — anything — and press Run again."
          method="POST"
          path="/Observation"
          linkedType="Observation"
          initialBody={{
            resourceType: "Observation",
            status: "final",
            identifier: [
              { system: "https://fhirlab.netlify.app/learner", value: "{UID}" },
            ],
            category: [
              {
                coding: [
                  {
                    system:
                      "http://terminology.hl7.org/CodeSystem/observation-category",
                    code: "vital-signs",
                    display: "Vital Signs",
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
              text: "Body temperature",
            },
            subject: { reference: "Patient/example" },
            effectiveDateTime: "2026-11-28T09:15:00+05:30",
            valueQuantity: {
              value: 38.6,
              unit: "Cel",
              system: "http://unitsofmeasure.org",
              code: "Cel",
            },
          }}
        />

        <blockquote>
          Switch the response tab to <strong>JSONPath</strong> and try{" "}
          <code>$.valueQuantity.value</code>, then <code>$.code.coding[0].code</code>.
          Every FHIR server in the world will have those exact paths populated.
        </blockquote>

        <h2>2 · Read it back</h2>
        <p>
          The <code>id</code> from the response above auto-fills below. Press
          Run to fetch the same Observation back by its canonical URL.
        </p>

        <HttpRunner
          title="GET /Observation/{id}"
          description="Fetch the Observation you just created. The id auto-fills from the POST above."
          method="GET"
          path="/Observation/{ID}"
          autoStampUser={false}
          linkedType="Observation"
        />

        <h2>3 · One shape, many values</h2>
        <p>
          Now watch the shape of the resource stay identical while the value
          flips from a number to a coded answer. This one is a qualitative
          result — the kind a lab returns for a rapid test. Notice there&apos;s
          no <code>valueQuantity</code> at all; <code>valueCodeableConcept</code>
          {" "}takes its place.
        </p>
        <p>
          We&apos;re using <code>code.text</code> and{" "}
          <code>valueCodeableConcept.text</code> without a coding system here —
          FHIR allows this when you don&apos;t have a verified code handy, and
          it&apos;s a useful pattern for prototyping before you&apos;ve wired up
          a real terminology server.
        </p>

        <HttpRunner
          title="POST /Observation (qualitative)"
          description="Same resource, same required fields — a coded value instead of a numeric one."
          method="POST"
          path="/Observation"
          linkedType="Observation"
          initialBody={{
            resourceType: "Observation",
            status: "final",
            identifier: [
              { system: "https://fhirlab.netlify.app/learner", value: "{UID}" },
            ],
            category: [
              {
                coding: [
                  {
                    system:
                      "http://terminology.hl7.org/CodeSystem/observation-category",
                    code: "laboratory",
                    display: "Laboratory",
                  },
                ],
              },
            ],
            code: {
              text: "Rapid antigen test result",
            },
            subject: { reference: "Patient/example" },
            effectiveDateTime: "2026-11-28T09:30:00+05:30",
            valueCodeableConcept: {
              text: "Positive",
            },
          }}
        />

        <p>
          Two Observations, two completely different clinical answers, zero
          structural difference in the JSON. That&apos;s value[x] earning its
          keep.
        </p>

        <h2>4 · Find all your Observations</h2>
        <p>
          Same search trick as before — every resource you POST through this
          course gets stamped with your anonymous learner tag, so you can fish
          them back out of the shared sandbox.
        </p>

        <HttpRunner
          title="GET /Observation?_tag=...|{YOUR_UID}"
          description="Every Observation you've created in this lesson, newest first."
          method="GET"
          path="/Observation?_tag=https://fhirlab.netlify.app/user|{UID}&_sort=-_lastUpdated&_count=10"
          pathUsesUid
          autoStampUser={false}
        />

        <p>
          The response is a <code>Bundle</code>. Try{" "}
          <code>$.entry[*].resource.code.coding[0].display</code> in the
          JSONPath tab to see what each one measured, or{" "}
          <code>$.entry[*].resource.valueQuantity.value</code> to pull the
          numeric readings (qualitative entries will come back as null — which
          tells you something real about value[x]).
        </p>

        <h2>What just happened</h2>
        <ul>
          <li>
            You created two Observations with wildly different clinical meaning
            and <em>identical</em> structure — status, code, subject, value[x].
          </li>
          <li>
            You used <code>LOINC</code> for the measurement code and{" "}
            <code>UCUM</code> for the unit. Those two vocabularies, referenced
            by their canonical system URLs, are what make a 38.6°C reading
            unambiguous across every system in the world.
          </li>
          <li>
            You saw <strong>value[x]</strong> in practice: one resource,
            many shapes — <code>valueQuantity</code> for numbers,{" "}
            <code>valueCodeableConcept</code> for coded answers. The pattern
            repeats across FHIR wherever a field could legitimately hold more
            than one type.
          </li>
        </ul>

        <p>
          Up next: <code>Encounter</code>. A single visit to a clinic produces
          dozens of these Observations — plus a diagnosis, a prescription,
          maybe a procedure. Encounter is the envelope that ties them all
          together under one episode of care.
        </p>
      </div>

      <LessonFooter slug="observation" />
    </>
  );
}
