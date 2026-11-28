import type { Metadata } from "next";
import ConsoleView from "@/components/ConsoleView";

export const metadata: Metadata = {
  title: "FHIR Console — freeform REST client for the HAPI sandbox",
  description:
    "Explore any FHIR R4 resource against hapi.fhir.org — free, no signup, with templates for Patient, Observation, Bundle, and more. Local request history, JSON tree viewer, JSONPath evaluator.",
  alternates: { canonical: "https://fhirlab.netlify.app/console" },
  openGraph: {
    title: "FHIR Console — explore the HAPI sandbox freely",
    description:
      "A FHIR REST console with resource templates, local history, and a JSON tree + JSONPath viewer.",
    url: "https://fhirlab.netlify.app/console",
  },
};

export default function ConsolePage() {
  return <ConsoleView />;
}
