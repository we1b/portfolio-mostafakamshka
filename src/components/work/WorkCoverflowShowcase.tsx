"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import { ArrowUpLeft, ArrowUpRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { CmsStackedCardItem } from "@/types/cms";

interface WorkCoverflowShowcaseProps {
  cards: CmsStackedCardItem[];
  locale: string;
}

export function WorkCoverflowShowcase({
  cards,
  locale,
}: WorkCoverflowShowcaseProps) {
  const isRtl = locale === "ar";
  const ArrowIcon = isRtl ? ArrowUpLeft : ArrowUpRight;

  const displayCards = useMemo(
    () =>
      [...(cards || [])]
        .filter((c) => c.visible && c.imageUrl)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .slice(0, 3),
    [cards]
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const manualPauseUntilRef = useRef<number>(0);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  // Scroll-driven automatic flip through the 3 cards as visitor scrolls
  useEffect(() => {
    if (reducedMotion || displayCards.length <= 1) return;

    let rafId = 0;

    const updateFromScroll = () => {
      rafId = 0;
      if (Date.now() < manualPauseUntilRef.current) return;
      const el = wrapperRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      const traveled = Math.max(0, Math.min(scrollable, -rect.top));
      const progress = traveled / scrollable;

      const count = displayCards.length;
      const targetIdx = Math.min(count - 1, Math.floor(progress * count));
      setActiveIndex((prev) => (prev === targetIdx ? prev : targetIdx));
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateFromScroll);
    };

    updateFromScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion, displayCards.length]);

  const selectCard = useCallback(
    (nextIdx: number) => {
      if (displayCards.length <= 1) return;
      const total = displayCards.length;
      const normalized = ((nextIdx % total) + total) % total;
      manualPauseUntilRef.current = Date.now() + 900;
      setActiveIndex(normalized);
    },
    [displayCards.length]
  );

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (displayCards.length <= 1) return;
    dragStartRef.current = { x: e.clientX, y: e.clientY, active: true };
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current.active || displayCards.length <= 1) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    dragStartRef.current.active = false;

    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.1) {
      if (isRtl) {
        selectCard(dx > 0 ? activeIndex + 1 : activeIndex - 1);
      } else {
        selectCard(dx < 0 ? activeIndex + 1 : activeIndex - 1);
      }
    }
  };

  if (displayCards.length === 0) return null;

  const total = displayCards.length;

  return (
    <section
      ref={wrapperRef}
      aria-label={isRtl ? "عرض الأعمال المختارة" : "Selected Works Coverflow"}
      className={cn(
        "relative bg-brand-charcoal",
        !reducedMotion && total > 1 ? "min-h-[190vh]" : "py-14 lg:py-20"
      )}
    >
      <div
        className={cn(
          "flex w-full items-center justify-center overflow-hidden",
          !reducedMotion && total > 1
            ? "sticky top-0 min-h-[100svh] py-12"
            : "py-6"
        )}
      >
        <div
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          data-coverflow-stage="true"
          data-cursor={total > 1 ? "drag" : "view"}
          style={{ perspective: "1400px" }}
          className="relative mx-auto flex h-[430px] w-full max-w-[1440px] items-center justify-center px-4 select-none sm:h-[540px] sm:px-6 md:h-[600px] lg:h-[680px] lg:px-8"
        >
          {displayCards.map((card, idx) => {
            // Map circular relative offset into -1 (left/prev), 0 (center), +1 (right/next)
            let rel = (idx - activeIndex + total) % total;
            if (total === 3 && rel === 2) rel = -1;
            if (total === 2 && rel === 1) rel = 1;

            const isCenter = rel === 0;
            const isNext = rel === 1;
            const isPrev = rel === -1;

            // In RTL, next flips toward inline-end (left), prev toward inline-start (right)
            const posClass = isCenter
              ? "z-30 translate-x-0 translate-y-0 scale-100 rotate-0 opacity-100"
              : isNext
                ? isRtl
                  ? "z-20 -translate-x-[58%] translate-y-3 scale-[0.84] -rotate-[4deg] opacity-90 md:-translate-x-[80%] md:translate-y-4 md:scale-[0.86] md:-rotate-[4.5deg]"
                  : "z-20 translate-x-[58%] translate-y-3 scale-[0.84] rotate-[4deg] opacity-90 md:translate-x-[80%] md:translate-y-4 md:scale-[0.86] md:rotate-[4.5deg]"
                : isPrev
                  ? isRtl
                    ? "z-20 translate-x-[58%] translate-y-3 scale-[0.84] rotate-[4deg] opacity-90 md:translate-x-[80%] md:translate-y-4 md:scale-[0.86] md:rotate-[4.5deg]"
                    : "z-20 -translate-x-[58%] translate-y-3 scale-[0.84] -rotate-[4deg] opacity-90 md:-translate-x-[80%] md:translate-y-4 md:scale-[0.86] md:-rotate-[4.5deg]"
                  : "z-10 scale-75 opacity-0";

            const title = (isRtl ? card.titleAr : card.titleEn) || card.titleEn;
            const subtitle =
              (isRtl ? card.subtitleAr : card.subtitleEn) || card.subtitleEn;

            const cardBody = (
              <div
                className={cn(
                  "group relative aspect-[4/5] w-full overflow-hidden rounded-3xl border bg-brand-charcoal transition-[border-color,box-shadow] duration-500",
                  isCenter
                    ? "border-brand-electric/65 shadow-[0_30px_80px_rgba(0,0,0,0.75)]"
                    : "border-brand-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.55)] hover:border-brand-sky/45"
                )}
              >
                <img
                  src={card.imageUrl}
                  alt={title}
                  loading={idx === 0 ? "eager" : "lazy"}
                  decoding="async"
                  draggable={false}
                  className="h-full w-full select-none object-cover object-center transition-transform duration-700 group-hover:scale-[1.03]"
                />

                {/* Center card readability footer */}
                {isCenter && (
                  <>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-brand-charcoal/95 via-brand-charcoal/45 to-transparent"
                    />
                    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5 sm:p-6">
                      <div className="min-w-0">
                        {subtitle && (
                          <p className="truncate text-[11px] font-semibold tracking-wider text-brand-sky uppercase">
                            {subtitle}
                          </p>
                        )}
                        <h2 className="font-display-active mt-1 truncate text-lg font-bold text-brand-white sm:text-2xl">
                          {title}
                        </h2>
                      </div>
                      {card.href && (
                        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-orange text-brand-white transition-colors group-hover:bg-brand-electric">
                          <ArrowIcon className="h-4 w-4" />
                        </span>
                      )}
                    </div>
                  </>
                )}

                {/* Side card dimmer + bottom-quarter gradient overlay */}
                {!isCenter && (
                  <>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-brand-charcoal/25 transition-opacity duration-300 group-hover:opacity-10"
                    />
                    <div
                      data-coverflow-side-gradient="true"
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-[30%]"
                      style={{
                        background:
                          "linear-gradient(0deg, rgba(16,18,24,0.96) 0%, rgba(16,18,24,0.72) 55%, rgba(16,18,24,0) 100%)",
                      }}
                    />
                  </>
                )}
              </div>
            );

            return (
              <div
                key={card.id}
                data-coverflow-card={card.id}
                data-coverflow-pos={
                  isCenter ? "center" : isNext ? "next" : "prev"
                }
                onClick={() => {
                  if (!isCenter) selectCard(idx);
                }}
                data-cursor={isCenter ? "view" : "explore"}
                className={cn(
                  "absolute w-[72%] max-w-[330px] cursor-pointer transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform sm:w-[52%] sm:max-w-[400px] md:w-[42%] md:max-w-[490px] lg:max-w-[530px]",
                  posClass
                )}
              >
                {isCenter && card.href ? (
                  <Link href={card.href} className="block">
                    {cardBody}
                  </Link>
                ) : (
                  cardBody
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
