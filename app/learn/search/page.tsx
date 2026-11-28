import type { Metadata } from "next";
import LessonHeader from "@/components/LessonHeader";
import LessonFooter from "@/components/LessonFooter";
import HttpRunner from "@/components/HttpRunner";

export const metadata: Metadata = {
  title: "Search — the REST you already know",
  description:
    "FHIR search is HTTP GET with a tiny grammar on top. Learn parameter types, modifiers, prefixes, and the result-shaping params that let you answer any question about the data.",
};

export default function Page() {
  return (
    <>
      <LessonHeader slug="search" />

      <div className="prose-lesson">
        <h2>The REST you already know, with a tiny grammar on top</h2>
        <p>
          If you&apos;ve ever written <code>?page=2&amp;sort=-created_at</code>{" "}
          against any web API, you already know 80% of FHIR search. It is plain
          HTTP <code>GET</code> on a resource-type URL, with query parameters
          that filter, sort, and shape the response. What makes FHIR search
          worth a whole lesson is the grammar on top — a handful of{" "}
          <em>parameter types</em>, <em>modifiers</em>, and{" "}
          <em>prefixes</em> that turn &quot;give me some patients&quot; into
          &quot;give me every body-temperature over 38°C recorded in the last
          week.&quot; Once you own it, you can answer any question about the
          data in the server.
        </p>

        <h2>Search by id vs search by params</h2>
        <p>
          There are two different-looking operations that both feel like
          &quot;fetching data&quot;, and it&apos;s worth separating them in your
          head.
        </p>
        <ul>
          <li>
            <code>GET /Patient/123</code> is a <strong>read</strong>. You know
            the id. The server returns exactly one resource, or a 404. The
            response body <em>is</em> the <code>Patient</code>.
          </li>
          <li>
            <code>GET /Patient?name=Curie</code> is a <strong>search</strong>.
            You describe what you want. The server returns a{" "}
            <code>Bundle</code> — an envelope of zero, one, or many matches,
            each wrapped in an <code>entry</code>, along with paging links and
            a total count.
          </li>
        </ul>
        <p>
          The Bundle exists because a search can match many resources, and HTTP
          needs a single response body. Even when the search matches nothing,
          you still get a Bundle — just an empty one. Expect to see Bundles for
          the rest of this lesson.
        </p>

        <h2>1 · Basic string search</h2>
        <p>
          Simplest possible search: find patients whose name contains
          &quot;Curie&quot;. The <code>name</code> parameter is of type{" "}
          <em>string</em>, which by default matches at the start of each word,
          case- and accent-insensitive. We also ask for only five results with{" "}
          <code>_count=5</code>.
        </p>

        <HttpRunner
          title="GET /Patient?name=Curie&_count=5"
          description="Results are across the entire public HAPI sandbox — you'll see patients created by everyone on the internet learning FHIR. That's expected."
          method="GET"
          path="/Patient?name=Curie&_count=5"
          autoStampUser={false}
        />

        <p>
          Switch to the <strong>JSONPath</strong> tab and try{" "}
          <code>$.total</code> to see how many patients matched in total (not
          just the five returned), then{" "}
          <code>$.entry[*].resource.name[0].family</code> to pull family names
          across the page.
        </p>

        <h2>Parameter types matter</h2>
        <p>
          Every FHIR search parameter has a <em>type</em>, and the type decides
          what syntax is legal for its value. The main ones:
        </p>
        <ul>
          <li>
            <strong>string</strong> — plain text like{" "}
            <code>name=Curie</code>. Default is start-of-word match; add{" "}
            <code>:exact</code> or <code>:contains</code> to change that.
          </li>
          <li>
            <strong>token</strong> — a coded value, written as{" "}
            <code>system|code</code>. Example: <code>gender=male</code> or{" "}
            <code>code=http://loinc.org|8310-5</code>. No partial matching — a
            token is either a full match or not.
          </li>
          <li>
            <strong>date</strong> — an ISO date or dateTime, optionally
            prefixed with <code>eq</code>, <code>ne</code>, <code>gt</code>,{" "}
            <code>lt</code>, <code>ge</code>, <code>le</code>, <code>sa</code>{" "}
            (starts after), <code>eb</code> (ends before), or <code>ap</code>{" "}
            (approximately).
          </li>
          <li>
            <strong>number</strong> — same prefixes as <code>date</code>, for
            numeric fields.
          </li>
          <li>
            <strong>reference</strong> — a pointer at another resource:{" "}
            <code>subject=Patient/123</code>.
          </li>
          <li>
            <strong>quantity</strong> — a number with units:{" "}
            <code>value-quantity=gt38|http://unitsofmeasure.org|Cel</code>.
          </li>
          <li>
            <strong>uri</strong>, <strong>composite</strong> — URLs and
            paired values; you&apos;ll meet these in later lessons.
          </li>
        </ul>
        <p>
          The spec is the source of truth here — see{" "}
          <a
            href="https://www.hl7.org/fhir/R4/search.html"
            target="_blank"
            rel="noreferrer"
          >
            hl7.org/fhir/R4/search.html
          </a>{" "}
          for the exhaustive list, including modifiers like <code>:missing</code>,{" "}
          <code>:not</code>, <code>:above</code>, and <code>:below</code>.
        </p>

        <h2>2 · Search by token (code)</h2>
        <p>
          Clinical data lives inside <code>CodeableConcept</code>s, so most
          interesting searches are <em>token</em> searches. The form is{" "}
          <code>parameter=system|code</code>. Below we ask for any{" "}
          <code>Observation</code> whose <code>code</code> is LOINC{" "}
          <code>8310-5</code> — body temperature.
        </p>

        <HttpRunner
          title="GET /Observation?code=http://loinc.org|8310-5"
          description="The pipe (|) separates the code system URL from the code itself. You can also pass just a code (code=8310-5) or just a system (code=http://loinc.org|) — each means something subtly different."
          method="GET"
          path="/Observation?code=http://loinc.org|8310-5&_count=5"
          autoStampUser={false}
        />

        <p>
          In the response, the matched <code>Observation.code.coding</code>{" "}
          entries will all share that system and code. This is how an app on
          the other side of the world asks &quot;every body-temperature reading
          on this server&quot; without having to know the local schema.
        </p>

        <h2>3 · Date range</h2>
        <p>
          Dates use prefixes. Repeating the same parameter name with two
          different prefixes composes them with AND — so the pair below means{" "}
          <em>date ≥ 2020-01-01 AND date ≤ 2024-12-31</em>.
        </p>

        <HttpRunner
          title="GET /Observation?date=ge2020-01-01&date=le2024-12-31"
          description="Prefixes: ge (≥), le (≤), gt (>), lt (<), eq (default, =), ne (≠), sa (starts after), eb (ends before), ap (approximately)."
          method="GET"
          path="/Observation?date=ge2020-01-01&date=le2024-12-31&_count=5"
          autoStampUser={false}
        />

        <p>
          Prefixes are two-letter and must be stuck directly to the value with
          no space or equals sign in between — <code>date=ge2020-01-01</code>,
          not <code>date=ge=2020-01-01</code>. The default when no prefix is
          given is <code>eq</code>.
        </p>

        <h2>Controlling the result shape</h2>
        <p>
          Four parameters shape the response rather than the filter. They all
          start with an underscore so they can&apos;t collide with resource
          fields.
        </p>
        <ul>
          <li>
            <code>_sort</code> — order the results. Prefix a field with{" "}
            <code>-</code> for descending.{" "}
            <code>_sort=-_lastUpdated</code> gives newest first.
          </li>
          <li>
            <code>_count</code> — page size. Servers cap it (HAPI around 1000),
            but you can ask for fewer to keep the response snappy.
          </li>
          <li>
            <code>_summary</code> — trim the payload. Legal values:{" "}
            <code>true</code> (summary fields only), <code>text</code> (just
            narrative + id), <code>data</code> (everything except narrative),{" "}
            <code>count</code> (just the total — no entries at all), and{" "}
            <code>false</code>.
          </li>
          <li>
            <code>_elements</code> — hand-pick fields:{" "}
            <code>_elements=id,name,birthDate</code>.
          </li>
        </ul>

        <h2>4 · _summary=count — quick totals</h2>
        <p>
          Sometimes all you want is &quot;how many?&quot; A full search with a
          huge <code>_count</code> is wasteful; <code>_summary=count</code>{" "}
          tells the server to run the query and return only the Bundle&apos;s{" "}
          <code>total</code>, with no <code>entry</code> array at all.
        </p>

        <HttpRunner
          title="GET /Patient?_summary=count"
          description="How many Patient resources live on the public HAPI sandbox right now? One query, one number."
          method="GET"
          path="/Patient?_summary=count"
          autoStampUser={false}
        />

        <p>
          Combine it with a filter —{" "}
          <code>/Observation?code=http://loinc.org|8310-5&amp;_summary=count</code>{" "}
          — and you&apos;ve got a zero-cost counter for any slice of the data.
        </p>

        <h2>5 · Find all your own resources (recap)</h2>
        <p>
          Back to a familiar search from the first lesson, now with new
          vocabulary. We filter by <code>_tag</code> (a token), sort by{" "}
          <code>_lastUpdated</code> descending so the newest resource appears
          first, and cap the page at ten.
        </p>

        <HttpRunner
          title="GET /Patient?_tag=…|{YOUR_UID}&_sort=-_lastUpdated&_count=10"
          description="Every search parameter here is one you've just met: _tag is a token, _sort takes a field with an optional minus prefix, _count caps the page."
          method="GET"
          path="/Patient?_tag=https://fhirlab.netlify.app/user|{UID}&_sort=-_lastUpdated&_count=10"
          pathUsesUid
          autoStampUser={false}
        />

        <p>
          A few other common built-in parameters you&apos;ll see often:{" "}
          <code>_id</code> (search by id, useful when combined with other
          params), <code>_lastUpdated</code> (date, so prefixes apply),{" "}
          <code>_profile</code> (which profiles a resource claims to conform
          to), and <code>_tag</code> (what we just used).
        </p>

        <h2>_include and _revinclude</h2>
        <p>
          Two parameters deserve their own moment later:{" "}
          <code>_include</code> pulls in resources that{" "}
          <em>this</em> resource references (e.g. a search for{" "}
          <code>Observation</code> with{" "}
          <code>_include=Observation:subject</code> also returns the referenced{" "}
          <code>Patient</code>), and <code>_revinclude</code> pulls in
          resources that reference <em>this one</em> back. They turn one
          round-trip into a full graph. We&apos;ll cover both in detail in the
          References lesson.
        </p>

        <h2>What just happened</h2>
        <ul>
          <li>
            You learned the single biggest grammar in FHIR: parameter{" "}
            <em>type</em> decides what syntax is legal for its value — string,
            token, date, number, reference, quantity.
          </li>
          <li>
            You ran token searches (<code>system|code</code>), date range
            searches (<code>ge</code>/<code>le</code>), and result-shaping
            searches (<code>_sort</code>, <code>_count</code>,{" "}
            <code>_summary=count</code>).
          </li>
          <li>
            You now have enough to answer most real questions about a FHIR
            server&apos;s data — and to read almost any FHIR URL you encounter
            in the wild.
          </li>
        </ul>

        <p>
          From here on, exploration is yours. The{" "}
          <a href="/console/">Console</a> gives you the same request bar
          without a lesson wrapped around it — point it at any resource type,
          compose your own query, and read the Bundles that come back. That&apos;s
          where FHIR stops being a tutorial and starts being a tool.
        </p>
      </div>

      <LessonFooter slug="search" />
    </>
  );
}
