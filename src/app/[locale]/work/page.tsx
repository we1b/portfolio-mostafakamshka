import { setRequestLocale } from "next-intl/server";
import { readCmsStore } from "@/lib/cms/local-store";
import { InteractiveProjectShowcase } from "@/components/showcase/InteractiveProjectShowcase";
import { WorkHeroHeader } from "@/components/work/WorkHeroHeader";
import { WorkArchiveClient } from "@/components/work/WorkArchiveClient";
import { DesignsMasonrySection } from "@/components/work/DesignsMasonrySection";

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

      <WorkHeroHeader
        locale={locale}
        eyebrow={isRtl ? work.eyebrow.ar : work.eyebrow.en}
        heading={isRtl ? work.heading.ar : work.heading.en}
        description={isRtl ? work.description.ar : work.description.en}
        headerVisual={
          work.headerVisual || {
            imageUrl: "/uploads/site/hero-editorial-1920w.webp",
            highResImageUrl: "/uploads/site/hero-editorial-2560w.webp",
            mobileImageUrl: "/uploads/site/hero-editorial-1280w.webp",
            altEn: isRtl ? work.heading.ar : work.heading.en,
            altAr: work.heading.ar,
            focalX: 65,
            focalY: 22,
            mobileFocalY: 20,
            floatingCards: [],
          }
        }
      />

      {/* Optional Layered-Card Interactive Showcase on Work Page */}
      {work.showInteractiveShowcase && visibleProjects.length > 0 && (
        <InteractiveProjectShowcase
          projects={visibleProjects}
          locale={locale}
          showViewAllLink={false}
          viewProjectLabel={
            isRtl
              ? store.pages.home.showcase.viewProjectLabel.ar
              : store.pages.home.showcase.viewProjectLabel.en
          }
          isPreviewMode={isAdminPreview}
        />
      )}

      {/* Filterable Portfolio Archive Grid */}
      <section className="pb-24 lg:pb-32">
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
      {/* Pinterest Masonry Handmade Designs Gallery */}
      <DesignsMasonrySection designs={store.designs || []} locale={locale} />
    </div>
  );
}
