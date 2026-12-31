"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { ArrowUpLeft, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { CmsCaseStudyEntry, CmsFolderColor } from "@/types/cms";

interface FolderPaletteStyle {
  tabBg: string;
  bodyBg: string;
  tabText: string;
  badge: string;
  accent: string;
  border: string;
}

const FOLDER_PALETTE: Record<CmsFolderColor, FolderPaletteStyle> = {
  orange: {
    tabBg: "#F77635",
    bodyBg: "linear-gradient(130deg, #F77635 0%, #f58a52 45%, #c95218 100%)",
    tabText: "text-brand-white",
    badge: "bg-brand-charcoal/40 text-brand-white",
    accent: "text-brand-white",
    border: "border-white/25",
  },
  electric: {
    tabBg: "#1E8BFC",
    bodyBg: "linear-gradient(130deg, #1E8BFC 0%, #4ba3fd 52%, #79ADFB 100%)",
    tabText: "text-brand-white",
    badge: "bg-brand-charcoal/35 text-brand-white",
    accent: "text-brand-white",
    border: "border-white/30",
  },
  indigo: {
    tabBg: "#18276B",
    bodyBg: "linear-gradient(130deg, #18276B 0%, #213c9e 55%, #1E8BFC 100%)",
    tabText: "text-brand-white",
    badge: "bg-brand-electric/30 text-brand-sky",
    accent: "text-brand-sky",
    border: "border-brand-sky/35",
  },
  charcoal: {
    tabBg: "#181A21",
    bodyBg: "linear-gradient(130deg, #181A21 0%, #202744 55%, #18276B 100%)",
    tabText: "text-brand-sky",
    badge: "bg-brand-orange/25 text-brand-orange",
    accent: "text-brand-sky",
    border: "border-brand-sky/35",
  },
};

const COLOR_CYCLE: CmsFolderColor[] = ["orange", "electric", "indigo", "charcoal"];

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
  const [reducedMotion, setReducedMotion] = useState(false);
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
    return () => mq.removeEventListener("change", handler);
  }, []);

  if (visibleStudies.length === 0) return null;

  const total = visibleStudies.length;
  const safeActive = activeIndex % total;

  const selectFolder = (nextIdx: number) => {
    const norm = ((nextIdx % total) + total) % total;
    setActiveIndex(norm);
    setHoveredIndex(null);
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

  // Staggered top tabs across the folder width (like a real file cabinet)
  const getTabOffsetPercent = (idx: number) => {
    if (total <= 1) return 0;
    const maxSpan = 64;
    const step = Math.min(22, Math.floor(maxSpan / Math.max(1, total - 1)));
    return Math.min(maxSpan, idx * step);
  };

  const stackStepY = isAdminPreview ? 34 : 46;
  const deckHeight = isAdminPreview
    ? 400 + Math.min(total - 1, 5) * 34
    : 550 + Math.min(total - 1, 5) * 46;

  return (
    <div className="space-y-6">
      {total > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-semibold text-brand-sky">
            {isRtl
              ? "اضغط على لسان أي ملف في الأعلى لإحضار دراسة الحالة للأمام"
              : "Click any folder tab on top to bring that case study forward"}
          </p>
          <div className="flex items-center gap-2">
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
        </div>
      )}

      {/* Stacked File-Cabinet Folders Deck */}
      <div
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onMouseLeave={() => setHoveredIndex(null)}
        style={{ height: `${deckHeight}px` }}
        className="relative mx-auto w-full select-none"
      >
        {visibleStudies.map((cs, idx) => {
          const offset = (idx - safeActive + total) % total;
          const isFront = offset === 0;
          const isHoveredBack = !isFront && hoveredIndex === idx;
          const colorKey = cs.folderColor || COLOR_CYCLE[idx % COLOR_CYCLE.length];
          const theme = FOLDER_PALETTE[colorKey] || FOLDER_PALETTE.orange;

          const title = isRtl ? cs.titleAr : cs.titleEn;
          const category = isRtl ? cs.categoryAr : cs.categoryEn;
          const problem = isRtl ? cs.problemAr : cs.problemEn;
          const thinking = isRtl ? cs.thinkingAr : cs.thinkingEn;
          const solution = isRtl ? cs.solutionAr : cs.solutionEn;
          const result = isRtl ? cs.resultAr : cs.resultEn;

          const baseTranslateY = -offset * stackStepY;
          const translateY = baseTranslateY - (isHoveredBack ? 10 : 0);
          const scale = Math.max(0.84, 1 - offset * 0.038);
          const zIndex = total - offset + 10;
          const tabOffset = getTabOffsetPercent(idx);

          const points = [
            { label: isRtl ? "المشكلة" : "Problem", text: problem },
            { label: isRtl ? "التفكير" : "Thinking", text: thinking },
            { label: isRtl ? "الحل" : "Solution", text: solution },
            { label: isRtl ? "النتيجة" : "Result", text: result },
          ];

          return (
            <div
              key={cs.id}
              onMouseEnter={() => {
                if (!isFront) setHoveredIndex(idx);
              }}
              onMouseLeave={() => {
                if (hoveredIndex === idx) setHoveredIndex(null);
              }}
              onClick={() => {
                if (!isFront) selectFolder(idx);
              }}
              style={{
                zIndex,
                transform: `translate3d(0, ${translateY}px, 0) scale(${scale})`,
                transformOrigin: "center bottom",
                transition: reducedMotion
                  ? "opacity 150ms ease"
                  : "transform 680ms cubic-bezier(0.22, 1, 0.36, 1), filter 400ms ease",
                filter: isFront
                  ? "brightness(1)"
                  : isHoveredBack
                    ? "brightness(0.98)"
                    : `brightness(${Math.max(0.76, 1 - offset * 0.06)})`,
              }}
              className={cn(
                "absolute inset-x-0 bottom-0",
                isAdminPreview ? "h-[365px]" : "h-[520px] sm:h-[510px]",
                !isFront && "cursor-pointer"
              )}
            >
              {/* Seamless Top Folder Tab fused to body */}
              <div className="relative z-20 flex w-full">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    selectFolder(idx);
                  }}
                  style={{
                    backgroundColor: theme.tabBg,
                    ...(isRtl
                      ? { marginRight: `${tabOffset}%` }
                      : { marginLeft: `${tabOffset}%` }),
                  }}
                  className={cn(
                    "relative -mb-[2px] inline-flex items-center gap-2 rounded-t-2xl border-x border-t px-5 py-2.5 text-xs font-bold tracking-wide shadow-[0_-6px_18px_rgba(0,0,0,0.35)] transition-transform sm:px-6 sm:text-sm",
                    theme.border,
                    theme.tabText
                  )}
                >
                  <span className="font-mono text-[11px] opacity-85">
                    {formatNum(idx)}
                  </span>
                  <span className="max-w-[145px] truncate sm:max-w-[210px]">
                    {title}
                  </span>
                </button>
              </div>

              {/* Seamless Folder Body */}
              <div
                style={{ background: theme.bodyBg }}
                className={cn(
                  "relative h-[calc(100%-38px)] w-full overflow-y-auto rounded-b-3xl border p-6 shadow-[0_-10px_34px_rgba(0,0,0,0.5),0_26px_70px_rgba(0,0,0,0.55)] sm:p-8",
                  tabOffset === 0
                    ? isRtl
                      ? "rounded-tl-3xl rounded-tr-none"
                      : "rounded-tr-3xl rounded-tl-none"
                    : "rounded-t-3xl",
                  theme.border
                )}
              >
                <div className="grid h-full items-center gap-6 lg:grid-cols-12">
                  {/* Left: Title + 4 Case Study Points */}
                  <div className="flex h-full flex-col justify-between space-y-4 lg:col-span-7">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span
                          className={cn(
                            "rounded-full px-3 py-1 font-mono text-xs font-bold",
                            theme.badge
                          )}
                        >
                          {formatNum(idx)}
                        </span>
                        <span
                          className={cn(
                            "text-xs font-semibold tracking-wider uppercase",
                            theme.accent
                          )}
                        >
                          {category}
                        </span>
                      </div>
                      <h2 className="font-display-active mt-3 text-2xl font-bold text-brand-white sm:text-4xl">
                        {title}
                      </h2>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      {points.map((pt) => (
                        <div
                          key={pt.label}
                          className="rounded-2xl border border-white/15 bg-brand-charcoal/45 p-3.5 backdrop-blur-sm"
                        >
                          <p className="text-[11px] font-bold tracking-wider text-brand-sky uppercase">
                            {pt.label}
                          </p>
                          <p className="font-body-active mt-1 line-clamp-3 text-xs text-brand-white/95 sm:text-sm">
                            {pt.text ||
                              (isRtl
                                ? "قابل للتعديل من لوحة التحكم"
                                : "Editable from dashboard")}
                          </p>
                        </div>
                      ))}
                    </div>

                    {cs.projectSlug && !isAdminPreview && (
                      <div>
                        <Link
                          href={`/work/${cs.projectSlug}`}
                          data-cursor="open"
                          className="inline-flex items-center gap-2 rounded-full bg-brand-charcoal/75 px-5 py-2.5 text-xs font-bold text-brand-white transition-colors hover:bg-brand-charcoal"
                        >
                          <span>
                            {isRtl ? "افتح المشروع بالكامل" : "Open Full Project"}
                          </span>
                          <ArrowIcon className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    )}
                  </div>

                  {/* Right: Cover Image */}
                  <div className="relative h-[190px] overflow-hidden rounded-2xl border border-white/25 bg-brand-charcoal/50 shadow-xl sm:h-[250px] lg:col-span-5 lg:h-full">
                    {cs.coverImageUrl ? (
                      <img
                        src={cs.coverImageUrl}
                        alt={title}
                        loading={isFront ? "eager" : "lazy"}
                        draggable={false}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-brand-charcoal/60 p-6 text-center">
                        <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 text-sm font-bold text-brand-white">
                          MK
                        </span>
                        <span className="mt-2 text-xs text-brand-white/75">
                          {title}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
