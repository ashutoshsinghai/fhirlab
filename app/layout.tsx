import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import SiteNav from "@/components/SiteNav";
import UserIdBootstrap from "@/components/UserIdBootstrap";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const SITE_URL = "https://fhirlab.netlify.app";
const TITLE = "Learn FHIR — the intuitive, hands-on FHIR R4 course";
const DESCRIPTION =
  "Learn HL7 FHIR R4 from scratch: intuitive explanations of Patient, Observation, Encounter, Bundle, Search, and more — with a live sandbox against hapi.fhir.org. Free, no signup.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: TITLE,
    template: "%s · fhirlab",
  },
  description: DESCRIPTION,
  keywords: [
    "FHIR",
    "HL7 FHIR",
    "FHIR tutorial",
    "FHIR R4",
    "learn FHIR",
    "FHIR course",
    "FHIR for beginners",
    "FHIR Patient resource",
    "FHIR Observation",
    "FHIR Bundle",
    "SMART on FHIR",
    "HAPI FHIR sandbox",
    "FHIR REST API",
    "healthcare interoperability",
    "HL7 tutorial",
    "FHIR JSON",
    "FHIR hands-on",
  ],
  authors: [{ name: "Ashutosh Singhai" }],
  creator: "Ashutosh Singhai",
  publisher: "fhirlab",
  alternates: { canonical: SITE_URL },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: SITE_URL,
    siteName: "fhirlab",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-snippet": -1, "max-image-preview": "large" },
  },
  icons: {
    icon: "/favicon.ico",
  },
  category: "education",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const courseSchema = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: "Learn FHIR — HL7 FHIR R4 from scratch",
    description: DESCRIPTION,
    provider: {
      "@type": "Organization",
      name: "fhirlab",
      sameAs: SITE_URL,
    },
    url: SITE_URL,
    educationalLevel: "beginner to intermediate",
    teaches: "HL7 FHIR R4",
    inLanguage: "en",
    isAccessibleForFree: true,
    hasCourseInstance: {
      "@type": "CourseInstance",
      courseMode: "online",
      courseWorkload: "PT4H",
    },
  };

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(courseSchema) }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <UserIdBootstrap />
        <SiteNav />
        <div className="flex-1">{children}</div>
        <footer className="border-t border-[var(--border)] mt-16 py-8 text-sm text-[var(--muted)]">
          <div className="max-w-6xl mx-auto px-5 flex flex-col sm:flex-row gap-3 justify-between">
            <div>
              Built for learners · Sandbox powered by{" "}
              <a
                className="underline"
                href="https://hapi.fhir.org/"
                target="_blank"
                rel="noreferrer"
              >
                hapi.fhir.org
              </a>
            </div>
            <div>© {new Date().getFullYear()} fhirlab</div>
          </div>
        </footer>
      </body>
    </html>
  );
}
