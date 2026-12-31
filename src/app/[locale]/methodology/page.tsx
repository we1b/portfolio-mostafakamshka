import { setRequestLocale } from "next-intl/server";
import { ArrowUpLeft, ArrowUpRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { readCmsStore } from "@/lib/cms/local-store";
import { EditorialReveal } from "@/components/motion/EditorialReveal";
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
  const ArrowIcon = isRtl ? ArrowUpLeft : ArrowUpRight;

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

      {/* Case Studies List: Problem -> Thinking -> Solution -> Result */}
      <section className="py-20 lg:py-28">
        <div className="mx-auto max-w-[1440px] space-y-10 px-6 sm:px-10 lg:px-16">
          {displayStudies.length === 0 ? (
            <div className="rounded-3xl border border-brand-white/12 bg-brand-indigo/20 p-12 text-center">
              <p className="text-sm text-brand-white/75">
                {isRtl
                  ? "دراسات الحالة قيد التجهيز — يمكنك إضافتها وتعديلها مباشرة من لوحة التحكم."
                  : "Case studies are being prepared — add and edit them directly from /admin."}
              </p>
            </div>
          ) : (
            displayStudies.map((cs, idx) => {
              const title = isRtl ? cs.titleAr : cs.titleEn;
              const category = isRtl ? cs.categoryAr : cs.categoryEn;
              const stages = [
                {
                  num: isRtl ? "٠١" : "01",
                  label: isRtl ? "المشكلة" : "Problem",
                  text: isRtl ? cs.problemAr : cs.problemEn,
                  accent: "text-brand-orange",
                },
                {
                  num: isRtl ? "٠٢" : "02",
                  label: isRtl ? "التفكير" : "Thinking",
                  text: isRtl ? cs.thinkingAr : cs.thinkingEn,
                  accent: "text-brand-sky",
                },
                {
                  num: isRtl ? "٠٣" : "03",
                  label: isRtl ? "الحل" : "Solution",
                  text: isRtl ? cs.solutionAr : cs.solutionEn,
                  accent: "text-brand-electric",
                },
                {
                  num: isRtl ? "٠٤" : "04",
                  label: isRtl ? "النتيجة" : "Result",
                  text: isRtl ? cs.resultAr : cs.resultEn,
                  accent: "text-brand-orange",
                },
              ];

              return (
                <EditorialReveal key={cs.id} delay={idx * 0.05}>
                  <article className="overflow-hidden rounded-3xl border border-brand-white/15 bg-brand-white/[0.03] p-6 sm:p-10">
                    <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
                      <div className="space-y-4 lg:col-span-5">
                        {cs.coverImageUrl ? (
                          <div className="overflow-hidden rounded-2xl border border-brand-white/15 bg-brand-indigo/30">
                            <img
                              src={cs.coverImageUrl}
                              alt={title}
                              loading="lazy"
                              className="aspect-[16/11] w-full object-cover"
                            />
                          </div>
                        ) : (
                          <div className="flex aspect-[16/11] items-center justify-center rounded-2xl border border-brand-white/15 bg-gradient-to-br from-brand-indigo to-brand-charcoal">
                            <span className="text-sm font-bold text-brand-sky">
                              MK · {category}
                            </span>
                          </div>
                        )}

                        <div>
                          <p className="text-xs font-semibold tracking-wider text-brand-sky uppercase">
                            {category}
                          </p>
                          <h2 className="font-display-active mt-2 text-2xl font-bold text-brand-white sm:text-3xl">
                            {title}
                          </h2>
                        </div>

                        {cs.projectSlug && (
                          <Link
                            href={`/work/${cs.projectSlug}`}
                            data-cursor="open"
                            className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-5 py-2.5 text-xs font-semibold text-brand-white transition-colors hover:bg-brand-electric"
                          >
                            <span>
                              {isRtl ? "عرض المشروع كاملاً" : "View Full Project"}
                            </span>
                            <ArrowIcon className="h-3.5 w-3.5" />
                          </Link>
                        )}
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
                        {stages.map((st) => (
                          <div
                            key={st.label}
                            className="rounded-2xl border border-brand-white/12 bg-brand-charcoal/70 p-5"
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className={`font-mono text-xs font-bold ${st.accent}`}
                              >
                                {st.num}
                              </span>
                              <h3 className="text-sm font-bold text-brand-white">
                                {st.label}
                              </h3>
                            </div>
                            <p className="font-body-active mt-2.5 text-sm text-brand-white/75">
                              {st.text ||
                                (isRtl
                                  ? "متاح للتعديل من لوحة التحكم."
                                  : "Editable from the dashboard.")}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </article>
                </EditorialReveal>
              );
            })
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
