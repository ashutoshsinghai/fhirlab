import Link from "next/link";
import CourseOutline from "@/components/CourseOutline";
import { ArrowRight, Zap, Server, Terminal, Sparkles } from "lucide-react";

export default function HomePage() {
  return (
    <main>
      <section className="max-w-6xl mx-auto px-5 pt-20 pb-16 relative">
        <div className="absolute inset-x-0 top-0 h-[400px] bg-gradient-to-b from-[var(--accent)]/[0.05] to-transparent -z-10" />
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[var(--accent)] border border-[var(--accent)]/30 bg-[var(--accent)]/[0.06] rounded-full px-3 py-1 mb-6">
            <Sparkles size={12} /> Free · hands-on · no signup
          </div>
          <h1 className="text-5xl sm:text-6xl font-semibold tracking-tight leading-[1.05]">
            Learn <span className="text-[var(--accent)]">FHIR</span> the way
            you&apos;d actually enjoy learning it.
          </h1>
          <p className="mt-6 text-lg text-[var(--muted)] leading-relaxed max-w-2xl">
            An intuitive, chapter-by-chapter walk through HL7 FHIR R4 — with a live
            sandbox wired to <code className="font-mono text-[0.9em]">hapi.fhir.org</code>.
            Every concept starts with a clinical story, ends with a real
            <code className="font-mono text-[0.9em]"> POST</code>. You create, read,
            search, break things, and watch the JSON respond.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/learn/why-fhir/"
              className="inline-flex items-center gap-2 bg-[var(--accent)] text-[var(--accent-fg)] font-medium px-5 py-3 rounded-lg hover:opacity-90 transition"
            >
              Start the course <ArrowRight size={16} />
            </Link>
            <Link
              href="#curriculum"
              className="inline-flex items-center gap-2 border border-[var(--border)] font-medium px-5 py-3 rounded-lg hover:bg-[var(--muted-bg)] transition"
            >
              See curriculum
            </Link>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4 mt-16">
          <Pillar
            icon={<Zap size={18} />}
            title="Intuition before spec"
            body="Every resource begins with a 60-second clinical story that makes the spec feel obvious — not the other way around."
          />
          <Pillar
            icon={<Server size={18} />}
            title="Real sandbox, every page"
            body="Send POSTs, read Bundles, run JSONPath over live responses. The public HAPI server is your playground."
          />
          <Link href="/console/" className="group block">
            <Pillar
              icon={<Terminal size={18} />}
              title="Console beyond the course"
              body="A full in-browser FHIR REST client — pick any resource, try any search param, save requests. For when the course got you curious."
              arrow
            />
          </Link>
        </div>
      </section>

      <section id="curriculum" className="max-w-6xl mx-auto px-5 pb-20">
        <div className="mb-10">
          <div className="text-xs font-mono uppercase tracking-wider text-[var(--muted)] mb-2">
            Curriculum
          </div>
          <h2 className="text-3xl font-semibold tracking-tight">
            Four chapters. Fifteen lessons. One running course.
          </h2>
          <p className="text-[var(--muted)] mt-2 max-w-2xl">
            Foundations first — then the clinical core — then the glue (references,
            bundles, search) — and finally where FHIR goes next (profiles, SMART,
            subscriptions).
          </p>
        </div>
        <CourseOutline />
      </section>

      <section className="max-w-6xl mx-auto px-5 pb-24">
        <div className="border border-[var(--border)] rounded-2xl p-8 sm:p-10 bg-[var(--card)]">
          <div className="text-xs font-mono uppercase tracking-wider text-[var(--muted)] mb-3">
            Why this exists
          </div>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight max-w-3xl leading-tight">
            The official FHIR docs are a <em>reference</em>. This is a{" "}
            <span className="text-[var(--accent)]">teacher</span>.
          </h2>
          <p className="text-[var(--muted)] mt-4 max-w-2xl leading-relaxed">
            The spec tells you what a <code className="font-mono text-[0.9em]">Patient</code>{" "}
            resource is. It does not tell you <em>why</em> it exists, how it got shaped by
            thirty years of HL7v2 scars, or how to think about{" "}
            <code className="font-mono text-[0.9em]">CodeableConcept</code> the first time
            you meet it. This course does.
          </p>
        </div>
      </section>
    </main>
  );
}

function Pillar({
  icon,
  title,
  body,
  arrow,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  arrow?: boolean;
}) {
  return (
    <div className="border border-[var(--border)] rounded-xl p-5 bg-[var(--card)] h-full transition group-hover:border-[var(--accent)]/40 group-hover:bg-[var(--card)]">
      <div className="w-9 h-9 rounded-lg bg-[var(--accent)]/10 text-[var(--accent)] grid place-items-center mb-3">
        {icon}
      </div>
      <div className="font-semibold tracking-tight flex items-center gap-1.5">
        {title}
        {arrow && (
          <ArrowRight size={14} className="opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition text-[var(--accent)]" />
        )}
      </div>
      <p className="text-sm text-[var(--muted)] mt-1.5 leading-relaxed">{body}</p>
    </div>
  );
}
