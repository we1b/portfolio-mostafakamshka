import type { MetadataRoute } from "next";
import { readCmsStore } from "@/lib/cms/local-store";

export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://portfolio.mostafakamshka.online"
  ).replace(/\/+$/, "");
  const now = new Date();
  const store = await readCmsStore();

  const staticRoutes = [
    { path: "", priority: 1.0 },
    { path: "/work", priority: 0.9 },
    { path: "/designs", priority: 0.85 },
    { path: "/about", priority: 0.85 },
    { path: "/methodology", priority: 0.85 },
    { path: "/contact", priority: 0.8 },
    { path: "/start-a-project", priority: 0.8 },
  ];

  const staticEntries: MetadataRoute.Sitemap = staticRoutes.flatMap((route) => {
    const enUrl = `${baseUrl}/en${route.path}/`;
    const arUrl = `${baseUrl}/ar${route.path}/`;
    return [
      {
        url: enUrl,
        lastModified: now,
        changeFrequency: "weekly" as const,
        priority: route.priority,
        alternates: {
          languages: {
            en: enUrl,
            ar: arUrl,
          },
        },
      },
      {
        url: arUrl,
        lastModified: now,
        changeFrequency: "weekly" as const,
        priority: route.priority,
        alternates: {
          languages: {
            en: enUrl,
            ar: arUrl,
          },
        },
      },
    ];
  });

  // Include ONLY published projects in public sitemap.xml (never drafts!)
  const projectEntries: MetadataRoute.Sitemap = store.projects
    .filter((p) => p.status === "PUBLISHED")
    .flatMap((proj) => {
      const updated = new Date(proj.updatedAt || now);
      const enUrl = `${baseUrl}/en/work/${proj.slug}/`;
      const arUrl = `${baseUrl}/ar/work/${proj.slug}/`;
      return [
        {
          url: enUrl,
          lastModified: updated,
          changeFrequency: "monthly" as const,
          priority: 0.88,
          alternates: {
            languages: {
              en: enUrl,
              ar: arUrl,
            },
          },
        },
        {
          url: arUrl,
          lastModified: updated,
          changeFrequency: "monthly" as const,
          priority: 0.88,
          alternates: {
            languages: {
              en: enUrl,
              ar: arUrl,
            },
          },
        },
      ];
    });

  return [...staticEntries, ...projectEntries];
}
