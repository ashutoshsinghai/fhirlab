import type { Metadata } from "next";
import LessonHeader from "@/components/LessonHeader";
import LessonFooter from "@/components/LessonFooter";
import HttpRunner from "@/components/HttpRunner";

export const metadata: Metadata = {
  title: "Your first Patient",
  description:
    "Create a real Patient resource on the public HAPI FHIR sandbox, read it back, and search for the ones you've created.",
};

export default function Page() {
  return (
    <>
      <LessonHeader slug="first-patient" />

      <div className="prose-lesson">
        <h2>The smallest real thing you can do in FHIR</h2>
        <p>
          A <code>Patient</code> resource is just JSON. It has a name, usually a
          date of birth, maybe a gender, maybe a phone number. We&apos;re going to
          send one to a real, live FHIR server (<code>hapi.fhir.org/baseR4</code>) —
          the public sandbox the FHIR community keeps running for everyone to
          learn on.
        </p>
        <p>
          The anatomy is deliberately boring. The magic is that every FHIR server in
          the world will accept this exact shape.
        </p>

        <h2>1 · Create a Patient</h2>
        <p>
          Press <strong>Run</strong>. Look at the response that comes back. Notice two
          things: the server assigned your Patient an <code>id</code>, and it
          automatically generated a human-readable <code>text.div</code> — a
          narrative summary so a human (not just a machine) can glance at the
          resource and understand it.
        </p>

        <HttpRunner
          title="POST /Patient"
          description="Create a new Patient on the HAPI sandbox. Edit the body if you like — change the name, add a phone number — and press Run again."
          method="POST"
          path="/Patient"
          initialBody={{
            resourceType: "Patient",
            active: true,
            identifier: [
              { system: "https://fhirlab.netlify.app/learner", value: "{UID}" },
            ],
            name: [
              { use: "official", family: "Curie", given: ["Marie"] },
            ],
            gender: "female",
            birthDate: "1867-11-07",
            telecom: [
              { system: "email", value: "marie+{UID}@example.com" },
            ],
            address: [
              {
                use: "home",
                line: ["1 rue Pierre et Marie Curie"],
                city: "Paris",
                country: "FR",
              },
            ],
          }}
        />

        <blockquote>
          Switch the response tab to <strong>JSONPath</strong> and try{" "}
          <code>$.id</code>, then <code>$.name[0].given</code>. That bar lets you
          query the response the same way <code>jq</code> queries JSON on your
          terminal — only live, in the browser.
        </blockquote>

        <h2>2 · Read it back</h2>
        <p>
          Every resource created on a FHIR server lives at a predictable URL:{" "}
          <code>/ResourceType/{"{id}"}</code>. Copy the <code>id</code> from the
          response above and paste it in — or just press Run with the default and
          read one we already made.
        </p>

        <HttpRunner
          title="GET /Patient/{id}"
          description="Read a specific Patient back by id. The id auto-fills from the Patient you just created above — or paste any Patient id to read it."
          method="GET"
          path="/Patient/{ID}"
          autoStampUser={false}
          linkedType="Patient"
        />

        <h2>3 · Find all the patients YOU created</h2>
        <p>
          The HAPI sandbox is shared with everyone on the internet, so finding
          &quot;your&quot; patient in a sea of millions sounds impossible. But every
          resource you create through this course gets tagged with your anonymous
          learner ID — stored in your browser, mirrored across localStorage,
          IndexedDB, and a cookie so it survives most clean-ups. We then ask the
          server for resources matching that tag:
        </p>

        <HttpRunner
          title="GET /Patient?_tag=...|{YOUR_UID}"
          description="FHIR's search syntax: ?_tag=system|code filters resources by their tag. Your UID is injected automatically."
          method="GET"
          path="/Patient?_tag=https://fhirlab.netlify.app/user|{UID}&_sort=-_lastUpdated&_count=10"
          pathUsesUid
          autoStampUser={false}
        />

        <p>
          The response is a <code>Bundle</code>. A Bundle is FHIR&apos;s way of
          packaging multiple resources into a single envelope — like a search
          results page. Try <code>$.entry[*].resource.name[0].given</code> in the
          JSONPath tab to pull out just the first names across every match.
        </p>

        <h2>What just happened</h2>
        <ul>
          <li>
            You spoke to a real FHIR server over plain HTTPS, with no SDK, no
            auth, no tooling. Just <code>fetch</code>.
          </li>
          <li>
            You sent JSON in the exact shape FHIR R4 expects, and got back a
            resource with a server-assigned <code>id</code>, a version, and an
            auto-generated human narrative.
          </li>
          <li>
            You searched by a <code>_tag</code>, which is one of FHIR&apos;s
            built-in search parameters. There are dozens more — and an entire
            chapter coming up on them.
          </li>
        </ul>

        <p>
          Up next: the resource you&apos;ll meet in <em>every</em> real FHIR
          integration — <code>Observation</code>. One resource, every vital sign,
          every lab result, every measurement. We&apos;ll build one, link it to
          the patient you just created, and search for &quot;every body-temperature
          reading over 38°C.&quot;
        </p>
      </div>

      <LessonFooter slug="first-patient" />
    </>
  );
}
