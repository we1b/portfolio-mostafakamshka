"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import {
  ArrowUpLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import {
  computeCabinetStackLayout,
  FileCabinetFolderSheet,
  FOLDER_BRAND_THEMES,
  FOLDER_COLOR_CYCLE,
  formatConciseTabLabel,
} from "@/components/folders/FileCabinetFolderSheet";
import { cn } from "@/lib/utils";
import type { CmsCategory } from "@/types/cms";

interface BrandFoldersSectionProps {
  categories: CmsCategory[];
  locale: string;
  eyebrow: string;
  heading: string;
  note?: string;
  isAdminPreview?: boolean;
}

export function BrandFoldersSection({
  categories,
  locale,
  eyebrow,
  heading,
  note,
  isAdminPreview = false,
}: BrandFoldersSectionProps) {
  const isRtl = locale === "ar";
  const ArrowIcon = isRtl ? ArrowUpLeft : ArrowUpRight;

  const folders = useMemo(() => {
    const visible = (categories || [])
      .filter(
        (c) =>
          c.visible &&
          !c.slug.toLowerCase().includes("media-buying") &&
          !c.nameEn.toLowerCase().includes("media buying")
      )
      .sort((a, b) => a.sortOrder - b.sortOrder);

    const existingCaseStudy = visible.find(
      (c) =>
        c.slug.toLowerCase() === "case-study" ||
        c.nameEn.toLowerCase() === "case study"
    );

    const caseStudyFolder: CmsCategory = {
      id: existingCaseStudy?.id || "folder-case-study-primary",
      slug: "case-study",
      nameEn: "Case Study",
      nameAr: "دراسة حالة",
      coverImageUrl: existingCaseStudy?.coverImageUrl || "",
      folderColor: existingCaseStudy?.folderColor || "orange",
      visible: true,
      sortOrder: -1,
    };

    // Include ALL visible dashboard categories so the cabinet forms a rich multi-row colorful tab stack
    const otherFolders = visible.filter((c) => c.id !== existingCaseStudy?.id);

    return [caseStudyFolder, ...otherFolders];
  }, [categories]);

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

  const total = folders.length;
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
    const normalized = ((nextIdx % total) + total) % total;
    if (normalized === safeActive) return;

    if (pullTimerRef.current) {
      window.clearTimeout(pullTimerRef.current);
      pullTimerRef.current = null;
    }

    if (reducedMotion) {
      setActiveIndex(normalized);
      setHoveredIndex(null);
      setPullingIndex(null);
      return;
    }

    // Two-stage physical pull-out & bring-to-front transition
    setPullingIndex(normalized);
    setHoveredIndex(null);
    pullTimerRef.current = window.setTimeout(() => {
      setActiveIndex(normalized);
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
  const frontSheetHeight = isAdminPreview ? 320 : 455;
  const hoverHeadroom = total > 1 ? (isAdminPreview ? 18 : 24) : 8;
  const deckHeight = frontSheetHeight + maxStackYUp + hoverHeadroom;

  const activeFolder = folders[safeActive];
  const activeFolderTitle = isRtl ? activeFolder.nameAr : activeFolder.nameEn;

  return (
    <section
      className={cn(
        "border-t border-brand-white/10 bg-brand-charcoal text-brand-white",
        isAdminPreview
          ? "rounded-2xl border border-brand-electric/35 p-6"
          : "py-24 lg:py-32"
      )}
    >
      <div
        className={cn(
          !isAdminPreview && "mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16"
        )}
      >
        {/* Header (Static — folders do NOT rise from below) */}
        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-brand-white/15 pb-8">
          <div className="max-w-2xl space-y-3">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-4 w-4 text-brand-orange" />
              <span className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
                {eyebrow}
              </span>
            </div>
            <h2
              className={cn(
                "font-display-active font-bold",
                isAdminPreview ? "text-2xl sm:text-3xl" : "text-3xl sm:text-5xl"
              )}
            >
              {heading}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {note && !isAdminPreview && (
              <p className="font-body-active max-w-sm text-sm text-brand-white/75">
                {note}
              </p>
            )}
            <p className="text-xs font-semibold text-brand-sky">
              {isRtl
                ? "اضغط على لسان أي ملف في الأعلى لإحضاره للأمام"
                : "Click any top folder tab to pull it forward"}
            </p>
          </div>
        </div>

        {/* Stacked 3D Filing-Cabinet Folders Deck */}
        <div
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onMouseLeave={() => {
            setHoveredIndex(null);
          }}
          data-cursor="drag"
          style={{ height: `${deckHeight}px` }}
          className="relative mx-auto mt-10 w-full select-none"
        >
          {folders.map((cat, idx) => {
            const placement = placements[idx];
            if (!placement) return null;

            const colorKey =
              cat.folderColor ||
              FOLDER_COLOR_CYCLE[idx % FOLDER_COLOR_CYCLE.length];
            const theme =
              FOLDER_BRAND_THEMES[colorKey] || FOLDER_BRAND_THEMES.orange;
            const title = isRtl ? cat.nameAr : cat.nameEn;
            const shortTabTitle = formatConciseTabLabel(title, isRtl ? 22 : 24);

            const interiorContent = (
              <div
                className={cn(
                  "grid h-full w-full items-stretch gap-6 md:grid-cols-12",
                  isAdminPreview ? "p-5" : "p-6 sm:p-8 lg:p-10"
                )}
              >
                {/* Left / Text Column */}
                <div className="flex flex-col justify-between md:col-span-7">
                  <div className="flex flex-wrap items-center gap-3">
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
                      {idx === 0
                        ? isRtl
                          ? "الملف الرئيسي · دراسة الحالة"
                          : "Primary File · Case Study"
                        : isRtl
                          ? "تخصص إبداعي · استوديو مصطفى كمشكاة"
                          : "Creative Discipline · Studio File"}
                    </span>
                  </div>

                  <div className="space-y-3 py-3">
                    <h3
                      className={cn(
                        "font-display-active font-bold text-brand-white drop-shadow-sm",
                        isAdminPreview
                          ? "text-2xl sm:text-3xl"
                          : "text-3xl sm:text-5xl lg:text-[3.35rem] lg:leading-tight"
                      )}
                    >
                      {title}
                    </h3>
                    <p className="max-w-lg text-xs font-medium leading-relaxed text-brand-white/90 sm:text-sm">
                      {idx === 0
                        ? isRtl
                          ? "استعراض تفصيلي لتحليل المشكلة، التفكير الاستراتيجي، الحل البصري، والنتيجة النهائية للمشاريع."
                          : "Detailed breakdown of the problem, strategic thinking, visual solution, and measurable outcome."
                        : isRtl
                          ? "من الفهم العميق للعلامة والجمهور إلى بناء نظام بصري متماسك يترك أثراً حقيقياً."
                          : "From deep brand and audience understanding to cohesive visual direction with lasting clarity."}
                    </p>
                  </div>

                  <div>
                    <span className="inline-flex items-center gap-2.5 rounded-full border border-white/25 bg-brand-charcoal/70 px-5 py-2.5 text-xs font-bold text-brand-white transition-all group-hover:border-brand-orange group-hover:bg-brand-charcoal">
                      <span>
                        {isRtl ? "افتح صفحة دراسة الحالة" : "Open Case Study Page"}
                      </span>
                      <ArrowIcon className="h-4 w-4 text-brand-orange" />
                    </span>
                  </div>
                </div>

                {/* Right / Visual Plate Column */}
                <div className="relative hidden overflow-hidden rounded-2xl border border-white/25 bg-brand-charcoal/70 shadow-2xl md:col-span-5 md:block md:h-full">
                  {cat.coverImageUrl ? (
                    <>
                      <img
                        src={cat.coverImageUrl}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        draggable={false}
                        className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-2xl"
                      />
                      <img
                        src={cat.coverImageUrl}
                        alt={title}
                        loading={placement.isFront ? "eager" : "lazy"}
                        draggable={false}
                        className="relative z-10 h-full w-full object-contain p-2.5 transition-transform duration-700 group-hover:scale-[1.03]"
                      />
                    </>
                  ) : (
                    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-gradient-to-br from-brand-charcoal/90 via-brand-indigo/85 to-brand-charcoal/95 p-6">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-brand-sky/40 bg-brand-electric/15 text-xs font-bold text-brand-sky">
                          MK
                        </span>
                        <span className="font-mono text-xs font-semibold text-brand-white/50">
                          FILE · {formatNum(idx)}
                        </span>
                      </div>

                      <div className="space-y-2">
                        <p className="text-[11px] font-semibold tracking-widest text-brand-sky uppercase">
                          {isRtl ? "استوديو مصطفى كمشكاة" : "Mustafa Kamshka Studio"}
                        </p>
                        <p className="font-display-active text-xl font-bold text-brand-white">
                          {title}
                        </p>
                        <p
                          className={
                            isRtl
                              ? "font-arabic-palestine pt-1 text-xl text-brand-white/85"
                              : "text-xs font-medium text-brand-white/80 italic"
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
            );

            return (
              <FileCabinetFolderSheet
                key={cat.id}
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
                    ? "h-[320px]"
                    : "h-[410px] sm:h-[445px] lg:h-[455px]"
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
                {placement.isFront && !isAdminPreview ? (
                  <Link
                    href="/methodology"
                    data-cursor="open"
                    className="group block h-full w-full focus:outline-none"
                  >
                    {interiorContent}
                  </Link>
                ) : (
                  <div className="h-full w-full">{interiorContent}</div>
                )}
              </FileCabinetFolderSheet>
            );
          })}
        </div>

        {/* Bottom Active Folder Caption & Controls (matching "Folder Name" below the folder in the reference video) */}
        <div className="mt-7 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand-white/10 bg-brand-white/[0.03] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-brand-orange/20 px-2.5 py-0.5 font-mono text-xs font-bold text-brand-orange">
              {formatNum(safeActive)} / {formatNum(total - 1)}
            </span>
            <p className="font-display-active text-base font-bold text-brand-white sm:text-lg">
              {activeFolderTitle}
            </p>
          </div>

          {total > 1 && (
            <div className="flex items-center gap-2">
              <div className="hidden items-center gap-1.5 sm:flex">
                {folders.map((c, idx) => (
                  <button
                    key={`fdot-${c.id}`}
                    type="button"
                    aria-label={`Folder ${idx + 1}`}
                    onClick={() => selectFolder(idx)}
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
                aria-label="Previous folder"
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
                aria-label="Next folder"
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
    </section>
  );
}
