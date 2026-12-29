"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Pause,
  Play,
  Share2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { CmsDesignItem, CmsShowcaseMotionConfig } from "@/types/cms";

export const DEFAULT_POSTER_MOTION: Pick<
  CmsShowcaseMotionConfig,
  "posterCycleMs" | "posterFanDurationMs"
> = {
  posterCycleMs: 3400,
  posterFanDurationMs: 750,
};

interface PosterFanShowcaseProps {
  designs: CmsDesignItem[];
  locale: string;
  motionConfig?: Partial<CmsShowcaseMotionConfig>;
  isAdminPreview?: boolean;
}

// Surrounding tilted card positions (normalized relative to center)
const FAN_SLOTS = [
  { x: 0, y: 0, rot: 0, scale: 1, z: 40, opacity: 1 },
  { x: -58, y: -12, rot: -10, scale: 0.76, z: 25, opacity: 0.92 },
  { x: 58, y: 14, rot: 9, scale: 0.78, z: 28, opacity: 0.94 },
  { x: -38, y: 36, rot: -6, scale: 0.68, z: 18, opacity: 0.84 },
  { x: 38, y: -32, rot: 7, scale: 0.66, z: 15, opacity: 0.82 },
];

export function PosterFanShowcase({
  designs,
  locale,
  motionConfig,
  isAdminPreview = false,
}: PosterFanShowcaseProps) {
  const isRtl = locale === "ar";
  const cycleMs = motionConfig?.posterCycleMs ?? DEFAULT_POSTER_MOTION.posterCycleMs;
  const fanDurationMs =
    motionConfig?.posterFanDurationMs ?? DEFAULT_POSTER_MOTION.posterFanDurationMs;

  const visibleDesigns = useMemo(
    () =>
      (designs || [])
        .filter((d) => d.visible && d.imageUrl)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [designs]
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [fannedOut, setFannedOut] = useState(true);
  const [paused, setPaused] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  const sectionRef = useRef<HTMLElement>(null);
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

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Smooth gather -> switch center -> fan out breathing cycle
  useEffect(() => {
    if (
      reducedMotion ||
      paused ||
      !isVisible ||
      lightboxIndex !== null ||
      visibleDesigns.length <= 1
    ) {
      setFannedOut(true);
      return;
    }

    let switchTimer: number | undefined;
    const cycleTimer = window.setInterval(() => {
      setFannedOut(false);
      switchTimer = window.setTimeout(() => {
        setActiveIndex((prev) => (prev + 1) % visibleDesigns.length);
        setFannedOut(true);
      }, Math.min(460, Math.round(fanDurationMs * 0.55)));
    }, Math.max(1600, cycleMs));

    return () => {
      window.clearInterval(cycleTimer);
      if (switchTimer) window.clearTimeout(switchTimer);
    };
  }, [
    reducedMotion,
    paused,
    isVisible,
    lightboxIndex,
    visibleDesigns.length,
    cycleMs,
    fanDurationMs,
  ]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIndex(null);
      if (e.key === "ArrowRight") {
        setLightboxIndex((p) =>
          p === null ? null : (p + 1) % visibleDesigns.length
        );
      }
      if (e.key === "ArrowLeft") {
        setLightboxIndex((p) =>
          p === null
            ? null
            : (p - 1 + visibleDesigns.length) % visibleDesigns.length
        );
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxIndex, visibleDesigns.length]);

  if (visibleDesigns.length === 0) return null;

  const safeActive = activeIndex % visibleDesigns.length;
  const activeDesign = visibleDesigns[safeActive];

  const stepTo = (nextIdx: number) => {
    const total = visibleDesigns.length;
    setActiveIndex(((nextIdx % total) + total) % total);
    setFannedOut(true);
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (visibleDesigns.length <= 1) return;
    dragRef.current = { x: e.clientX, y: e.clientY, active: true };
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || visibleDesigns.length <= 1) return;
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

  const handleShare = async (item: CmsDesignItem) => {
    const title = isRtl ? item.titleAr : item.titleEn;
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      if (navigator.clipboard && url) {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // Cancelled
    }
  };

  const lightboxItem =
    lightboxIndex !== null ? visibleDesigns[lightboxIndex] || null : null;

  return (
    <section
      ref={sectionRef}
      className={cn(
        "relative overflow-hidden bg-brand-charcoal text-brand-white",
        isAdminPreview
          ? "rounded-2xl border border-brand-electric/35 p-5"
          : "border-t border-brand-white/10 py-20 lg:py-28"
      )}
    >
      <div className={cn(!isAdminPreview && "mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16")}>
        {/* Header */}
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="h-2 w-2 rounded-full bg-brand-orange" />
              <span className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
                {isRtl ? "بوسترات وتصاميم شخصية" : "Poster & Visual Deck"}
              </span>
            </div>
            <h2 className="font-display-active mt-2 text-2xl font-bold text-brand-white sm:text-4xl">
              {isRtl ? "معرض البوسترات المتحرك" : "Featured Poster Stack"}
            </h2>
          </div>

          {visibleDesigns.length > 1 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? "Resume animation" : "Pause animation"}
                className="inline-flex items-center gap-1.5 rounded-full border border-brand-white/20 bg-brand-charcoal px-3 py-1.5 text-xs font-semibold text-brand-white/80 hover:border-brand-sky hover:text-brand-sky"
              >
                {paused ? (
                  <Play className="h-3.5 w-3.5 text-brand-orange" />
                ) : (
                  <Pause className="h-3.5 w-3.5 text-brand-sky" />
                )}
                <span>{paused ? (isRtl ? "تشغيل" : "Play") : isRtl ? "إيقاف" : "Pause"}</span>
              </button>
              <button
                type="button"
                onClick={() => stepTo(safeActive - 1)}
                aria-label="Previous poster"
                className="rounded-full border border-brand-white/20 p-2 text-brand-white hover:border-brand-electric"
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
                aria-label="Next poster"
                className="rounded-full border border-brand-white/20 p-2 text-brand-white hover:border-brand-electric"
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

        {/* Interactive Fanning Poster Stage */}
        <div
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onMouseEnter={() => {
            if (!isAdminPreview) setPaused(true);
          }}
          onMouseLeave={() => {
            if (!isAdminPreview) setPaused(false);
          }}
          data-cursor="drag"
          style={{ perspective: "1400px" }}
          className={cn(
            "relative mx-auto flex w-full items-center justify-center select-none",
            isAdminPreview ? "h-[320px]" : "h-[400px] sm:h-[490px] lg:h-[540px]"
          )}
        >
          {visibleDesigns.map((item, idx) => {
            const total = visibleDesigns.length;
            const offset = (idx - safeActive + total) % total;
            const isCenter = offset === 0;
            const slot = FAN_SLOTS[offset] || null;
            const dirSign = isRtl ? -1 : 1;

            if (!slot) return null;

            const tx = fannedOut ? slot.x * dirSign : 0;
            const ty = fannedOut ? slot.y : offset * 4;
            const rot = reducedMotion
              ? 0
              : fannedOut
                ? slot.rot * dirSign
                : offset * 2 * dirSign;
            const sc = fannedOut ? slot.scale : Math.max(0.82, 1 - offset * 0.05);
            const op = fannedOut ? slot.opacity : isCenter ? 1 : 0.45;

            const title = isRtl ? item.titleAr : item.titleEn;
            const category = isRtl ? item.categoryAr : item.categoryEn;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (isCenter) {
                    if (!isAdminPreview) setLightboxIndex(idx);
                  } else {
                    stepTo(idx);
                  }
                }}
                style={{
                  zIndex: slot.z,
                  opacity: op,
                  transform: `translate3d(${tx}%, ${ty}px, 0) scale(${sc}) rotate(${rot}deg)`,
                  transition: reducedMotion
                    ? "opacity 150ms ease"
                    : `transform ${fanDurationMs}ms cubic-bezier(0.22, 1, 0.36, 1), opacity ${Math.round(
                        fanDurationMs * 0.8
                      )}ms ease`,
                }}
                className={cn(
                  "group absolute overflow-hidden rounded-3xl border bg-brand-charcoal text-start shadow-2xl focus:outline-none",
                  isAdminPreview
                    ? "w-[180px] sm:w-[210px]"
                    : "w-[220px] sm:w-[290px] lg:w-[330px]",
                  isCenter
                    ? "border-brand-electric/75 shadow-[0_30px_80px_rgba(0,0,0,0.75)]"
                    : "border-brand-white/15 hover:border-brand-sky/50"
                )}
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-brand-indigo/30">
                  <img
                    src={item.imageUrl}
                    alt={title || "Poster design"}
                    loading={isCenter ? "eager" : "lazy"}
                    draggable={false}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                  {isCenter && (
                    <>
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-brand-charcoal/95 via-brand-charcoal/40 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4">
                        <div className="min-w-0">
                          {category && (
                            <p className="truncate text-[10px] font-semibold tracking-wider text-brand-sky uppercase">
                              {category}
                            </p>
                          )}
                          {title && (
                            <p className="font-display-active truncate text-sm font-bold text-brand-white sm:text-base">
                              {title}
                            </p>
                          )}
                        </div>
                        {!isAdminPreview && (
                          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-orange text-brand-white">
                            <Maximize2 className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Poster Caption + Progress Dots */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs text-brand-white/65">
            {activeDesign && (
              <span>
                {isRtl ? activeDesign.titleAr : activeDesign.titleEn} ·{" "}
                <span className="text-brand-sky">
                  {safeActive + 1} / {visibleDesigns.length}
                </span>
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            {visibleDesigns.map((d, idx) => (
              <button
                key={`dot-${d.id}`}
                type="button"
                aria-label={`Poster ${idx + 1}`}
                onClick={() => stepTo(idx)}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  idx === safeActive
                    ? "w-6 bg-brand-orange"
                    : "w-1.5 bg-brand-white/30 hover:bg-brand-sky"
                )}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Full-Size Lightbox */}
      {lightboxItem && !isAdminPreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-brand-charcoal/95 p-4 backdrop-blur-md sm:p-8"
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-brand-white/15 bg-brand-charcoal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-brand-white/10 px-5 py-3.5">
              <div>
                <p className="text-[11px] font-semibold text-brand-sky uppercase">
                  {isRtl ? lightboxItem.categoryAr : lightboxItem.categoryEn}
                </p>
                <h3 className="text-sm font-bold text-brand-white sm:text-base">
                  {isRtl ? lightboxItem.titleAr : lightboxItem.titleEn}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleShare(lightboxItem)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-brand-white/20 px-3.5 py-1.5 text-xs font-semibold text-brand-white hover:border-brand-sky"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-brand-orange" />
                      <span>{isRtl ? "تم النسخ" : "Copied"}</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="h-3.5 w-3.5" />
                      <span>{isRtl ? "مشاركة" : "Share"}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxIndex(null)}
                  aria-label="Close"
                  className="rounded-full border border-brand-white/20 p-2 text-brand-white hover:border-brand-orange hover:text-brand-orange"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="relative flex flex-1 items-center justify-center overflow-auto bg-black/40 p-4">
              <img
                src={lightboxItem.imageUrl}
                alt={isRtl ? lightboxItem.titleAr : lightboxItem.titleEn}
                className="max-h-[76vh] w-auto max-w-full rounded-xl object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
