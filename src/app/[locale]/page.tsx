import { setRequestLocale } from "next-intl/server";
import { ArrowUpRight, ArrowUpLeft, Compass, Sparkles } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { readCmsStore } from "@/lib/cms/local-store";
import { resolveStackedCards } from "@/lib/cms/stacked-cards";
import { InteractiveHero } from "@/components/hero/InteractiveHero";
import { InteractiveProjectShowcase } from "@/components/showcase/InteractiveProjectShowcase";
import { EditorialReveal } from "@/components/motion/EditorialReveal";
import { Magnetic } from "@/components/motion/Magnetic";
import { ServicesTiltedCardsSection } from "@/components/services/ServicesTiltedCardsSection";

export const dynamic = "force-static";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const isRtl = locale === "ar";
  const store = await readCmsStore();
  const home = store.pages.home;
  const methodology = store.pages.methodology;

  const isAdminPreview = false;

  const visibleProjects = store.projects
    .filter((p) => p.status === "PUBLISHED")
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const featuredProjects = visibleProjects.filter((p) => p.featured);
  const showcaseProjects =
    featuredProjects.length > 0 ? featuredProjects : visibleProjects;

  const ArrowIcon = isRtl ? ArrowUpLeft : ArrowUpRight;

  const formatNum = (idx: number) => {
    const str = String(idx + 1).padStart(2, "0");
    return isRtl
      ? str.replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)])
      : str;
  };

  return (
    <>
      {isAdminPreview && (
        <div className="sticky top-16 z-30 border-b border-brand-orange/45 bg-brand-indigo/95 px-6 py-2 text-xs backdrop-blur-md">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between">
            <span className="font-semibold text-brand-orange">
              Admin Preview Mode Active — Showing Draft & Published Showcase Projects
            </span>
            <a href="/admin" className="text-brand-sky hover:text-brand-orange">
              Return to /admin →
            </a>
          </div>
        </div>
      )}

      {/* 1. IMMERSIVE SCROLL-SYNCHRONIZED PERSONAL HERO (Live CMS Connected) */}
      <InteractiveHero
        heroConfig={store.heroConfig}
        heroCopy={home.hero}
        stackedCards={resolveStackedCards(store.stackedCards, store.projects)}
      />

      {/* 2. PERSONAL INTRODUCTION & CORE PHILOSOPHY */}
      <section className="bg-brand-white py-24 text-brand-charcoal lg:py-32">
        <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
          <EditorialReveal>
            <div className="flex items-center gap-3">
              <span className="h-2 w-2 rounded-full bg-brand-orange" />
              <p className="text-xs font-bold tracking-widest text-brand-indigo uppercase">
                {isRtl ? home.intro.label.ar : home.intro.label.en}
              </p>
            </div>
          </EditorialReveal>

          <div className="mt-10 grid gap-12 lg:grid-cols-12 lg:items-start">
            <EditorialReveal className="lg:col-span-7" delay={0.05}>
              <h2 className="font-display-active text-3xl font-bold text-brand-indigo sm:text-5xl lg:text-[3.35rem]">
                {isRtl ? home.intro.heading.ar : home.intro.heading.en}
              </h2>
            </EditorialReveal>

            <EditorialReveal className="space-y-8 lg:col-span-5" delay={0.12}>
              <p className="font-body-active whitespace-pre-line text-base text-brand-charcoal/80 sm:text-lg">
                {isRtl ? home.intro.body.ar : home.intro.body.en}
              </p>

              <div className="rounded-2xl border border-brand-indigo/15 bg-brand-indigo p-7 text-brand-white">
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
                    ? home.intro.philosophyCallout.ar
                    : home.intro.philosophyCallout.en}
                  ”
                </p>
              </div>
            </EditorialReveal>
          </div>
        </div>
      </section>

      {/* 3. INTERACTIVE LAYERED-CARD PROJECT SHOWCASE (Renders Real CMS Projects Only) */}
      {home.showcase.enabled && showcaseProjects.length > 0 && (
        <InteractiveProjectShowcase
          projects={showcaseProjects}
          locale={locale}
          eyebrow={isRtl ? home.showcase.label.ar : home.showcase.label.en}
          heading={isRtl ? home.showcase.heading.ar : home.showcase.heading.en}
          subheading={
            isRtl ? home.showcase.subheading.ar : home.showcase.subheading.en
          }
          viewAllLabel={
            isRtl
              ? home.showcase.viewAllLabel.ar
              : home.showcase.viewAllLabel.en
          }
          viewProjectLabel={
            isRtl
              ? home.showcase.viewProjectLabel.ar
              : home.showcase.viewProjectLabel.en
          }
          isPreviewMode={isAdminPreview}
        />
      )}

      {/* 4. PROFESSIONAL CAPABILITIES & POSITIONING */}
      <section className="bg-brand-indigo py-24 text-brand-white lg:py-32">
        <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
          <div className="flex flex-wrap items-end justify-between gap-6 border-b border-brand-white/15 pb-10">
            <EditorialReveal className="max-w-2xl space-y-3">
              <div className="flex items-center gap-2.5">
                <Sparkles className="h-4 w-4 text-brand-orange" />
                <span className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
                  {isRtl
                    ? home.capabilities.label.ar
                    : home.capabilities.label.en}
                </span>
              </div>
              <h2 className="font-display-active text-3xl font-bold sm:text-5xl">
                {isRtl
                  ? home.capabilities.heading.ar
                  : home.capabilities.heading.en}
              </h2>
            </EditorialReveal>

            <EditorialReveal className="max-w-md">
              <p className="font-body-active text-sm text-brand-white/75">
                {isRtl ? home.capabilities.note.ar : home.capabilities.note.en}
              </p>
            </EditorialReveal>
          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-2">
            {home.capabilities.items.map((cap, idx) => (
              <EditorialReveal key={cap.id} delay={idx * 0.06}>
                <article
                  data-cursor="explore"
                  className="group flex h-full flex-col justify-between rounded-2xl border border-brand-white/15 bg-brand-charcoal/45 p-8 transition-colors hover:border-brand-electric"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display-active text-2xl font-bold text-brand-sky">
                      {formatNum(idx)}
                    </span>
                    <span className="h-2 w-2 rounded-full bg-brand-orange transition-transform group-hover:scale-150" />
                  </div>
                  <div className="mt-10 space-y-3">
                    <h3 className="font-display-active text-2xl font-bold text-brand-white">
                      {isRtl ? cap.title.ar : cap.title.en}
                    </h3>
                    <p className="font-body-active text-sm text-brand-white/75 sm:text-base">
                      {isRtl ? cap.description.ar : cap.description.en}
                    </p>
                  </div>
                </article>
              </EditorialReveal>
            ))}
          </div>
        </div>
      </section>

      {/* 4B. SERVICES & CATEGORIES TILTED CARDS */}
      <ServicesTiltedCardsSection
        categories={store.categories}
        locale={locale}
        hoverDurationMs={store.showcaseMotion?.servicesHoverMs}
      />

      {/* 5. CREATIVE METHODOLOGY PREVIEW (Synced with 7-Stage CMS Methodology) */}
      <section className="border-t border-brand-white/10 bg-brand-charcoal py-24 text-brand-white lg:py-32">
        <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <EditorialReveal className="space-y-3">
              <div className="flex items-center gap-2.5">
                <Compass className="h-4 w-4 text-brand-orange" />
                <span className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
                  {isRtl
                    ? home.methodologyPreview.label.ar
                    : home.methodologyPreview.label.en}
                </span>
              </div>
              <h2 className="font-display-active text-3xl font-bold sm:text-5xl">
                {isRtl
                  ? home.methodologyPreview.heading.ar
                  : home.methodologyPreview.heading.en}
              </h2>
            </EditorialReveal>

            <Magnetic>
              <Link
                href="/methodology"
                data-cursor="open"
                className="inline-flex items-center gap-2 rounded-full border border-brand-white/25 px-6 py-3 text-xs font-semibold text-brand-white transition-colors hover:border-brand-sky hover:text-brand-sky"
              >
                <span>
                  {isRtl
                    ? home.methodologyPreview.ctaLabel.ar
                    : home.methodologyPreview.ctaLabel.en}
                </span>
                <ArrowIcon className="h-4 w-4" />
              </Link>
            </Magnetic>
          </div>

          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[...methodology.stages]
              .sort((a, b) => a.sortOrder - b.sortOrder)
              .slice(0, 4)
              .map((stage, idx) => (
                <EditorialReveal key={stage.id} delay={idx * 0.06}>
                  <div className="flex h-full flex-col justify-between rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-7">
                    <span className="font-display-active text-3xl font-bold text-brand-orange">
                      {isRtl ? stage.numberLabelAr : stage.numberLabelEn}
                    </span>
                    <div className="mt-8 space-y-2.5">
                      <h3 className="font-display-active text-xl font-bold text-brand-white">
                        {isRtl ? stage.title.ar : stage.title.en}
                      </h3>
                      <p className="font-body-active line-clamp-3 text-sm text-brand-white/70">
                        {isRtl ? stage.description.ar : stage.description.en}
                      </p>
                    </div>
                  </div>
                </EditorialReveal>
              ))}
          </div>
        </div>
      </section>

      {/* 6. CONTACT INVITATION SECTION */}
      <section className="bg-brand-indigo py-24 text-brand-white lg:py-32">
        <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
          <EditorialReveal className="rounded-3xl border border-brand-electric/35 bg-brand-charcoal p-10 sm:p-16 lg:p-20">
            <span className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
              {isRtl
                ? home.contactBanner.label.ar
                : home.contactBanner.label.en}
            </span>
            <h2 className="font-display-active mt-5 max-w-3xl text-3xl font-bold text-brand-white sm:text-5xl lg:text-6xl">
              {isRtl
                ? home.contactBanner.heading.ar
                : home.contactBanner.heading.en}
            </h2>
            <p className="font-body-active mt-5 max-w-xl text-base text-brand-white/75 sm:text-lg">
              {isRtl
                ? home.contactBanner.subtitle.ar
                : home.contactBanner.subtitle.en}
            </p>
            <div className="mt-9">
              <Magnetic>
                <Link
                  href={home.contactBanner.ctaHref || "/contact"}
                  data-cursor="open"
                  className="inline-flex items-center gap-3 rounded-full bg-brand-orange px-8 py-4 text-sm font-semibold text-brand-white transition-colors hover:bg-brand-electric"
                >
                  <span>
                    {isRtl
                      ? home.contactBanner.ctaLabel.ar
                      : home.contactBanner.ctaLabel.en}
                  </span>
                  <ArrowIcon className="h-4 w-4" />
                </Link>
              </Magnetic>
            </div>
          </EditorialReveal>
        </div>
      </section>
    </>
  );
}
