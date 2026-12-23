import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { readCmsStore } from "@/lib/cms/local-store";
import { getVerifiedAdminSession } from "@/lib/auth/admin-auth";
import { CaseStudyRenderer } from "@/components/case-study/CaseStudyRenderer";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ preview?: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const sp = await searchParams;
  const isRtl = locale === "ar";
  const store = await readCmsStore();
  const project = store.projects.find((p) => p.slug === slug);

  const isAdminPreview =
    sp.preview === "1" && Boolean(await getVerifiedAdminSession());

  if (!project || (project.status !== "PUBLISHED" && !isAdminPreview)) {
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
    robots:
      project.status !== "PUBLISHED"
        ? { index: false, follow: false }
        : undefined,
    alternates: {
      canonical:
        locale === "en" ? `/work/${project.slug}` : `/ar/work/${project.slug}`,
      languages: {
        en: `/work/${project.slug}`,
        ar: `/ar/work/${project.slug}`,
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
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ preview?: string }>;
}) {
  const { locale, slug } = await params;
  const sp = await searchParams;
  setRequestLocale(locale);

  const store = await readCmsStore();
  const project = store.projects.find((p) => p.slug === slug);

  const isAdminPreview =
    sp.preview === "1" && Boolean(await getVerifiedAdminSession());

  if (!project) {
    notFound();
  }

  // Strictly block public visitors from accessing DRAFT projects
  if (project.status !== "PUBLISHED" && !isAdminPreview) {
    notFound();
  }

  const eligiblePool = store.projects
    .filter((p) => (isAdminPreview ? true : p.status === "PUBLISHED"))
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
      isPreviewMode={isAdminPreview}
    />
  );
}
