import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { readCmsStore } from "@/lib/cms/local-store";
import { CaseStudyRenderer } from "@/components/case-study/CaseStudyRenderer";

export const dynamic = "force-static";
export const dynamicParams = false;

export async function generateStaticParams() {
  const store = await readCmsStore();
  const published = store.projects.filter((p) => p.status === "PUBLISHED");
  if (published.length === 0) {
    return [{ locale: "en", slug: "coming-soon" }];
  }
  return published.flatMap((p) => [
    { locale: "en", slug: p.slug },
    { locale: "ar", slug: p.slug },
  ]);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const isRtl = locale === "ar";
  const store = await readCmsStore();
  const project = store.projects.find(
    (p) => p.slug === slug && p.status === "PUBLISHED"
  );

  if (!project) {
    return {
      title: isRtl ? "المشروع غير موجود" : "Project Not Found",
      robots: { index: false, follow: false },
    };
  }

  const title =
    (isRtl ? project.seoTitleAr : project.seoTitleEn) ||
    (isRtl ? project.titleAr : project.titleEn);
  const description =
    (isRtl ? project.seoDescAr : project.seoDescEn) ||
    (isRtl ? project.summaryAr : project.summaryEn);
  const ogImg =
    project.ogImageUrl ||
    project.coverImageUrl ||
    store.globalSettings.defaultOgImageUrl;

  return {
    title,
    description,
    alternates: {
      canonical:
        locale === "en" ? `/en/work/${project.slug}/` : `/ar/work/${project.slug}/`,
      languages: {
        en: `/en/work/${project.slug}/`,
        ar: `/ar/work/${project.slug}/`,
      },
    },
    openGraph: {
      title,
      description,
      type: "article",
      images: ogImg ? [{ url: ogImg }] : undefined,
    },
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const store = await readCmsStore();
  const project = store.projects.find(
    (p) => p.slug === slug && p.status === "PUBLISHED"
  );

  if (!project) {
    notFound();
  }

  const eligiblePool = store.projects
    .filter((p) => p.status === "PUBLISHED")
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const currentIdx = eligiblePool.findIndex((p) => p.id === project.id);
  const prevProject = currentIdx > 0 ? eligiblePool[currentIdx - 1] : null;
  const nextProject =
    currentIdx !== -1 && currentIdx < eligiblePool.length - 1
      ? eligiblePool[currentIdx + 1]
      : null;

  return (
    <CaseStudyRenderer
      project={project}
      locale={locale}
      prevProject={prevProject}
      nextProject={nextProject}
      interactionConfig={store.interactionConfig}
      isPreviewMode={false}
    />
  );
}
