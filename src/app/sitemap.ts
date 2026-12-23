import type { MetadataRoute } from "next";
import { readCmsStore } from "@/lib/cms/local-store";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const now = new Date();
  const store = await readCmsStore();

  const staticRoutes = [
    { path: "", priority: 1.0 },
    { path: "/work", priority: 0.9 },
    { path: "/about", priority: 0.85 },
    { path: "/methodology", priority: 0.85 },
    { path: "/contact", priority: 0.8 },
  ];

  const staticEntries: MetadataRoute.Sitemap = staticRoutes.flatMap((route) => [
    {
      url: `${baseUrl}${route.path || "/"}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: route.priority,
      alternates: {
        languages: {
          en: `${baseUrl}${route.path || "/"}`,
          ar: `${baseUrl}/ar${route.path}`,
        },
      },
    },
    {
      url: `${baseUrl}/ar${route.path}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: route.priority,
      alternates: {
        languages: {
          en: `${baseUrl}${route.path || "/"}`,
          ar: `${baseUrl}/ar${route.path}`,
        },
      },
    },
  ]);

  // Include ONLY published projects in public sitemap.xml (never drafts!)
  const projectEntries: MetadataRoute.Sitemap = store.projects
    .filter((p) => p.status === "PUBLISHED")
    .flatMap((proj) => {
      const updated = new Date(proj.updatedAt || now);
      return [
        {
          url: `${baseUrl}/work/${proj.slug}`,
          lastModified: updated,
          changeFrequency: "monthly" as const,
          priority: 0.88,
          alternates: {
            languages: {
              en: `${baseUrl}/work/${proj.slug}`,
              ar: `${baseUrl}/ar/work/${proj.slug}`,
            },
          },
        },
        {
          url: `${baseUrl}/ar/work/${proj.slug}`,
          lastModified: updated,
          changeFrequency: "monthly" as const,
          priority: 0.88,
          alternates: {
            languages: {
              en: `${baseUrl}/work/${proj.slug}`,
              ar: `${baseUrl}/ar/work/${proj.slug}`,
            },
          },
        },
      ];
    });

  return [...staticEntries, ...projectEntries];
}
