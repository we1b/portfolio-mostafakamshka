import { setRequestLocale } from "next-intl/server";
import { readCmsStore } from "@/lib/cms/local-store";
import { resolveStackedCards } from "@/lib/cms/stacked-cards";
import { resolveVisibleFloatingCards } from "@/lib/hero/floating-cards";
import { WorkHeroHeader } from "@/components/work/WorkHeroHeader";
import { WorkCoverflowShowcase } from "@/components/work/WorkCoverflowShowcase";
import { WorkArchiveClient } from "@/components/work/WorkArchiveClient";
import { PosterFanShowcase } from "@/components/work/PosterFanShowcase";
import { DesignsMasonrySection } from "@/components/work/DesignsMasonrySection";
import type { CmsStackedCardItem } from "@/types/cms";

export const dynamic = "force-static";

export default async function WorkPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const isRtl = locale === "ar";
  const store = await readCmsStore();
  const work = store.pages.work;

  const isAdminPreview = false;

  const headerVisual = work.headerVisual || {
    imageUrl: "/uploads/site/hero-editorial-1920w.webp",
    highResImageUrl: "/uploads/site/hero-editorial-2560w.webp",
    mobileImageUrl: "/uploads/site/hero-editorial-1280w.webp",
    altEn: work.heading.en,
    altAr: work.heading.ar,
    focalX: 65,
    focalY: 22,
    mobileFocalY: 20,
    floatingCards: [],
  };

  // Resolve up to 3 coverflow cards: dashboard selection first, falling back to published projects
  const chosenCards: CmsStackedCardItem[] = resolveVisibleFloatingCards(
    headerVisual.floatingCards
  )
    .slice(0, 3)
    .map((c, idx) => ({
      id: c.id,
      imageUrl: c.imageUrl,
      titleEn: c.titleEn,
      titleAr: c.titleAr,
      subtitleEn: c.subtitleEn || "",
      subtitleAr: c.subtitleAr || "",
      href: c.href || "/work",
      visible: true,
      sortOrder: idx,
    }));

  const threeCoverflowCards =
    chosenCards.length > 0
      ? chosenCards
      : resolveStackedCards(store.stackedCards, store.projects).slice(0, 3);

  const visibleProjects = store.projects
    .filter((p) => p.status === "PUBLISHED")
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <div className="min-h-[80vh] bg-brand-charcoal text-brand-white">
      {isAdminPreview && (
        <div className="sticky top-16 z-30 border-b border-brand-orange/45 bg-brand-indigo/95 px-6 py-2 text-xs backdrop-blur-md">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between">
            <span className="font-semibold text-brand-orange">
              Admin Preview Mode — Draft & Published Projects Visible
            </span>
            <a href="/admin" className="text-brand-sky hover:text-brand-orange">
              Return to /admin →
            </a>
          </div>
        </div>
      )}

      {/* 1. Personal-Branding Header Image (No floating cards) */}
      <WorkHeroHeader
        locale={locale}
        eyebrow={isRtl ? work.eyebrow.ar : work.eyebrow.en}
        heading={isRtl ? work.heading.ar : work.heading.en}
        description={isRtl ? work.description.ar : work.description.en}
        headerVisual={headerVisual}
      />

      {/* 2. Sole Project Display: 3-Card Coverflow (Scroll-Driven Flip, No Grid Below) */}
      {threeCoverflowCards.length > 0 ? (
        <WorkCoverflowShowcase
          cards={threeCoverflowCards}
          locale={locale}
          animationConfig={headerVisual.coverflowAnimation}
        />
      ) : (
        <section className="py-16 lg:py-24">
          <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
            <div className="w-full rounded-3xl border border-brand-white/15 bg-brand-indigo/20 p-12 sm:p-16">
              <span className="inline-block h-2 w-2 rounded-full bg-brand-orange" />
              <h2 className="font-display-active mt-4 text-2xl font-bold text-brand-white sm:text-3xl">
                {isRtl ? work.emptyStateHeading.ar : work.emptyStateHeading.en}
              </h2>
              <p className="font-body-active mt-3 max-w-2xl text-sm text-brand-white/75 sm:text-base">
                {isRtl ? work.emptyStateBody.ar : work.emptyStateBody.en}
              </p>
            </div>
          </div>
        </section>
      )}
      {/* 2B. Filterable Projects Archive Grid (Ordered per category from /admin) */}
      <section className="border-t border-brand-white/10 py-16 lg:py-24">
        <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
          <WorkArchiveClient
            projects={visibleProjects}
            categories={store.categories}
            locale={locale}
            allFilterLabel={
              isRtl ? work.allFilterLabel.ar : work.allFilterLabel.en
            }
            showFilters={work.showCategoryFilters}
            emptyHeading={
              isRtl ? work.emptyStateHeading.ar : work.emptyStateHeading.en
            }
            emptyBody={isRtl ? work.emptyStateBody.ar : work.emptyStateBody.en}
            isPreviewMode={isAdminPreview}
          />
        </div>
      </section>

      {/* 3. Poster Designs Fanning Stack Showcase */}
      <PosterFanShowcase
        designs={store.designs || []}
        locale={locale}
        motionConfig={store.showcaseMotion}
      />

      {/* 4. Pinterest Masonry Handmade Designs Gallery */}
      <DesignsMasonrySection
        designs={store.designs || []}
        locale={locale}
        interactionConfig={store.interactionConfig}
      />
    </div>
  );
}
