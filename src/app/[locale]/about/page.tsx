import { setRequestLocale } from "next-intl/server";
import { Sparkles } from "lucide-react";
import { readCmsStore } from "@/lib/cms/local-store";
import { resolveStackedCards } from "@/lib/cms/stacked-cards";
import { EditorialReveal } from "@/components/motion/EditorialReveal";
import { AnimatedStackedCards } from "@/components/motion/AnimatedStackedCards";
import { MentorsSection } from "@/components/about/MentorsSection";
import { ServicesTiltedCardsSection } from "@/components/services/ServicesTiltedCardsSection";

export const dynamic = "force-static";

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const isRtl = locale === "ar";

  const store = await readCmsStore();
  const about = store.pages.about;
  const capabilities = store.pages.home.capabilities;

  return (
    <div className="bg-brand-charcoal text-brand-white">
      {/* 1. ABOUT HERO & PORTRAIT */}
      <section className="pt-36 pb-20 lg:pt-44 lg:pb-28">
        <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
          <EditorialReveal>
            <span className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
              {isRtl ? about.eyebrow.ar : about.eyebrow.en}
            </span>
            <h1 className="font-display-active mt-4 max-w-5xl text-4xl font-bold sm:text-6xl lg:text-[4rem]">
              {isRtl ? about.heading.ar : about.heading.en}
            </h1>
          </EditorialReveal>

          <div className="mt-14 grid gap-12 lg:grid-cols-12 lg:items-start">
            {about.portraitImageUrl && (
              <EditorialReveal className="lg:col-span-5">
                <div className="overflow-hidden rounded-3xl border border-brand-white/15 bg-brand-indigo/30 shadow-2xl">
                  <img
                    src={about.portraitImageUrl}
                    alt={
                      isRtl ? about.portraitAlt.ar : about.portraitAlt.en
                    }
                    className="aspect-[4/5] w-full object-cover object-top"
                  />
                </div>
              </EditorialReveal>
            )}

            <EditorialReveal
              className={
                about.portraitImageUrl
                  ? "space-y-8 lg:col-span-7"
                  : "space-y-8 lg:col-span-10"
              }
              delay={0.08}
            >
              <p className="font-body-active whitespace-pre-line text-lg text-brand-white/88 sm:text-xl">
                {isRtl ? about.lead.ar : about.lead.en}
              </p>

              <p className="font-body-active whitespace-pre-line text-base text-brand-white/75 sm:text-lg">
                {isRtl ? about.biography.ar : about.biography.en}
              </p>

              {/* Core Philosophy Callout */}
              <div className="rounded-2xl border border-brand-electric/35 bg-brand-indigo/55 p-7">
                <p className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
                  {isRtl
                    ? store.globalSettings.studioNameAr
                    : store.globalSettings.studioNameEn}
                </p>
                <p
                  className={
                    isRtl
                      ? "font-arabic-palestine mt-3 text-3xl text-brand-white"
                      : "font-display-active mt-3 text-2xl font-bold text-brand-white"
                  }
                >
                  “
                  {isRtl
                    ? about.philosophyQuote.ar
                    : about.philosophyQuote.en}
                  ”
                </p>
              </div>

              {/* Professional Highlights */}
              {about.highlights.length > 0 && (
                <dl className="grid gap-4 pt-2 sm:grid-cols-3">
                  {about.highlights.map((hl) => (
                    <div
                      key={hl.id}
                      className="rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5"
                    >
                      <dt className="text-xs font-semibold tracking-wider text-brand-sky uppercase">
                        {isRtl ? hl.label.ar : hl.label.en}
                      </dt>
                      <dd className="mt-2 text-sm font-bold text-brand-white">
                        {isRtl ? hl.value.ar : hl.value.en}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </EditorialReveal>
          </div>
        </div>
      </section>

      {/* 2. OPTIONAL CUSTOM VISUAL SECTIONS MANAGED FROM /ADMIN */}
      {about.visualSections.length > 0 && (
        <section className="border-t border-brand-white/10 bg-brand-white py-20 text-brand-charcoal lg:py-28">
          <div className="mx-auto max-w-[1440px] space-y-20 px-6 sm:px-10 lg:px-16">
            {about.visualSections.map((sec, idx) => (
              <EditorialReveal key={sec.id}>
                <div className="grid items-center gap-10 lg:grid-cols-12">
                  {sec.imageUrl && (
                    <div
                      className={
                        idx % 2 === 1
                          ? "overflow-hidden rounded-2xl lg:order-2 lg:col-span-6"
                          : "overflow-hidden rounded-2xl lg:col-span-6"
                      }
                    >
                      <img
                        src={sec.imageUrl}
                        alt={isRtl ? sec.imageAlt.ar : sec.imageAlt.en}
                        className="w-full object-cover"
                      />
                    </div>
                  )}
                  <div
                    className={
                      sec.imageUrl
                        ? "space-y-4 lg:col-span-6"
                        : "space-y-4 lg:col-span-9"
                    }
                  >
                    <h2 className="font-display-active text-3xl font-bold text-brand-indigo sm:text-4xl">
                      {isRtl ? sec.title.ar : sec.title.en}
                    </h2>
                    <p className="font-body-active whitespace-pre-line text-base text-brand-charcoal/80 sm:text-lg">
                      {isRtl ? sec.body.ar : sec.body.en}
                    </p>
                  </div>
                </div>
              </EditorialReveal>
            ))}
          </div>
        </section>
      )}

      {/* 3. INTEGRATED CAPABILITIES (Per Architecture Rule: Services Presented in Home & About) */}
      <section className="bg-brand-indigo py-24 text-brand-white lg:py-28">
        <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
          <EditorialReveal className="flex flex-wrap items-end justify-between gap-8">
            <div className="max-w-2xl space-y-3">
              <div className="flex items-center gap-2.5">
                <Sparkles className="h-4 w-4 text-brand-orange" />
                <span className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
                  {isRtl ? capabilities.label.ar : capabilities.label.en}
                </span>
              </div>
              <h2 className="font-display-active text-3xl font-bold sm:text-5xl">
                {isRtl ? capabilities.heading.ar : capabilities.heading.en}
              </h2>
            </div>
            <AnimatedStackedCards
              cards={resolveStackedCards(store.stackedCards, store.projects)}
              locale={locale}
              variant="prominent"
              scrollRotate
            />
          </EditorialReveal>

          <div className="mt-12 grid gap-6 md:grid-cols-2">
            {capabilities.items.map((cap, idx) => (
              <EditorialReveal key={cap.id} delay={idx * 0.05}>
                <div className="rounded-2xl border border-brand-white/15 bg-brand-charcoal/50 p-8">
                  <h3 className="font-display-active text-2xl font-bold text-brand-white">
                    {isRtl ? cap.title.ar : cap.title.en}
                  </h3>
                  <p className="font-body-active mt-3 text-sm text-brand-white/75 sm:text-base">
                    {isRtl ? cap.description.ar : cap.description.en}
                  </p>
                </div>
              </EditorialReveal>
            ))}
          </div>
        </div>
      </section>

      {/* 3B. SERVICES & CATEGORIES TILTED CARDS */}
      <ServicesTiltedCardsSection
        categories={store.categories}
        locale={locale}
        hoverDurationMs={store.showcaseMotion?.servicesHoverMs}
      />

      {/* 4. PEOPLE I LEARNED FROM (Mentors — Hidden When Empty) */}
      <MentorsSection mentors={store.mentors || []} locale={locale} />
    </div>
  );
}
