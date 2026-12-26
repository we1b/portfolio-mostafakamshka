"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpLeft, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { CmsProject } from "@/types/cms";

interface WorkCurvedRibbonProps {
  projects: CmsProject[];
  locale: string;
  previewSuffix?: string;
}

function resolveCover(project: CmsProject): string {
  if (project.coverImageUrl) return project.coverImageUrl;
  if (project.showcaseImages[0]) return project.showcaseImages[0];
  for (const b of project.blocks) {
    if (b.images[0]?.url) return b.images[0].url;
  }
  return "";
}

export function WorkCurvedRibbon({
  projects,
  locale,
  previewSuffix = "",
}: WorkCurvedRibbonProps) {
  const isRtl = locale === "ar";
  const ArrowIcon = isRtl ? ArrowUpLeft : ArrowUpRight;

  // Preserve dashboard sortOrder
  const ribbonProjects = useMemo(() => projects.slice(0, 9), [projects]);

  const [reducedMotion, setReducedMotion] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [scrollSettleFactor, setScrollSettleFactor] = useState(0); // 0 = curved, 1 = flat settled into grid
  const [activeFloatIndex, setActiveFloatIndex] = useState(0);

  const sectionRef = useRef<HTMLDivElement>(null);
  const phaseRef = useRef(0);
  const targetOffsetRef = useRef(0);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  // Center initial index cleanly
  useEffect(() => {
    const mid = Math.floor((ribbonProjects.length - 1) / 2);
    phaseRef.current = mid;
    targetOffsetRef.current = mid;
    setActiveFloatIndex(mid);
  }, [ribbonProjects.length]);

  // Smooth continuous drift along the curved ribbon track (Desktop >= 768px)
  useEffect(() => {
    if (reducedMotion || ribbonProjects.length <= 1) return;

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!hovered) {
        targetOffsetRef.current += dt * 0.22;
      }

      const diff = targetOffsetRef.current - phaseRef.current;
      phaseRef.current += diff * Math.min(1, dt * 6);
      setActiveFloatIndex(phaseRef.current);

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [reducedMotion, hovered, ribbonProjects.length]);

  // Settle arc smoothly toward aligned grid geometry as user scrolls down toward the grid
  useEffect(() => {
    if (reducedMotion) {
      setScrollSettleFactor(0.45);
      return;
    }

    let rafId = 0;
    const measureScroll = () => {
      rafId = 0;
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      // As ribbon moves past upper 35% of viewport toward leaving screen, ease settle factor 0 -> 1
      const progress = Math.max(0, Math.min(1, (220 - rect.top) / 360));
      setScrollSettleFactor(progress);
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(measureScroll);
    };

    measureScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  if (ribbonProjects.length === 0) return null;

  const shiftManual = (delta: number) => {
    targetOffsetRef.current += delta;
    if (reducedMotion) {
      phaseRef.current = targetOffsetRef.current;
      setActiveFloatIndex(targetOffsetRef.current);
    }
  };

  const total = ribbonProjects.length;
  const dirSign = isRtl ? -1 : 1;
  const curveStrength = 1 - scrollSettleFactor * 0.72; // flattens cleanly as it settles toward grid

  return (
    <div ref={sectionRef} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="h-2 w-2 rounded-full bg-brand-orange" />
          <span className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
            {isRtl ? "استعراض المشاريع" : "Featured Flow"}
          </span>
        </div>

        {/* Desktop controls */}
        {total > 1 && (
          <div className="hidden items-center gap-2 md:flex">
            <button
              type="button"
              onClick={() => shiftManual(isRtl ? 1 : -1)}
              aria-label={isRtl ? "السابق" : "Previous project"}
              className="rounded-full border border-brand-white/20 bg-brand-charcoal/80 p-2 text-brand-white transition-colors hover:border-brand-sky hover:text-brand-sky"
            >
              {isRtl ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => shiftManual(isRtl ? -1 : 1)}
              aria-label={isRtl ? "التالي" : "Next project"}
              className="rounded-full border border-brand-white/20 bg-brand-charcoal/80 p-2 text-brand-white transition-colors hover:border-brand-sky hover:text-brand-sky"
            >
              {isRtl ? (
                <ChevronLeft className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </button>
          </div>
        )}

        {/* Mobile swipe hint */}
        <p className="text-[11px] font-medium text-brand-white/60 md:hidden">
          {isRtl ? "اسحب لاستعراض المشاريع ←" : "Swipe projects →"}
        </p>
      </div>

      {/* DESKTOP CURVED MOVING RIBBON (md+) */}
      <div
        data-work-curved-ribbon="desktop"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="relative hidden h-[360px] w-full overflow-hidden rounded-3xl border border-brand-white/10 bg-brand-indigo/15 md:block"
        style={{ perspective: "1200px" }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-20 w-24 bg-gradient-to-r from-brand-charcoal to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-20 w-24 bg-gradient-to-l from-brand-charcoal to-transparent"
        />

        <div className="relative flex h-full w-full items-center justify-center">
          {ribbonProjects.map((proj, idx) => {
            // Wrap relative distance seamlessly for continuous conveyor
            let rel = (idx - activeFloatIndex) % total;
            if (rel > total / 2) rel -= total;
            if (rel < -total / 2) rel += total;
            // Handle edge for 2 items nicely
            if (total === 2 && idx === 1) {
              rel = rel > 0.5 ? rel - 2 : rel < -0.5 ? rel + 2 : rel;
            }

            const absRel = Math.abs(rel);
            const isVisible = absRel <= 2.9;

            const txPct = rel * 108 * dirSign;
            const tyPx = absRel * absRel * 16 * curveStrength;
            const rotY = -rel * 9.5 * dirSign * curveStrength;
            const rotZ = rel * 1.9 * dirSign * curveStrength;
            const scale = Math.max(0.78, 1 - absRel * 0.065 * curveStrength);
            const opacity = isVisible
              ? Math.max(0.28, 1 - absRel * 0.22)
              : 0;
            const zIndex = Math.round(30 - absRel * 5);

            const cover = resolveCover(proj);
            const title = isRtl ? proj.titleAr : proj.titleEn;
            const category = isRtl ? proj.categoryAr : proj.categoryEn;

            return (
              <div
                key={proj.id}
                data-ribbon-card={proj.id}
                style={{
                  zIndex,
                  opacity,
                  transform: `translate3d(${txPct}%, ${tyPx}px, 0) scale(${scale}) rotateY(${rotY}deg) rotateZ(${rotZ}deg)`,
                  transformStyle: "preserve-3d",
                  pointerEvents: absRel < 2.2 ? "auto" : "none",
                }}
                className="absolute w-[250px] lg:w-[280px]"
              >
                <Link
                  href={`/work/${proj.slug}${previewSuffix}`}
                  data-cursor="view"
                  className="group block overflow-hidden rounded-2xl border border-brand-white/15 bg-brand-charcoal shadow-2xl transition-colors duration-300 hover:border-brand-electric"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-brand-indigo/35">
                    {cover ? (
                      <img
                        src={cover}
                        alt={title}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-indigo to-brand-charcoal text-xs font-bold text-brand-sky">
                        MK
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-brand-sky">
                      <span className="truncate">
                        {category} {proj.year ? `· ${proj.year}` : ""}
                      </span>
                      <ArrowIcon className="h-3.5 w-3.5 shrink-0 text-brand-orange" />
                    </div>
                    <p className="font-display-active mt-1.5 truncate text-base font-bold text-brand-white group-hover:text-brand-sky">
                      {title}
                    </p>
                  </div>
                </Link>
              </div>
            );
          })}
        </div>
      </div>

      {/* MOBILE HORIZONTAL SWIPE ROW (< 768px) */}
      <div
        data-work-curved-ribbon="mobile"
        className="-mx-6 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-6 pb-3 md:hidden"
      >
        {ribbonProjects.map((proj) => {
          const cover = resolveCover(proj);
          const title = isRtl ? proj.titleAr : proj.titleEn;
          const category = isRtl ? proj.categoryAr : proj.categoryEn;
          return (
            <Link
              key={proj.id}
              href={`/work/${proj.slug}${previewSuffix}`}
              data-cursor="view"
              className={cn(
                "group w-[76vw] max-w-[290px] shrink-0 snap-start overflow-hidden rounded-2xl border border-brand-white/15 bg-brand-white/[0.03] transition-colors hover:border-brand-electric"
              )}
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-brand-indigo/30">
                {cover ? (
                  <img
                    src={cover}
                    alt={title}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-indigo to-brand-charcoal text-xs font-bold text-brand-sky">
                    MK
                  </div>
                )}
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-brand-sky">
                  <span className="truncate">
                    {category} {proj.year ? `· ${proj.year}` : ""}
                  </span>
                  <ArrowIcon className="h-3.5 w-3.5 shrink-0 text-brand-orange" />
                </div>
                <p className="font-display-active mt-1.5 truncate text-base font-bold text-brand-white">
                  {title}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
