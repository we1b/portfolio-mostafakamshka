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
import { EditorialReveal } from "@/components/motion/EditorialReveal";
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

const FOLDER_THEMES = [
  {
    tab: "bg-[#F77635] border-brand-orange/75 text-brand-white",
    body: "bg-gradient-to-br from-[#F77635] to-[#b84a16] border-brand-white/30",
    badge: "bg-brand-charcoal/35 text-brand-white",
    sub: "text-brand-white/95",
  },
  {
    tab: "bg-[#18276B] border-brand-electric/55 text-brand-sky",
    body: "bg-gradient-to-br from-[#18276B] to-[#111b4d] border-brand-electric/55",
    badge: "bg-brand-electric/25 text-brand-sky",
    sub: "text-brand-sky",
  },
  {
    tab: "bg-[#1E8BFC] border-brand-sky/60 text-brand-white",
    body: "bg-gradient-to-br from-[#1E8BFC] to-[#18276B] border-brand-sky/60",
    badge: "bg-brand-charcoal/40 text-brand-white",
    sub: "text-brand-white/90",
  },
  {
    tab: "bg-[#181A21] border-brand-sky/45 text-brand-sky",
    body: "bg-gradient-to-br from-[#181A21] to-[#18276B]/95 border-brand-sky/45",
    badge: "bg-brand-orange/25 text-brand-orange",
    sub: "text-brand-sky",
  },
];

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
      visible: true,
      sortOrder: -1,
    };

    const otherFolders = visible
      .filter((c) => c.id !== existingCaseStudy?.id)
      .slice(0, 3);

    return [caseStudyFolder, ...otherFolders];
  }, [categories]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const hoverTimerRef = useRef<number | null>(null);
  const flipCooldownUntilRef = useRef<number>(0);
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
      if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
    };
  }, []);

  if (folders.length === 0) return null;

  const total = folders.length;
  const safeActive = activeIndex % total;

  const clearHoverTimer = () => {
    if (hoverTimerRef.current) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  };

  const stepTo = (nextIdx: number) => {
    clearHoverTimer();
    const normalized = ((nextIdx % total) + total) % total;
    if (normalized === safeActive) return;
    flipCooldownUntilRef.current = Date.now() + 900;
    setActiveIndex(normalized);
  };

  // Calm hover intent: 220ms delay + one flip at a time (900ms lock)
  const scheduleHoverFlip = (targetIdx: number) => {
    clearHoverTimer();
    if (targetIdx === safeActive) return;
    hoverTimerRef.current = window.setTimeout(() => {
      hoverTimerRef.current = null;
      if (Date.now() < flipCooldownUntilRef.current) return;
      flipCooldownUntilRef.current = Date.now() + 900;
      setActiveIndex(targetIdx);
    }, 220);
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
    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
      if (isRtl) {
        stepTo(dx > 0 ? safeActive + 1 : safeActive - 1);
      } else {
        stepTo(dx < 0 ? safeActive + 1 : safeActive - 1);
      }
    }
  };

  const formatNum = (idx: number) => {
    const s = String(idx + 1).padStart(2, "0");
    return isRtl ? s.replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]) : s;
  };

  // Tab horizontal offset (%) so each peeking folder tab is clearly visible along the top
  const getTabOffsetPercent = (idx: number) => {
    const step = total > 1 ? Math.min(22, Math.floor(64 / total)) : 0;
    return idx * step;
  };

  return (
    <section
      className={cn(
        "bg-brand-indigo text-brand-white",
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
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-brand-white/15 pb-8">
          <EditorialReveal className="max-w-2xl space-y-3">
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
          </EditorialReveal>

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
                  onClick={() => stepTo(safeActive - 1)}
                  aria-label="Previous folder"
                  className="rounded-full border border-brand-white/25 bg-brand-charcoal/50 p-2 text-brand-white hover:border-brand-orange"
                >
                  {isRtl ? (
                    <ChevronRight className="h-4 w-4" />
                  ) : (
                    <ChevronLeft className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => stepTo(safeActive + 1)}
                  aria-label="Next folder"
                  className="rounded-full border border-brand-white/25 bg-brand-charcoal/50 p-2 text-brand-white hover:border-brand-orange"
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

        {/* Stacked Folders Deck (Full section width, large front folder, calm slow flip) */}
        <div
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onMouseLeave={clearHoverTimer}
          data-cursor="drag"
          style={{ perspective: "1400px" }}
          className={cn(
            "relative mx-auto mt-16 w-full select-none",
            isAdminPreview ? "h-[390px]" : "h-[500px] sm:h-[580px] lg:h-[640px]"
          )}
        >
          {folders.map((cat, idx) => {
            const offset = (idx - safeActive + total) % total; // 0 = front, 1..n-1 = stacked behind
            const isFront = offset === 0;
            const theme = FOLDER_THEMES[idx % FOLDER_THEMES.length];
            const title = isRtl ? cat.nameAr : cat.nameEn;

            // Back folders peek upward above the front folder so their tabs stay visible & hoverable
            const translateY = -offset * 40;
            const scale = 1 - offset * 0.035;
            const zIndex = total - offset + 10;
            const tabOffset = getTabOffsetPercent(idx);

            const folderBody = (
              <div
                className={cn(
                  "relative h-full w-full overflow-hidden rounded-3xl border p-6 shadow-[0_24px_70px_rgba(0,0,0,0.5)] sm:p-9",
                  theme.body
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
                            ? "العرض الرئيسي للأعمال"
                            : "Featured Case Study"
                          : isRtl
                            ? "ملف الأعمال"
                            : "Discipline Folder"}
                      </span>
                    </div>

                    <div className="space-y-3 py-4">
                      <h3 className="font-display-active text-3xl font-bold text-brand-white sm:text-4xl">
                        {title}
                      </h3>
                      <p className="text-xs font-semibold text-brand-white/80 sm:text-sm">
                        {isFront
                          ? isRtl
                            ? "اضغط لفتح مشاريع هذا القسم في صفحة الأعمال"
                            : "Click to open projects in this category"
                          : isRtl
                            ? "مرّر هنا لإحضار الملف للأمام"
                            : "Hover or tap to bring folder forward"}
                      </p>
                    </div>

                    <div className="inline-flex items-center gap-2 text-xs font-bold text-brand-white">
                      <span>{isRtl ? "استكشف الأعمال" : "Explore Work"}</span>
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-brand-charcoal/45">
                        <ArrowIcon className="h-4 w-4" />
                      </span>
                    </div>
                  </div>

                  {/* Category Cover Preview side */}
                  <div className="relative h-[170px] overflow-hidden rounded-2xl border border-brand-white/20 bg-brand-charcoal/60 shadow-xl sm:h-[230px] md:col-span-6 md:h-full">
                    {cat.coverImageUrl ? (
                      <img
                        src={cat.coverImageUrl}
                        alt={title}
                        loading={isFront ? "eager" : "lazy"}
                        draggable={false}
                        className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-brand-charcoal via-brand-indigo/60 to-brand-charcoal p-6 text-center">
                        <span className="flex h-12 w-12 items-center justify-center rounded-full border border-brand-electric/50 bg-brand-indigo/80 text-sm font-bold text-brand-sky">
                          MK
                        </span>
                        <span className="mt-3 text-xs font-semibold text-brand-white/75">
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
                  if (!isFront) scheduleHoverFlip(idx);
                }}
                onMouseLeave={clearHoverTimer}
                onClick={() => {
                  if (!isFront) stepTo(idx);
                }}
                style={{
                  zIndex,
                  transform: `translate3d(0, ${translateY}px, 0) scale(${scale})`,
                  transition: reducedMotion
                    ? "opacity 150ms ease"
                    : "transform 950ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
                className={cn(
                  "absolute inset-x-0 bottom-0",
                  isAdminPreview
                    ? "h-[300px]"
                    : "h-[390px] sm:h-[460px] lg:h-[500px]",
                  !isFront && "cursor-pointer"
                )}
              >
                {/* Staggered Visible Folder Tab */}
                <button
                  type="button"
                  onMouseEnter={() => scheduleHoverFlip(idx)}
                  onMouseLeave={clearHoverTimer}
                  onClick={(e) => {
                    e.stopPropagation();
                    stepTo(idx);
                  }}
                  style={
                    isRtl
                      ? { marginRight: `${tabOffset}%` }
                      : { marginLeft: `${tabOffset}%` }
                  }
                  className={cn(
                    "relative z-20 inline-flex items-center gap-2 rounded-t-2xl border-x border-t px-5 py-2.5 text-xs font-bold shadow-md transition-colors sm:text-sm",
                    theme.tab
                  )}
                >
                  <span className="font-mono opacity-80">{formatNum(idx)}</span>
                  <span className="max-w-[140px] truncate sm:max-w-[180px]">
                    {title}
                  </span>
                </button>

                {/* Folder Body (Front folder links to /work for Case Study or /work?category=...) */}
                {isFront && !isAdminPreview ? (
                  <Link
                    href={
                      idx === 0
                        ? "/work"
                        : `/work?category=${encodeURIComponent(cat.slug)}`
                    }
                    data-cursor="open"
                    className="block h-[calc(100%-34px)] focus:outline-none"
                  >
                    {folderBody}
                  </Link>
                ) : (
                  <div className="h-[calc(100%-34px)]">{folderBody}</div>
                )}
              </div>
            );
          })}
        </div>

        {/* Mobile Swipe Hint + Dots */}
        {total > 1 && (
          <div className="mt-6 flex items-center justify-center gap-2">
            {folders.map((c, idx) => (
              <button
                key={`fdot-${c.id}`}
                type="button"
                aria-label={`Folder ${idx + 1}`}
                onClick={() => setActiveIndex(idx)}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  idx === safeActive
                    ? "w-7 bg-brand-orange"
                    : "w-2 bg-brand-white/30 hover:bg-brand-sky"
                )}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
