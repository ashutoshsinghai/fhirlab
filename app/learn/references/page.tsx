import type { Metadata } from "next";
import LessonHeader from "@/components/LessonHeader";
import LessonFooter from "@/components/LessonFooter";
import HttpRunner from "@/components/HttpRunner";

export const metadata: Metadata = {
  title: "References — how FHIR resources point at each other",
  description:
    "FHIR doesn't embed one resource inside another, it links. Learn the Reference datatype, the three ways to write one, and the search syntax that follows the link.",
};

export default function Page() {
  return (
    <>
      <LessonHeader slug="references" />

      <div className="prose-lesson">
        <h2>The hyperlink, applied to healthcare</h2>
        <p>
          The web works because pages don&apos;t copy each other &mdash; they
          link. A Wikipedia article about Marie Curie doesn&apos;t paste the
          full text of &quot;radioactivity&quot; inside itself; it points at
          another page with an <code>&lt;a href&gt;</code>. Update the target
          page once and every link in the world reflects the change.
        </p>
        <p>
          FHIR takes the same bet with clinical data. An{" "}
          <code>Observation</code> for a body-temperature reading does{" "}
          <em>not</em> carry a copy of the patient&apos;s name, date of birth,
          or address. It carries a pointer: &quot;the subject of this reading
          is <code>Patient/893082</code>.&quot; Fix a typo in the patient&apos;s
          name tomorrow, and every one of their past observations, encounters,
          medication requests, and lab reports automatically tells the correct
          story. That tiny design choice &mdash; link, don&apos;t embed &mdash;
          is what makes FHIR data stay consistent at scale.
        </p>

        <h2>Three ways to write a reference</h2>
        <p>
          A reference is a string that tells the server <em>where</em> the
          target lives. FHIR R4 allows three flavours.
        </p>

        <h3>Relative reference</h3>
        <p>
          The one you&apos;ll see 95% of the time. Just the resource type and
          id, relative to the server&apos;s base URL.
        </p>
        <pre className="bg-[var(--code-bg)] text-[var(--code-fg)] rounded-lg p-4 overflow-auto text-[12.5px] leading-6">
{`"subject": { "reference": "Patient/893082" }`}
        </pre>

        <h3>Absolute reference</h3>
        <p>
          A full URL. Useful when the target lives on a <em>different</em>{" "}
          server &mdash; for example, a hospital Observation that points at a
          patient held by a national identity service.
        </p>
        <pre className="bg-[var(--code-bg)] text-[var(--code-fg)] rounded-lg p-4 overflow-auto text-[12.5px] leading-6">
{`"subject": { "reference": "https://nhi.example.org/fhir/Patient/893082" }`}
        </pre>

        <h3>Contained reference</h3>
        <p>
          A hash-prefixed id like <code>&quot;#p1&quot;</code> points at a
          resource bundled <em>inside</em> the same parent in a{" "}
          <code>contained</code> array. Use it sparingly &mdash; for anonymous
          helper resources that have no independent life (a one-off Practitioner
          referenced only by this one DiagnosticReport). Most real systems avoid
          contained resources; prefer relative references to things the server
          actually stores.
        </p>

        <h2>Reference is an object, not a string</h2>
        <p>
          A common surprise for newcomers: the <code>subject</code> field above
          is not the string <code>&quot;Patient/893082&quot;</code>. It is an
          object whose <code>reference</code> field holds that string.
          That&apos;s because FHIR&apos;s Reference datatype has four useful
          sub-fields, and you&apos;ll meet all of them in real data:
        </p>
        <pre className="bg-[var(--code-bg)] text-[var(--code-fg)] rounded-lg p-4 overflow-auto text-[12.5px] leading-6">
{`"subject": {
  "reference": "Patient/893082",
  "type": "Patient",
  "display": "Marie Curie (b. 1867)",
  "identifier": {
    "system": "https://hospital.example.org/mrn",
    "value": "MRN-42"
  }
}`}
        </pre>
        <ul>
          <li>
            <strong>reference</strong> &mdash; the URL. Relative, absolute, or
            contained. This is the only field most servers resolve.
          </li>
          <li>
            <strong>type</strong> &mdash; a hint about the target resource
            type. Redundant when <code>reference</code> starts with{" "}
            <code>Patient/</code>, but useful when the pointer is an identifier
            instead of a URL.
          </li>
          <li>
            <strong>display</strong> &mdash; a human-readable label so a viewer
            can show &quot;Marie Curie&quot; without a second HTTP round-trip.
            Never trust it for logic &mdash; it&apos;s a cached snapshot and
            can go stale.
          </li>
          <li>
            <strong>identifier</strong> &mdash; a business identifier (MRN,
            national ID) to use when you don&apos;t yet have a server-assigned
            id. Common in bundles posted before the server has assigned ids,
            and in cross-system integrations.
          </li>
        </ul>

        <h2>Why this matters</h2>
        <p>
          Three big wins fall out of the link-don&apos;t-embed design.{" "}
          <strong>Consistency</strong>: the patient&apos;s legal name lives in
          exactly one record, so it can&apos;t drift between the lab result and
          the discharge summary. <strong>Deduplication</strong>: ten years of
          observations for one patient reference the same Patient row, not ten
          thousand copies. <strong>Auditability</strong>: when someone updates
          a demographic, there&apos;s one history to audit, not a scavenger
          hunt across every resource that ever mentioned the person.
        </p>
        <p>
          Contrast this with HL7v2, where every message re-states the
          patient&apos;s name, date of birth, gender, MRN, address inline. If
          the ward clerk fixed a typo in the EMR this morning, the lab system
          downstream might not learn about it for weeks &mdash; and even then,
          only for new messages. FHIR&apos;s references eliminate that entire
          category of silent drift.
        </p>

        <h2>Chained search &mdash; the payoff</h2>
        <p>
          References would be a quiet convenience if that were the end of the
          story. The reason they&apos;re a <em>feature</em> is that FHIR&apos;s
          search grammar lets you reach <em>through</em> a reference into the
          target resource&apos;s fields, in a single HTTP call.
        </p>
        <p>
          The query below reads: &quot;find Observations whose{" "}
          <code>subject</code> is a Patient whose <code>name</code> contains
          Curie.&quot; The <strong>colon</strong> narrows the reference to a
          specific target type (<code>subject:Patient</code>) and the{" "}
          <strong>dot</strong> chains into one of that target type&apos;s
          search parameters (<code>.name</code>).
        </p>

        <HttpRunner
          title="GET /Observation?subject:Patient.name=Curie"
          description="Chained search: filter Observations by a field on their referenced Patient. Results are from the whole public sandbox, not just resources you created."
          method="GET"
          path="/Observation?subject:Patient.name=Curie&_count=10"
          autoStampUser={false}
        />

        <p>
          Chaining is not limited to one hop &mdash; you can chain{" "}
          <code>encounter:Encounter.subject:Patient.name=Curie</code> if the
          server supports it &mdash; but one hop handles the overwhelming
          majority of real queries.
        </p>

        <h2>_include &mdash; pulling the referenced resource back</h2>
        <p>
          Chained search filters <em>by</em> a reference. A different need:
          &quot;give me the Observations <em>and</em> their Patients in one
          Bundle so my UI doesn&apos;t have to fire a second request for every
          row.&quot; That&apos;s <code>_include</code>. The syntax is{" "}
          <code>_include=ResourceType:searchParam</code>.
        </p>

        <HttpRunner
          title="GET /Observation?_include=Observation:subject"
          description="Return each Observation together with the Patient it references. The response Bundle will contain both resource types."
          method="GET"
          path="/Observation?_count=5&_include=Observation:subject"
          autoStampUser={false}
        />

        <p>
          Flip the response to the <strong>JSONPath</strong> tab and try{" "}
          <code>$.entry[*].resource.resourceType</code>. You&apos;ll see a mix
          of <code>Observation</code> and <code>Patient</code> entries &mdash;
          the Patients came along for the ride. Each included entry carries{" "}
          <code>search.mode = &quot;include&quot;</code> so a client can tell
          primary matches apart from supporting data.
        </p>

        <h2>What just happened</h2>
        <ul>
          <li>
            A FHIR <code>Reference</code> is an object with up to four fields;
            the <code>reference</code> URL is the one that does the work.
          </li>
          <li>
            Relative, absolute, and contained are the three legal forms &mdash;
            you&apos;ll write relative references almost every time.
          </li>
          <li>
            Chained search (<code>field:TargetType.param=value</code>) filters
            the current resource by a property of what it points at.
          </li>
          <li>
            <code>_include</code> ships the pointed-at resources back in the
            same Bundle, so one round-trip is enough.
          </li>
        </ul>
        <p>
          The container holding those mixed results &mdash; Observations and
          Patients riding in the same envelope &mdash; is a{" "}
          <code>Bundle</code>, and it deserves a lesson of its own. That&apos;s
          what you&apos;ll meet next.
        </p>
      </div>

      <LessonFooter slug="references" />
    </>
  );
}
