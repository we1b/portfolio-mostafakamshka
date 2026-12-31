"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { ArrowUpLeft, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { CmsCaseStudyEntry, CmsFolderColor } from "@/types/cms";

const FOLDER_COLOR_MAP: Record<
  CmsFolderColor,
  { tab: string; body: string; badge: string; accent: string }
> = {
  orange: {
    tab: "bg-[#F77635] border-white/25 text-brand-white",
    body: "bg-gradient-to-br from-[#F77635] via-[#d95f22] to-[#a84312] border-white/25 text-brand-white",
    badge: "bg-brand-charcoal/35 text-brand-white",
    accent: "text-brand-white",
  },
  indigo: {
    tab: "bg-[#18276B] border-brand-electric/55 text-brand-sky",
    body: "bg-gradient-to-br from-[#18276B] to-[#0f1947] border-brand-electric/50 text-brand-white",
    badge: "bg-brand-electric/25 text-brand-sky",
    accent: "text-brand-sky",
  },
  electric: {
    tab: "bg-[#1E8BFC] border-brand-sky/65 text-brand-white",
    body: "bg-gradient-to-br from-[#1E8BFC] to-[#18276B] border-brand-sky/55 text-brand-white",
    badge: "bg-brand-charcoal/35 text-brand-white",
    accent: "text-brand-white",
  },
  charcoal: {
    tab: "bg-[#181A21] border-brand-sky/45 text-brand-sky",
    body: "bg-gradient-to-br from-[#181A21] to-[#18276B]/90 border-brand-sky/40 text-brand-white",
    badge: "bg-brand-orange/25 text-brand-orange",
    accent: "text-brand-sky",
  },
};

const COLOR_CYCLE: CmsFolderColor[] = ["orange", "indigo", "electric", "charcoal"];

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
  const [reducedMotion, setReducedMotion] = useState(false);
  const hoverTimerRef = useRef<number | null>(null);
  const cooldownUntilRef = useRef<number>(0);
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

  if (visibleStudies.length === 0) return null;

  const total = visibleStudies.length;
  const safeActive = activeIndex % total;

  const clearHover = () => {
    if (hoverTimerRef.current) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  };

  const stepTo = (nextIdx: number) => {
    clearHover();
    const norm = ((nextIdx % total) + total) % total;
    if (norm === safeActive) return;
    cooldownUntilRef.current = Date.now() + 850;
    setActiveIndex(norm);
  };

  const scheduleHover = (targetIdx: number) => {
    clearHover();
    if (targetIdx === safeActive) return;
    hoverTimerRef.current = window.setTimeout(() => {
      hoverTimerRef.current = null;
      if (Date.now() < cooldownUntilRef.current) return;
      cooldownUntilRef.current = Date.now() + 850;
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

  const getTabOffset = (idx: number) => {
    const step = total > 1 ? Math.min(20, Math.floor(62 / total)) : 0;
    return idx * step;
  };

  return (
    <div className="space-y-6">
      {total > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-brand-sky">
            {isRtl
              ? "مرّر على ألسنة الملفات أو اسحب للتنقل بين دراسات الحالة"
              : "Hover folder tabs or swipe to switch between case studies"}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => stepTo(safeActive - 1)}
              aria-label="Previous case study"
              className="rounded-full border border-brand-white/20 bg-brand-charcoal p-2 text-brand-white hover:border-brand-orange"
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
              aria-label="Next case study"
              className="rounded-full border border-brand-white/20 bg-brand-charcoal p-2 text-brand-white hover:border-brand-orange"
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

      <div
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onMouseLeave={clearHover}
        className={cn(
          "relative mx-auto w-full select-none",
          isAdminPreview
            ? "h-[460px]"
            : "h-[660px] sm:h-[640px] lg:h-[620px]"
        )}
      >
        {visibleStudies.map((cs, idx) => {
          const offset = (idx - safeActive + total) % total;
          const isFront = offset === 0;
          const colorKey = cs.folderColor || COLOR_CYCLE[idx % COLOR_CYCLE.length];
          const theme = FOLDER_COLOR_MAP[colorKey] || FOLDER_COLOR_MAP.orange;

          const title = isRtl ? cs.titleAr : cs.titleEn;
          const category = isRtl ? cs.categoryAr : cs.categoryEn;
          const problem = isRtl ? cs.problemAr : cs.problemEn;
          const thinking = isRtl ? cs.thinkingAr : cs.thinkingEn;
          const solution = isRtl ? cs.solutionAr : cs.solutionEn;
          const result = isRtl ? cs.resultAr : cs.resultEn;

          const translateY = -offset * 38;
          const scale = 1 - offset * 0.03;
          const zIndex = total - offset + 10;
          const tabOffset = getTabOffset(idx);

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
                if (!isFront) scheduleHover(idx);
              }}
              onMouseLeave={clearHover}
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
                  ? "h-[380px]"
                  : "h-[560px] sm:h-[540px] lg:h-[510px]",
                !isFront && "cursor-pointer"
              )}
            >
              {/* Folder Tab */}
              <button
                type="button"
                onMouseEnter={() => scheduleHover(idx)}
                onMouseLeave={clearHover}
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
                  "relative z-20 inline-flex items-center gap-2 rounded-t-2xl border-x border-t px-5 py-2.5 text-xs font-bold shadow-md sm:text-sm",
                  theme.tab
                )}
              >
                <span className="font-mono opacity-80">{formatNum(idx)}</span>
                <span className="max-w-[160px] truncate sm:max-w-[220px]">
                  {title}
                </span>
              </button>

              {/* Full Case Study Folder Body */}
              <div
                className={cn(
                  "h-[calc(100%-38px)] w-full overflow-y-auto rounded-b-3xl rounded-tr-3xl border p-6 shadow-[0_24px_70px_rgba(0,0,0,0.55)] sm:p-8",
                  isRtl && "rounded-tl-3xl rounded-tr-none",
                  theme.body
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
                        <span className={cn("text-xs font-semibold uppercase", theme.accent)}>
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
                          <p className="font-body-active mt-1 line-clamp-3 text-xs text-brand-white/90 sm:text-sm">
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
                          className="inline-flex items-center gap-2 rounded-full bg-brand-charcoal/70 px-5 py-2.5 text-xs font-bold text-brand-white transition-colors hover:bg-brand-charcoal"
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
                  <div className="relative h-[200px] overflow-hidden rounded-2xl border border-white/20 bg-brand-charcoal/50 shadow-xl sm:h-[260px] lg:col-span-5 lg:h-full">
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
