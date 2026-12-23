import { setRequestLocale } from "next-intl/server";
import { readCmsStore } from "@/lib/cms/local-store";
import { EditorialReveal } from "@/components/motion/EditorialReveal";

export const dynamic = "force-dynamic";

export default async function MethodologyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const isRtl = locale === "ar";

  const store = await readCmsStore();
  const methodology = store.pages.methodology;
  const orderedStages = [...methodology.stages].sort(
    (a, b) => a.sortOrder - b.sortOrder
  );

  return (
    <div className="bg-brand-charcoal text-brand-white">
      {/* Header */}
      <section className="border-b border-brand-white/12 pt-36 pb-20 lg:pt-44 lg:pb-24">
        <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
          <EditorialReveal>
            <span className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
              {isRtl ? methodology.eyebrow.ar : methodology.eyebrow.en}
            </span>
            <h1 className="font-display-active mt-4 max-w-5xl text-4xl font-bold sm:text-6xl lg:text-[4.25rem]">
              {isRtl ? methodology.heading.ar : methodology.heading.en}
            </h1>
            <p className="font-body-active mt-6 max-w-3xl text-base text-brand-white/78 sm:text-xl">
              {isRtl
                ? methodology.introduction.ar
                : methodology.introduction.en}
            </p>
          </EditorialReveal>
        </div>
      </section>

      {/* Seven Creative Methodology Stages */}
      <section className="py-20 lg:py-28">
        <div className="mx-auto max-w-[1440px] space-y-8 px-6 sm:px-10 lg:px-16">
          {orderedStages.map((stage, idx) => (
            <EditorialReveal key={stage.id} delay={idx * 0.04}>
              <div className="grid gap-8 rounded-3xl border border-brand-white/12 bg-brand-white/[0.03] p-8 transition-colors hover:border-brand-electric sm:p-10 lg:grid-cols-12 lg:items-center">
                <div className="lg:col-span-2">
                  <span className="font-display-active text-5xl font-bold text-brand-orange sm:text-6xl">
                    {isRtl ? stage.numberLabelAr : stage.numberLabelEn}
                  </span>
                </div>

                <div
                  className={
                    stage.imageUrl
                      ? "space-y-4 lg:col-span-6"
                      : "space-y-4 lg:col-span-10"
                  }
                >
                  <h2 className="font-display-active text-2xl font-bold text-brand-white sm:text-4xl">
                    {isRtl ? stage.title.ar : stage.title.en}
                  </h2>
                  <p className="font-body-active whitespace-pre-line text-base text-brand-white/80 sm:text-lg">
                    {isRtl ? stage.description.ar : stage.description.en}
                  </p>
                  {(isRtl
                    ? stage.deliverableNote.ar
                    : stage.deliverableNote.en) && (
                    <div className="inline-flex items-center gap-2 rounded-full border border-brand-electric/35 bg-brand-indigo/55 px-4 py-1.5 text-xs font-semibold text-brand-sky">
                      <span>
                        {isRtl
                          ? stage.deliverableNote.ar
                          : stage.deliverableNote.en}
                      </span>
                    </div>
                  )}
                </div>

                {stage.imageUrl && (
                  <div className="overflow-hidden rounded-2xl border border-brand-white/12 lg:col-span-4">
                    <img
                      src={stage.imageUrl}
                      alt={isRtl ? stage.title.ar : stage.title.en}
                      className="aspect-[16/10] w-full object-cover"
                    />
                  </div>
                )}
              </div>
            </EditorialReveal>
          ))}
        </div>
      </section>

      {/* Core Philosophy Closing Callout */}
      <section className="bg-brand-indigo py-20 text-brand-white">
        <div className="mx-auto max-w-[1440px] px-6 text-center sm:px-10 lg:px-16">
          <p
            className={
              isRtl
                ? "font-arabic-cursive text-3xl text-brand-white sm:text-5xl"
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
