"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpLeft, ArrowUpRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { CmsCategory } from "@/types/cms";

interface ServicesTiltedCardsSectionProps {
  categories: CmsCategory[];
  locale: string;
  hoverDurationMs?: number;
  isAdminPreview?: boolean;
}

export function ServicesTiltedCardsSection({
  categories,
  locale,
  hoverDurationMs = 420,
  isAdminPreview = false,
}: ServicesTiltedCardsSectionProps) {
  const isRtl = locale === "ar";
  const ArrowIcon = isRtl ? ArrowUpLeft : ArrowUpRight;

  const visibleCategories = useMemo(
    () =>
      (categories || [])
        .filter((c) => c.visible)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [categories]
  );

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  if (visibleCategories.length === 0) return null;

  const activeCategory = visibleCategories.find((c) => c.id === hoveredId) || null;
  const displayHeadline = activeCategory
    ? isRtl
      ? activeCategory.nameAr
      : activeCategory.nameEn
    : isRtl
      ? "الخدمات والتصنيفات"
      : "SERVICES";

  return (
    <section
      className={cn(
        "relative overflow-hidden bg-brand-indigo text-brand-white",
        isAdminPreview
          ? "rounded-2xl border border-brand-electric/35 p-6"
          : "border-t border-brand-white/10 py-20 lg:py-28"
      )}
    >
      <div className={cn(!isAdminPreview && "mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16")}>
        {/* Dynamic Giant Display Header */}
        <div className="mb-12 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-white/20 bg-brand-charcoal/50 px-4 py-1.5 text-xs font-semibold text-brand-sky">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-orange" />
            <span>
              {activeCategory
                ? isRtl
                  ? "اضغط لاستكشاف أعمال هذا القسم"
                  : "Click to explore work in this discipline"
                : isRtl
                  ? "مرّر على البطاقات لاستكشاف الخدمات"
                  : "Hover or tap cards to explore"}
            </span>
          </div>

          <h2 className="font-display-active mt-5 text-4xl font-bold tracking-tight text-brand-white transition-all duration-300 sm:text-6xl lg:text-7xl">
            {displayHeadline}
          </h2>
        </div>

        {/* Tilted Cards Fan Row (Desktop perspective row / Mobile smooth horizontal swipe) */}
        <div
          style={{ perspective: "1300px" }}
          className="flex snap-x snap-mandatory items-end gap-4 overflow-x-auto px-2 pt-10 pb-6 md:justify-center md:gap-0 md:overflow-visible"
        >
          {visibleCategories.map((cat, idx) => {
            const isHovered = hoveredId === cat.id;
            const title = isRtl ? cat.nameAr : cat.nameEn;
            const tiltSign = isRtl ? 1 : -1;

            const cardTransform = reducedMotion
              ? isHovered
                ? "translateY(-8px)"
                : "none"
              : isHovered
                ? "translate3d(0, -28px, 40px) rotateY(0deg) rotateZ(0deg) scale(1.05)"
                : `translate3d(0, 0, 0) rotateY(${tiltSign * 18}deg) rotateZ(${tiltSign * 3}deg)`;

            const cardInner = (
              <div
                onMouseEnter={() => setHoveredId(cat.id)}
                onMouseLeave={() => setHoveredId(null)}
                onFocus={() => setHoveredId(cat.id)}
                onBlur={() => setHoveredId(null)}
                style={{
                  transform: cardTransform,
                  transition: reducedMotion
                    ? "border-color 200ms ease"
                    : `transform ${hoverDurationMs}ms cubic-bezier(0.22, 1, 0.36, 1), border-color 300ms ease, box-shadow 300ms ease`,
                  transformStyle: "preserve-3d",
                }}
                className={cn(
                  "group relative flex h-[280px] w-[200px] shrink-0 snap-center flex-col justify-between overflow-hidden rounded-2xl border bg-brand-charcoal p-5 shadow-2xl sm:h-[310px] sm:w-[220px] md:-mx-3",
                  isHovered
                    ? "z-30 border-brand-orange shadow-[0_25px_60px_rgba(0,0,0,0.65)]"
                    : "z-10 border-brand-white/15 hover:z-30"
                )}
              >
                {/* Category Cover Image */}
                {cat.coverImageUrl ? (
                  <img
                    src={cat.coverImageUrl}
                    alt={title}
                    loading="lazy"
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55 transition-all duration-500 group-hover:scale-105 group-hover:opacity-85"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-br from-brand-indigo/85 via-brand-charcoal to-brand-charcoal"
                  />
                )}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-brand-charcoal via-brand-charcoal/45 to-brand-charcoal/20"
                />

                {/* Top row: index + arrow */}
                <div className="relative z-10 flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-brand-sky">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span
                    className={cn(
                      "inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors",
                      isHovered
                        ? "border-brand-orange bg-brand-orange text-brand-white"
                        : "border-brand-white/25 bg-brand-charcoal/60 text-brand-white/80"
                    )}
                  >
                    <ArrowIcon className="h-4 w-4" />
                  </span>
                </div>

                {/* Bottom row: category name */}
                <div className="relative z-10 space-y-1">
                  <p className="font-display-active text-lg font-bold text-brand-white sm:text-xl">
                    {title}
                  </p>
                  <p className="text-[11px] font-semibold text-brand-sky opacity-85">
                    {isRtl ? "عرض الأعمال" : "View Work"}
                  </p>
                </div>
              </div>
            );

            if (isAdminPreview) {
              return <div key={cat.id}>{cardInner}</div>;
            }

            return (
              <Link
                key={cat.id}
                href={`/work?category=${encodeURIComponent(cat.slug)}`}
                data-cursor="open"
                className="shrink-0 focus:outline-none"
              >
                {cardInner}
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
