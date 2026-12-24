"use client";

import { useMemo, useState } from "react";
import { ArrowUpLeft, ArrowUpRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { CmsCategory, CmsProject } from "@/types/cms";

interface WorkArchiveClientProps {
  projects: CmsProject[];
  categories: CmsCategory[];
  locale: string;
  allFilterLabel: string;
  showFilters: boolean;
  emptyHeading: string;
  emptyBody: string;
  isPreviewMode?: boolean;
}

function resolveCover(project: CmsProject): string {
  if (project.coverImageUrl) return project.coverImageUrl;
  if (project.showcaseImages[0]) return project.showcaseImages[0];
  for (const b of project.blocks) {
    if (b.images[0]?.url) return b.images[0].url;
  }
  return "";
}

export function WorkArchiveClient({
  projects,
  categories,
  locale,
  allFilterLabel,
  showFilters,
  emptyHeading,
  emptyBody,
  isPreviewMode = false,
}: WorkArchiveClientProps) {
  const isRtl = locale === "ar";
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const ArrowIcon = isRtl ? ArrowUpLeft : ArrowUpRight;
  const previewSuffix = isPreviewMode ? "?preview=1" : "";

  const visibleCategories = useMemo(() => {
    return categories
      .filter((c) => c.visible)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [categories]);

  const filteredProjects = useMemo(() => {
    if (selectedCategory === "all") return projects;
    return projects.filter((p) => p.categorySlug === selectedCategory);
  }, [projects, selectedCategory]);

  if (projects.length === 0) {
    return (
      <div className="mt-14 rounded-3xl border border-brand-white/15 bg-brand-indigo/20 p-12 sm:p-16">
        <span className="inline-block h-2 w-2 rounded-full bg-brand-orange" />
        <h2 className="font-display-active mt-4 text-2xl font-bold text-brand-white sm:text-3xl">
          {emptyHeading}
        </h2>
        <p className="font-body-active mt-3 max-w-2xl text-sm text-brand-white/75 sm:text-base">
          {emptyBody}
        </p>
      </div>
    );
  }

  return (
    <div className="mt-12 space-y-10">
      {/* Category Filter Pills */}
      {showFilters && visibleCategories.length > 0 && (
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={cn(
              "rounded-full border px-4 py-2 text-xs font-semibold transition-colors",
              selectedCategory === "all"
                ? "border-brand-orange bg-brand-orange text-brand-white"
                : "border-brand-white/20 bg-brand-charcoal text-brand-white/75 hover:border-brand-electric"
            )}
          >
            {allFilterLabel} ({projects.length})
          </button>

          {visibleCategories.map((cat) => {
            const count = projects.filter(
              (p) => p.categorySlug === cat.slug
            ).length;
            const active = selectedCategory === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={cn(
                  "rounded-full border px-4 py-2 text-xs font-semibold transition-colors",
                  active
                    ? "border-brand-orange bg-brand-orange text-brand-white"
                    : "border-brand-white/20 bg-brand-charcoal text-brand-white/75 hover:border-brand-electric"
                )}
              >
                {isRtl ? cat.nameAr : cat.nameEn} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Editorial Projects Grid (1 col mobile / 2 col tablet / 3 col desktop) */}
      {filteredProjects.length === 0 ? (
        <div className="rounded-3xl border border-brand-electric/30 bg-brand-indigo/25 p-12 text-center sm:p-16">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-brand-orange" />
          <h2 className="font-display-active mt-4 text-2xl font-bold text-brand-white sm:text-3xl">
            {isRtl ? "قريبًا" : "Coming soon"}
          </h2>
          <p className="font-body-active mx-auto mt-2 max-w-md text-sm text-brand-white/70">
            {isRtl
              ? "نعمل حالياً على تجهيز دراسات حالة جديدة ضمن هذا التصنيف."
              : "New case studies in this category are currently being prepared."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
          {filteredProjects.map((proj) => {
            const cover = resolveCover(proj);
            const title = isRtl ? proj.titleAr : proj.titleEn;
            const category = isRtl ? proj.categoryAr : proj.categoryEn;

            return (
              <Link
                key={proj.id}
                href={`/work/${proj.slug}${previewSuffix}`}
                data-cursor="view"
                className="group flex flex-col overflow-hidden rounded-3xl border border-brand-white/12 bg-brand-white/[0.03] transition-all duration-300 hover:-translate-y-1 hover:border-brand-electric"
              >
                <div className="relative aspect-[16/11] w-full overflow-hidden bg-brand-indigo/30">
                  {cover && (
                    <img
                      src={cover}
                      alt={title}
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                  )}
                  {proj.status === "DRAFT" && (
                    <span className="absolute top-4 left-4 rounded-full bg-brand-orange px-3 py-1 text-[10px] font-bold tracking-wider text-brand-white uppercase">
                      Draft Preview
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-6">
                  <div className="flex items-center justify-between gap-3 text-xs font-semibold text-brand-sky">
                    <span>
                      {category} {proj.year ? `· ${proj.year}` : ""}
                    </span>
                    <ArrowIcon className="h-4 w-4 text-brand-orange transition-transform group-hover:-translate-y-0.5" />
                  </div>
                  <h2 className="font-display-active mt-3 text-xl font-bold text-brand-white transition-colors group-hover:text-brand-sky sm:text-2xl">
                    {title}
                  </h2>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
