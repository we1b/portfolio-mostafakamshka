"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { ArrowUpLeft, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import {
  computeCabinetStackLayout,
  FileCabinetFolderSheet,
  FOLDER_BRAND_THEMES,
  FOLDER_COLOR_CYCLE,
  formatConciseTabLabel,
} from "@/components/folders/FileCabinetFolderSheet";
import { cn } from "@/lib/utils";
import type { CmsCaseStudyEntry } from "@/types/cms";

export function CaseStudyFoldersDeck({
  studies,
  locale,
  isAdminPreview = false,
}: {
  studies: CmsCaseStudyEntry[];
  locale: string;
  isAdminPreview?: boolean;
}) {
  const isRtl = locale === "ar";
  const ArrowIcon = isRtl ? ArrowUpLeft : ArrowUpRight;

  const visibleStudies = useMemo(
    () =>
      (studies || [])
        .filter((s) => s.visible)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [studies]
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [pullingIndex, setPullingIndex] = useState<number | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const pullTimerRef = useRef<number | null>(null);
  const dragRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => {
      mq.removeEventListener("change", handler);
      if (pullTimerRef.current) window.clearTimeout(pullTimerRef.current);
    };
  }, []);

  const total = visibleStudies.length;
  const safeActive = total > 0 ? activeIndex % total : 0;
  const tabHeight = isAdminPreview ? 34 : 40;

  const placements = useMemo(
    () =>
      computeCabinetStackLayout({
        total,
        activeIndex: safeActive,
        isRtl,
        isAdminPreview,
        tabHeight,
      }),
    [total, safeActive, isRtl, isAdminPreview, tabHeight]
  );

  if (total === 0) return null;

  const selectFolder = (nextIdx: number) => {
    const norm = ((nextIdx % total) + total) % total;
    if (norm === safeActive) return;

    if (pullTimerRef.current) {
      window.clearTimeout(pullTimerRef.current);
      pullTimerRef.current = null;
    }

    if (reducedMotion) {
      setActiveIndex(norm);
      setHoveredIndex(null);
      setPullingIndex(null);
      return;
    }

    // Two-stage physical pull-out & bring-to-front transition (no z-index clipping)
    setPullingIndex(norm);
    setHoveredIndex(null);
    pullTimerRef.current = window.setTimeout(() => {
      setActiveIndex(norm);
      setPullingIndex(null);
      pullTimerRef.current = null;
    }, 175);
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (total <= 1) return;
    dragRef.current = { x: e.clientX, y: e.clientY, active: true };
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || total <= 1) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    dragRef.current.active = false;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      if (isRtl) {
        selectFolder(dx > 0 ? safeActive + 1 : safeActive - 1);
      } else {
        selectFolder(dx < 0 ? safeActive + 1 : safeActive - 1);
      }
    }
  };

  const formatNum = (idx: number) => {
    const s = String(idx + 1).padStart(2, "0");
    return isRtl ? s.replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]) : s;
  };

  const maxStackYUp = placements.reduce((m, p) => Math.max(m, p.yUpPx), 0);
  const frontSheetHeight = isAdminPreview ? 390 : 570;
  const hoverHeadroom = total > 1 ? (isAdminPreview ? 18 : 24) : 8;
  const deckHeight = frontSheetHeight + maxStackYUp + hoverHeadroom;

  const activeStudy = visibleStudies[safeActive];
  const activeTitle = isRtl ? activeStudy.titleAr : activeStudy.titleEn;

  return (
    <div className="space-y-7">
      {/* Stacked 3D Filing-Cabinet Deck */}
      <div
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onMouseLeave={() => {
          setHoveredIndex(null);
        }}
        style={{ height: `${deckHeight}px` }}
        className="relative mx-auto w-full select-none"
      >
        {visibleStudies.map((cs, idx) => {
          const placement = placements[idx];
          if (!placement) return null;

          const colorKey =
            cs.folderColor || FOLDER_COLOR_CYCLE[idx % FOLDER_COLOR_CYCLE.length];
          const theme = FOLDER_BRAND_THEMES[colorKey] || FOLDER_BRAND_THEMES.orange;

          const title = isRtl ? cs.titleAr : cs.titleEn;
          const shortTabTitle = formatConciseTabLabel(title, isRtl ? 22 : 24);
          const category = isRtl ? cs.categoryAr : cs.categoryEn;
          const problem = isRtl ? cs.problemAr : cs.problemEn;
          const thinking = isRtl ? cs.thinkingAr : cs.thinkingEn;
          const solution = isRtl ? cs.solutionAr : cs.solutionEn;
          const result = isRtl ? cs.resultAr : cs.resultEn;

          const points = [
            { label: isRtl ? "٠١ · المشكلة" : "01 · Problem", text: problem },
            { label: isRtl ? "٠٢ · التفكير" : "02 · Thinking", text: thinking },
            { label: isRtl ? "٠٣ · الحل" : "03 · Solution", text: solution },
            { label: isRtl ? "٠٤ · النتيجة" : "04 · Result", text: result },
          ];

          return (
            <FileCabinetFolderSheet
              key={cs.id}
              colorKey={colorKey}
              tabNumber={formatNum(idx)}
              tabTitle={shortTabTitle}
              tabFullTitle={title}
              tabHeight={tabHeight}
              visualCol={placement.visualCol}
              numCols={placement.numCols}
              isFront={placement.isFront}
              isPulling={pullingIndex === idx}
              isHoveredBack={!placement.isFront && hoveredIndex === idx}
              yUpPx={placement.yUpPx}
              scale={placement.scale}
              zIndex={placement.zIndex}
              reducedMotion={reducedMotion}
              className={
                isAdminPreview
                  ? "h-[390px]"
                  : "h-[550px] sm:h-[610px] lg:h-[545px]"
              }
              onHoverStart={() => {
                if (!placement.isFront && pullingIndex === null) {
                  setHoveredIndex(idx);
                }
              }}
              onHoverEnd={() => {
                if (hoveredIndex === idx) setHoveredIndex(null);
              }}
              onTabClick={() => selectFolder(idx)}
            >
              <div
                className={cn(
                  "flex h-full w-full flex-col justify-between",
                  isAdminPreview ? "p-5" : "p-5 sm:p-7 lg:p-9"
                )}
              >
                <div className="grid h-full items-stretch gap-5 lg:grid-cols-12 lg:gap-7">
                  {/* Text & 4 Case Study Pillars */}
                  <div className="flex flex-col justify-between gap-4 lg:col-span-7">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span
                            className={cn(
                              "rounded-full border px-3 py-0.5 font-mono text-xs font-bold",
                              theme.badgeClass
                            )}
                          >
                            {formatNum(idx)}
                          </span>
                          <span
                            className={cn(
                              "text-xs font-bold tracking-wider uppercase",
                              theme.accentTextClass
                            )}
                          >
                            {category}
                          </span>
                        </div>

                        {cs.projectSlug && !isAdminPreview && (
                          <Link
                            href={`/work/${cs.projectSlug}`}
                            data-cursor="open"
                            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-brand-charcoal/75 px-4 py-1.5 text-xs font-bold text-brand-white transition-all hover:border-brand-orange hover:bg-brand-charcoal"
                          >
                            <span>
                              {isRtl ? "افتح المشروع بالكامل" : "Open Full Project"}
                            </span>
                            <ArrowIcon className="h-3.5 w-3.5" />
                          </Link>
                        )}
                      </div>

                      <h2
                        className={cn(
                          "font-display-active line-clamp-2 font-bold text-brand-white drop-shadow-sm",
                          isAdminPreview
                            ? "text-xl sm:text-2xl"
                            : "text-2xl sm:text-3xl lg:text-[2.15rem] lg:leading-tight"
                        )}
                      >
                        {title}
                      </h2>
                    </div>

                    <div className="grid gap-2.5 sm:grid-cols-2 sm:gap-3">
                      {points.map((pt) => (
                        <div
                          key={pt.label}
                          className={cn(
                            "rounded-2xl border p-3 backdrop-blur-md sm:p-3.5",
                            theme.cardSurfaceClass
                          )}
                        >
                          <p className="text-[11px] font-bold tracking-wider text-brand-sky uppercase">
                            {pt.label}
                          </p>
                          <p
                            className={cn(
                              "font-body-active mt-1 text-xs leading-relaxed text-brand-white/95",
                              isAdminPreview ? "line-clamp-2" : "line-clamp-3 sm:text-[13px]"
                            )}
                          >
                            {pt.text ||
                              (isRtl
                                ? "قابل للتعديل من لوحة التحكم"
                                : "Editable from dashboard")}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Cover / Editorial Studio Plate (object-contain over blurred backdrop so artwork never crops) */}
                  <div className="relative hidden overflow-hidden rounded-2xl border border-white/25 bg-brand-charcoal/70 shadow-2xl sm:block sm:h-[155px] lg:col-span-5 lg:h-full">
                    {cs.coverImageUrl ? (
                      <>
                        <img
                          src={cs.coverImageUrl}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          draggable={false}
                          className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-2xl"
                        />
                        <img
                          src={cs.coverImageUrl}
                          alt={title}
                          loading={placement.isFront ? "eager" : "lazy"}
                          draggable={false}
                          className="relative z-10 h-full w-full object-contain p-2.5"
                        />
                      </>
                    ) : (
                      <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-gradient-to-br from-brand-charcoal/90 via-brand-indigo/85 to-brand-charcoal/95 p-6">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-brand-sky/40 bg-brand-electric/15 text-xs font-bold text-brand-sky">
                            MK
                          </span>
                          <span className="font-mono text-xs font-semibold text-brand-white/50">
                            CASE · {formatNum(idx)}
                          </span>
                        </div>

                        <div className="space-y-2">
                          <p className="text-[11px] font-semibold tracking-widest text-brand-orange uppercase">
                            {category}
                          </p>
                          <p className="font-display-active line-clamp-2 text-lg font-bold text-brand-white sm:text-xl">
                            {title}
                          </p>
                          <p
                            className={
                              isRtl
                                ? "font-arabic-palestine pt-1 text-lg text-brand-sky/90"
                                : "text-xs font-medium text-brand-sky/90 italic"
                            }
                          >
                            {isRtl
                              ? "التصميم العظيم يبدأ بالفهم."
                              : "“Great design starts with understanding.”"}
                          </p>
                        </div>

                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -bottom-6 end-3 font-mono text-8xl font-black text-white/[0.06]"
                        >
                          {formatNum(idx)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </FileCabinetFolderSheet>
          );
        })}
      </div>

      {/* Bottom Active Folder Caption & Switcher Bar (matching "Folder Name" below the folder in the reference video) */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand-white/10 bg-brand-white/[0.03] px-5 py-3.5">
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-brand-orange/20 px-2.5 py-0.5 font-mono text-xs font-bold text-brand-orange">
            {formatNum(safeActive)} / {formatNum(total - 1)}
          </span>
          <p className="font-display-active text-sm font-bold text-brand-white sm:text-base">
            {activeTitle}
          </p>
        </div>

        {total > 1 && (
          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-1.5 sm:flex">
              {visibleStudies.map((cs, idx) => (
                <button
                  key={`cs-pill-${cs.id}`}
                  type="button"
                  onClick={() => selectFolder(idx)}
                  aria-label={`Select folder ${idx + 1}`}
                  className={cn(
                    "h-2 rounded-full transition-all",
                    idx === safeActive
                      ? "w-7 bg-brand-orange"
                      : "w-2 bg-brand-white/25 hover:bg-brand-sky"
                  )}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => selectFolder(safeActive - 1)}
              aria-label="Previous case study"
              className="rounded-full border border-brand-white/20 bg-brand-charcoal p-2 text-brand-white transition-colors hover:border-brand-orange"
            >
              {isRtl ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => selectFolder(safeActive + 1)}
              aria-label="Next case study"
              className="rounded-full border border-brand-white/20 bg-brand-charcoal p-2 text-brand-white transition-colors hover:border-brand-orange"
            >
              {isRtl ? (
                <ChevronLeft className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
