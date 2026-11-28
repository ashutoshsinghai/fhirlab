import type { MetadataRoute } from "next";
import { flatLessons } from "@/lib/course";

export const dynamic = "force-static";

const SITE = "https://fhirlab.netlify.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const lessons = flatLessons()
    .filter((l) => l.status === "ready")
    .map((l) => ({
      url: `${SITE}/learn/${l.slug}/`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    }));
  return [
    { url: `${SITE}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE}/console/`, changeFrequency: "monthly", priority: 0.9 },
    ...lessons,
  ];
}
