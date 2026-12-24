"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpLeft, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { CmsStackedCardItem } from "@/types/cms";

interface AnimatedStackedCardsProps {
  cards: CmsStackedCardItem[];
  locale: string;
  variant?: "hero" | "calm";
  className?: string;
}

export function AnimatedStackedCards({
  cards,
  locale,
  variant = "hero",
  className,
}: AnimatedStackedCardsProps) {
  const isRtl = locale === "ar";
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  const activeCards = useMemo(
    () =>
      (cards || [])
        .filter((c) => c.visible && c.imageUrl)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [cards]
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (reducedMotion || !isVisible || activeCards.length <= 1) return;
    const timer = window.setInterval(
      () => {
        setActiveIndex((prev) => (prev + 1) % activeCards.length);
      },
      variant === "hero" ? 3600 : 4800
    );
    return () => window.clearInterval(timer);
  }, [reducedMotion, isVisible, activeCards.length, variant]);

  if (activeCards.length === 0) return null;

  const next = () => setActiveIndex((prev) => (prev + 1) % activeCards.length);
  const prev = () =>
    setActiveIndex((prev) => (prev - 1 + activeCards.length) % activeCards.length);

  const ArrowIcon = isRtl ? ArrowUpLeft : ArrowUpRight;

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative select-none",
        variant === "hero" ? "w-full max-w-[300px] sm:max-w-[340px]" : "w-full max-w-[360px]",
        className
      )}
    >
      <div
        className={cn(
          "relative w-full",
          variant === "hero" ? "h-[320px] sm:h-[360px]" : "h-[240px] sm:h-[260px]"
        )}
        style={{ perspective: "1200px" }}
      >
        {activeCards.map((card, idx) => {
          const offset = (idx - activeIndex + activeCards.length) % activeCards.length;
          const isFront = offset === 0;
          const visibleDepth = Math.min(offset, 3);
          const dirSign = isRtl ? -1 : 1;

          const translateX =
            offset === 0
              ? 0
              : dirSign * visibleDepth * (variant === "hero" ? 16 : 12);
          const translateY = offset === 0 ? 0 : visibleDepth * 10;
          const scale = 1 - visibleDepth * 0.06;
          const rotateZ =
            reducedMotion || offset === 0
              ? 0
              : dirSign * visibleDepth * (variant === "hero" ? 3.2 : 1.8);
          const opacity = offset > 3 ? 0 : 1 - visibleDepth * 0.16;
          const zIndex = activeCards.length - offset;

          const title = isRtl ? card.titleAr : card.titleEn;
          const subtitle = isRtl ? card.subtitleAr : card.subtitleEn;

          return (
            <div
              key={card.id}
              onClick={() => {
                if (!isFront) setActiveIndex(idx);
              }}
              style={{
                zIndex,
                opacity,
                transform: `translate3d(${translateX}px, ${translateY}px, 0) scale(${scale}) rotate(${rotateZ}deg)`,
                transition: reducedMotion
                  ? "opacity 150ms ease"
                  : "transform 550ms cubic-bezier(0.22, 1, 0.36, 1), opacity 450ms ease",
              }}
              className={cn(
                "absolute inset-0 overflow-hidden rounded-3xl border bg-brand-charcoal shadow-2xl",
                isFront
                  ? "border-brand-electric/60"
                  : "cursor-pointer border-brand-white/15"
              )}
            >
              <img
                src={card.imageUrl}
                alt={title}
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-brand-charcoal via-brand-charcoal/35 to-transparent" />

              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 sm:p-5">
                <div className="min-w-0">
                  {subtitle && (
                    <p className="truncate text-[10px] font-semibold tracking-wider text-brand-sky uppercase">
                      {subtitle}
                    </p>
                  )}
                  <p className="font-display-active truncate text-sm font-bold text-brand-white sm:text-base">
                    {title}
                  </p>
                </div>

                {card.href && isFront && (
                  <Link
                    href={card.href}
                    data-cursor="open"
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-orange text-brand-white transition-colors hover:bg-brand-electric"
                  >
                    <ArrowIcon className="h-4 w-4" />
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {activeCards.length > 1 && (
        <div className="mt-4 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {activeCards.map((c, idx) => (
              <button
                key={c.id}
                type="button"
                aria-label={`Card ${idx + 1}`}
                onClick={() => setActiveIndex(idx)}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  idx === activeIndex
                    ? "w-6 bg-brand-orange"
                    : "w-1.5 bg-brand-white/30 hover:bg-brand-sky"
                )}
              />
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={prev}
              aria-label="Previous card"
              className="rounded-full border border-brand-white/20 bg-brand-charcoal/70 p-1.5 text-brand-white hover:border-brand-sky"
            >
              {isRtl ? (
                <ChevronRight className="h-3.5 w-3.5" />
              ) : (
                <ChevronLeft className="h-3.5 w-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next card"
              className="rounded-full border border-brand-white/20 bg-brand-charcoal/70 p-1.5 text-brand-white hover:border-brand-sky"
            >
              {isRtl ? (
                <ChevronLeft className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
