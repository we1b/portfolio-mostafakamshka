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
import { cn } from "@/lib/utils";
import type { CmsCategory, CmsFolderColor } from "@/types/cms";

interface BrandFoldersSectionProps {
  categories: CmsCategory[];
  locale: string;
  eyebrow: string;
  heading: string;
  note?: string;
  isAdminPreview?: boolean;
}

interface FolderPaletteStyle {
  tabBg: string;
  bodyBg: string;
  tabText: string;
  badge: string;
  sub: string;
  border: string;
}

const FOLDER_PALETTE: Record<CmsFolderColor, FolderPaletteStyle> = {
  orange: {
    tabBg: "#F77635",
    bodyBg: "linear-gradient(130deg, #F77635 0%, #f58a52 45%, #c95218 100%)",
    tabText: "text-brand-white",
    badge: "bg-brand-charcoal/40 text-brand-white",
    sub: "text-brand-white/95",
    border: "border-white/25",
  },
  electric: {
    tabBg: "#1E8BFC",
    bodyBg: "linear-gradient(130deg, #1E8BFC 0%, #4ba3fd 52%, #79ADFB 100%)",
    tabText: "text-brand-white",
    badge: "bg-brand-charcoal/35 text-brand-white",
    sub: "text-brand-white/95",
    border: "border-white/30",
  },
  indigo: {
    tabBg: "#18276B",
    bodyBg: "linear-gradient(130deg, #18276B 0%, #213c9e 55%, #1E8BFC 100%)",
    tabText: "text-brand-white",
    badge: "bg-brand-electric/30 text-brand-sky",
    sub: "text-brand-sky",
    border: "border-brand-sky/35",
  },
  charcoal: {
    tabBg: "#181A21",
    bodyBg: "linear-gradient(130deg, #181A21 0%, #202744 55%, #18276B 100%)",
    tabText: "text-brand-sky",
    badge: "bg-brand-orange/25 text-brand-orange",
    sub: "text-brand-sky",
    border: "border-brand-sky/35",
  },
};

const COLOR_CYCLE: CmsFolderColor[] = ["orange", "electric", "indigo", "charcoal"];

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

    const otherFolders = visible
      .filter((c) => c.id !== existingCaseStudy?.id)
      .slice(0, 3);

    return [caseStudyFolder, ...otherFolders];
  }, [categories]);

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

  if (folders.length === 0) return null;

  const total = folders.length;
  const safeActive = activeIndex % total;

  const selectFolder = (nextIdx: number) => {
    const normalized = ((nextIdx % total) + total) % total;
    setActiveIndex(normalized);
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

  const getTabOffsetPercent = (idx: number) => {
    if (total <= 1) return 0;
    const maxSpan = 64;
    const step = Math.min(22, Math.floor(maxSpan / Math.max(1, total - 1)));
    return Math.min(maxSpan, idx * step);
  };

  const stackStepY = isAdminPreview ? 32 : 46;
  const deckHeight = isAdminPreview
    ? 330 + Math.min(total - 1, 4) * 32
    : 490 + Math.min(total - 1, 4) * 46;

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
        {/* Header (Static — folders do not rise from below) */}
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
            {total > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => selectFolder(safeActive - 1)}
                  aria-label="Previous folder"
                  className="rounded-full border border-brand-white/25 bg-brand-white/[0.05] p-2 text-brand-white transition-colors hover:border-brand-orange"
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
                  className="rounded-full border border-brand-white/25 bg-brand-white/[0.05] p-2 text-brand-white transition-colors hover:border-brand-orange"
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

        {/* Stacked File-Cabinet Folders Deck (Click any tab to bring forward) */}
        <div
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onMouseLeave={() => setHoveredIndex(null)}
          data-cursor="drag"
          style={{ height: `${deckHeight}px` }}
          className="relative mx-auto mt-10 w-full select-none"
        >
          {folders.map((cat, idx) => {
            const offset = (idx - safeActive + total) % total;
            const isFront = offset === 0;
            const isHoveredBack = !isFront && hoveredIndex === idx;
            const colorKey = cat.folderColor || COLOR_CYCLE[idx % COLOR_CYCLE.length];
            const theme = FOLDER_PALETTE[colorKey] || FOLDER_PALETTE.orange;
            const title = isRtl ? cat.nameAr : cat.nameEn;

            const baseTranslateY = -offset * stackStepY;
            const translateY = baseTranslateY - (isHoveredBack ? 10 : 0);
            const scale = Math.max(0.84, 1 - offset * 0.038);
            const zIndex = total - offset + 10;
            const tabOffset = getTabOffsetPercent(idx);

            const folderBody = (
              <div
                style={{ background: theme.bodyBg }}
                className={cn(
                  "relative h-full w-full overflow-hidden rounded-b-3xl border p-6 shadow-[0_-10px_34px_rgba(0,0,0,0.5),0_26px_70px_rgba(0,0,0,0.55)] sm:p-9",
                  tabOffset === 0
                    ? isRtl
                      ? "rounded-tl-3xl rounded-tr-none"
                      : "rounded-tr-3xl rounded-tl-none"
                    : "rounded-t-3xl",
                  theme.border
                )}
              >
                <div className="grid h-full items-center gap-6 md:grid-cols-12">
                  {/* Text side */}
                  <div className="flex h-full flex-col justify-between md:col-span-6">
                    <div className="flex items-center gap-3">
                      <span
                        className={cn(
                          "rounded-full px-3 py-1 font-mono text-xs font-bold",
                          theme.badge
                        )}
                      >
                        {formatNum(idx)}
                      </span>
                      <span className={cn("text-xs font-semibold", theme.sub)}>
                        {idx === 0
                          ? isRtl
                            ? "العرض الرئيسي لدراسات الحالة"
                            : "Featured Case Study"
                          : isRtl
                            ? "ملف الأعمال"
                            : "Discipline Folder"}
                      </span>
                    </div>

                    <div className="space-y-3 py-4">
                      <h3 className="font-display-active text-3xl font-bold text-brand-white sm:text-5xl">
                        {title}
                      </h3>
                      <p className="text-xs font-semibold text-brand-white/85 sm:text-sm">
                        {isFront
                          ? isRtl
                            ? "اضغط على الملف لفتح صفحة دراسة الحالة"
                            : "Click this folder to open the Case Study page"
                          : isRtl
                            ? "اضغط على اللسان لإحضار هذا الملف للأمام"
                            : "Click tab to bring this folder forward"}
                      </p>
                    </div>

                    <div className="inline-flex items-center gap-2 text-xs font-bold text-brand-white">
                      <span>
                        {isRtl ? "افتح دراسة الحالة" : "Open Case Study"}
                      </span>
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-brand-charcoal/45">
                        <ArrowIcon className="h-4 w-4" />
                      </span>
                    </div>
                  </div>

                  {/* Category Cover Preview side */}
                  <div className="relative h-[170px] overflow-hidden rounded-2xl border border-white/25 bg-brand-charcoal/50 shadow-xl sm:h-[230px] md:col-span-6 md:h-full">
                    {cat.coverImageUrl ? (
                      <img
                        src={cat.coverImageUrl}
                        alt={title}
                        loading={isFront ? "eager" : "lazy"}
                        draggable={false}
                        className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-brand-charcoal/55 p-6 text-center">
                        <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 text-sm font-bold text-brand-white">
                          MK
                        </span>
                        <span className="mt-3 text-xs font-semibold text-brand-white/80">
                          {title}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );

            return (
              <div
                key={cat.id}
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
                  isAdminPreview
                    ? "h-[295px]"
                    : "h-[385px] sm:h-[445px] lg:h-[465px]",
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
                    <span className="max-w-[140px] truncate sm:max-w-[190px]">
                      {title}
                    </span>
                  </button>
                </div>

                {/* Folder Body (Clicking front folder goes to /methodology Case Study page) */}
                {isFront && !isAdminPreview ? (
                  <Link
                    href="/methodology"
                    data-cursor="open"
                    className="block h-[calc(100%-38px)] focus:outline-none"
                  >
                    {folderBody}
                  </Link>
                ) : (
                  <div className="h-[calc(100%-38px)]">{folderBody}</div>
                )}
              </div>
            );
          })}
        </div>

        {/* Folder Switcher Pills */}
        {total > 1 && (
          <div className="mt-6 flex items-center justify-center gap-2">
            {folders.map((c, idx) => (
              <button
                key={`fdot-${c.id}`}
                type="button"
                aria-label={`Folder ${idx + 1}`}
                onClick={() => selectFolder(idx)}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  idx === safeActive
                    ? "w-8 bg-brand-orange"
                    : "w-2.5 bg-brand-white/30 hover:bg-brand-sky"
                )}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
