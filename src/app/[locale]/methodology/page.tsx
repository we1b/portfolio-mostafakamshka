import { setRequestLocale } from "next-intl/server";
import { readCmsStore } from "@/lib/cms/local-store";
import { EditorialReveal } from "@/components/motion/EditorialReveal";
import { CaseStudyFoldersDeck } from "@/components/case-study/CaseStudyFoldersDeck";
import type { CmsCaseStudyEntry } from "@/types/cms";

export const dynamic = "force-static";

export default async function CaseStudyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const isRtl = locale === "ar";

  const store = await readCmsStore();
  const methodology = store.pages.methodology;

  // Use dashboard-managed Case Studies first; fallback to published projects
  const customStudies = (store.caseStudies || [])
    .filter((c) => c.visible)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const displayStudies: CmsCaseStudyEntry[] =
    customStudies.length > 0
      ? customStudies
      : store.projects
          .filter((p) => p.status === "PUBLISHED")
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((p, idx) => ({
            id: p.id,
            titleEn: p.titleEn,
            titleAr: p.titleAr,
            categoryEn: p.categoryEn,
            categoryAr: p.categoryAr,
            coverImageUrl: p.coverImageUrl,
            problemEn: p.challengeEn || p.summaryEn,
            problemAr: p.challengeAr || p.summaryAr,
            thinkingEn: p.conceptEn || p.researchEn || p.descriptionEn,
            thinkingAr: p.conceptAr || p.researchAr || p.descriptionAr,
            solutionEn: p.executionEn || p.artDirectionEn || p.descriptionEn,
            solutionAr: p.executionAr || p.artDirectionAr || p.descriptionAr,
            resultEn: p.resultsEn || "",
            resultAr: p.resultsAr || "",
            projectSlug: p.slug,
            visible: true,
            sortOrder: idx,
          }));

  return (
    <div className="bg-brand-charcoal text-brand-white">
      {/* Header */}
      <section className="border-b border-brand-white/10 pt-36 pb-16 lg:pt-44 lg:pb-20">
        <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
          <EditorialReveal className="max-w-4xl">
            <div className="flex items-center gap-2.5">
              <span className="h-2 w-2 rounded-full bg-brand-orange" />
              <span className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
                {isRtl ? "دراسة حالة" : "Case Study"}
              </span>
            </div>
            <h1 className="font-display-active mt-4 text-4xl font-bold sm:text-6xl lg:text-[4.25rem]">
              {isRtl
                ? "من المشكلة إلى النتيجة البصرية"
                : "From Problem to Visual Result"}
            </h1>
            <p className="font-body-active mt-5 max-w-2xl text-base text-brand-white/78 sm:text-xl">
              {isRtl
                ? "نظرة مركّزة على كيفية تحليل التحدي، التفكير الاستراتيجي، بناء الحل البصري، والنتيجة النهائية."
                : "A focused breakdown of the problem, strategic thinking, visual solution, and final result."}
            </p>
          </EditorialReveal>
        </div>
      </section>

      {/* Stacked Case Study Folders */}
      <section className="py-16 lg:py-24">
        <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
          {displayStudies.length === 0 ? (
            <div className="rounded-3xl border border-brand-white/12 bg-brand-indigo/20 p-12 text-center">
              <p className="text-sm text-brand-white/75">
                {isRtl
                  ? "دراسات الحالة قيد التجهيز — يمكنك إضافتها وتعديلها مباشرة من لوحة التحكم."
                  : "Case studies are being prepared — add and edit them directly from /admin."}
              </p>
            </div>
          ) : (
            <CaseStudyFoldersDeck studies={displayStudies} locale={locale} />
          )}
        </div>
      </section>

      {/* Core Philosophy Closing Callout */}
      <section className="bg-brand-indigo py-20 text-brand-white lg:py-24">
        <div className="mx-auto max-w-[1440px] px-6 text-center sm:px-10 lg:px-16">
          <p
            className={
              isRtl
                ? "font-arabic-palestine text-3xl text-brand-white sm:text-5xl"
                : "font-display-active text-3xl font-bold text-brand-white sm:text-5xl"
            }
          >
            “
            {isRtl
              ? methodology.philosophyCallout.ar
              : methodology.philosophyCallout.en}
            ”
          </p>
        </div>
      </section>
    </div>
  );
}
