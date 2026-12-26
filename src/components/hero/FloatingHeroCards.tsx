"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Link } from "@/i18n/navigation";
import { resolveVisibleFloatingCards } from "@/lib/hero/floating-cards";
import { cn } from "@/lib/utils";
import type { HeroFloatingCardItem } from "@/types/hero";

interface FloatingSlotPreset {
  ltrClass: string;
  rtlClass: string;
  depth: number;
  rotateDeg: number;
  floatDurationSec: number;
  floatDelaySec: number;
  floatDxPx: number;
  floatDyPx: number;
}

const FLOATING_SLOT_PRESETS: FloatingSlotPreset[] = [
  {
    ltrClass:
      "bottom-[5.5%] left-[5%] w-[64px] sm:w-[76px] md:bottom-auto md:left-auto md:top-[16%] md:right-[2.5%] md:w-[104px] lg:w-[122px] xl:w-[136px]",
    rtlClass:
      "bottom-[5.5%] right-[5%] w-[64px] sm:w-[76px] md:bottom-auto md:right-auto md:top-[16%] md:left-[2.5%] md:w-[104px] lg:w-[122px] xl:w-[136px]",
    depth: 0.9,
    rotateDeg: 4.5,
    floatDurationSec: 6.4,
    floatDelaySec: 0,
    floatDxPx: 6,
    floatDyPx: -9,
  },
  {
    ltrClass:
      "bottom-[7%] left-[42%] w-[64px] sm:w-[76px] md:bottom-auto md:left-auto md:top-[43%] md:right-[2%] md:w-[112px] lg:w-[128px] xl:w-[144px]",
    rtlClass:
      "bottom-[7%] right-[42%] w-[64px] sm:w-[76px] md:bottom-auto md:right-auto md:top-[43%] md:left-[2%] md:w-[112px] lg:w-[128px] xl:w-[144px]",
    depth: 1.4,
    rotateDeg: -5.5,
    floatDurationSec: 7.8,
    floatDelaySec: -1.9,
    floatDxPx: -7,
    floatDyPx: -10,
  },
  {
    ltrClass:
      "bottom-[5.5%] right-[5%] w-[64px] sm:w-[76px] md:bottom-auto md:top-[15%] md:right-[15%] md:w-[92px] lg:w-[108px] xl:w-[120px]",
    rtlClass:
      "bottom-[5.5%] left-[5%] w-[64px] sm:w-[76px] md:bottom-auto md:top-[15%] md:left-[15%] md:w-[92px] lg:w-[108px] xl:w-[120px]",
    depth: 0.72,
    rotateDeg: 3.2,
    floatDurationSec: 8.5,
    floatDelaySec: -3.2,
    floatDxPx: 5,
    floatDyPx: -7,
  },
  {
    ltrClass:
      "hidden md:block md:bottom-[7%] md:left-[44%] md:w-[94px] lg:w-[108px] xl:w-[120px]",
    rtlClass:
      "hidden md:block md:top-[15%] md:left-[34%] md:w-[94px] lg:w-[108px] xl:w-[120px]",
    depth: 1.55,
    rotateDeg: -4,
    floatDurationSec: 6.9,
    floatDelaySec: -0.8,
    floatDxPx: -6,
    floatDyPx: -11,
  },
  {
    ltrClass:
      "hidden md:block md:bottom-[7%] md:left-[18%] md:w-[94px] lg:w-[110px] xl:w-[122px]",
    rtlClass:
      "hidden md:block md:bottom-[7%] md:left-[36%] md:w-[94px] lg:w-[110px] xl:w-[122px]",
    depth: 1.1,
    rotateDeg: 5,
    floatDurationSec: 8.1,
    floatDelaySec: -2.6,
    floatDxPx: 7,
    floatDyPx: -8,
  },
  {
    ltrClass:
      "hidden lg:block lg:top-[67%] lg:right-[2.5%] lg:w-[116px] xl:w-[128px]",
    rtlClass:
      "hidden lg:block lg:top-[67%] lg:left-[2.5%] lg:w-[116px] xl:w-[128px]",
    depth: 1.25,
    rotateDeg: -3.5,
    floatDurationSec: 7.3,
    floatDelaySec: -4.1,
    floatDxPx: -5,
    floatDyPx: -9,
  },
];

interface FloatingHeroCardsProps {
  cards?: HeroFloatingCardItem[];
  locale: string;
  reducedMotion: boolean;
  stageRef: React.RefObject<HTMLDivElement | null>;
}

export function FloatingHeroCards({
  cards,
  locale,
  reducedMotion,
  stageRef,
}: FloatingHeroCardsProps) {
  const isRtl = locale === "ar";
  const visibleCards = useMemo(() => resolveVisibleFloatingCards(cards), [cards]);
  const [hasFinePointer, setHasFinePointer] = useState(false);

  const layerRefs = useRef<Array<HTMLDivElement | null>>([]);
  const targetOffsetRef = useRef<{ nx: number; ny: number }>({ nx: 0, ny: 0 });
  const currentOffsetsRef = useRef<Array<{ x: number; y: number }>>([]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const fineMq = window.matchMedia("(pointer: fine)");
    setHasFinePointer(fineMq.matches);
    const onChange = (e: MediaQueryListEvent) => setHasFinePointer(e.matches);
    fineMq.addEventListener("change", onChange);
    return () => fineMq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (visibleCards.length === 0) return;
    currentOffsetsRef.current = visibleCards.map(() => ({ x: 0, y: 0 }));

    if (reducedMotion || !hasFinePointer) {
      layerRefs.current.forEach((el) => {
        if (el) el.style.transform = "translate3d(0px, 0px, 0)";
      });
      return;
    }

    const stage = stageRef.current || window;
    let rafId = 0;

    const tick = () => {
      let moving = false;
      const { nx, ny } = targetOffsetRef.current;

      visibleCards.forEach((_, idx) => {
        const preset = FLOATING_SLOT_PRESETS[idx % FLOATING_SLOT_PRESETS.length];
        const maxShift = 22 * preset.depth;
        const targetX = nx * maxShift;
        const targetY = ny * maxShift;

        const curr = currentOffsetsRef.current[idx] || { x: 0, y: 0 };
        curr.x += (targetX - curr.x) * 0.085;
        curr.y += (targetY - curr.y) * 0.085;
        currentOffsetsRef.current[idx] = curr;

        const el = layerRefs.current[idx];
        if (el) {
          el.style.transform = `translate3d(${curr.x.toFixed(2)}px, ${curr.y.toFixed(2)}px, 0)`;
        }

        if (
          Math.abs(targetX - curr.x) > 0.08 ||
          Math.abs(targetY - curr.y) > 0.08
        ) {
          moving = true;
        }
      });

      if (moving) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const scheduleTick = () => {
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    };

    const handleMove = (e: Event) => {
      const me = e as MouseEvent;
      const bounds = stageRef.current?.getBoundingClientRect();
      const width = bounds?.width || window.innerWidth || 1;
      const height = bounds?.height || window.innerHeight || 1;
      const left = bounds?.left || 0;
      const top = bounds?.top || 0;

      const nx = Math.max(-1, Math.min(1, ((me.clientX - left) / width - 0.5) * 2));
      const ny = Math.max(-1, Math.min(1, ((me.clientY - top) / height - 0.5) * 2));
      targetOffsetRef.current = { nx, ny };
      scheduleTick();
    };

    const handleLeave = () => {
      targetOffsetRef.current = { nx: 0, ny: 0 };
      scheduleTick();
    };

    stage.addEventListener("mousemove", handleMove, { passive: true });
    stage.addEventListener("mouseleave", handleLeave, { passive: true });

    return () => {
      stage.removeEventListener("mousemove", handleMove);
      stage.removeEventListener("mouseleave", handleLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [visibleCards, reducedMotion, hasFinePointer, stageRef]);

  if (visibleCards.length === 0) return null;

  return (
    <div
      aria-label={isRtl ? "بطاقات أعمال مختارة" : "Floating featured designs"}
      className="pointer-events-none absolute inset-0 z-15 overflow-hidden"
    >
      {visibleCards.map((card, idx) => {
        const preset = FLOATING_SLOT_PRESETS[idx % FLOATING_SLOT_PRESETS.length];
        const title = (isRtl ? card.titleAr : card.titleEn) || card.titleEn || card.titleAr;

        const floatStyle = {
          "--float-rot": `${preset.rotateDeg}deg`,
          "--float-dur": `${preset.floatDurationSec}s`,
          "--float-delay": `${preset.floatDelaySec}s`,
          "--float-dx": `${preset.floatDxPx}px`,
          "--float-dy": `${preset.floatDyPx}px`,
          ...(reducedMotion
            ? { transform: `rotate(${preset.rotateDeg}deg)` }
            : {}),
        } as CSSProperties;

        const cardInner = (
          <div
            style={floatStyle}
            className={cn(
              "group relative aspect-[4/5] w-full overflow-hidden rounded-xl border border-brand-white/20 bg-brand-charcoal/85 shadow-2xl shadow-brand-charcoal/70 ring-1 ring-brand-electric/20 backdrop-blur-sm transition-colors duration-300 md:rounded-2xl",
              !reducedMotion && "animate-hero-float",
              card.href &&
                "pointer-events-auto cursor-pointer hover:border-brand-orange/80 hover:ring-brand-orange/40"
            )}
          >
            <img
              src={card.imageUrl}
              alt={title}
              loading="lazy"
              decoding="async"
              draggable={false}
              className="h-full w-full select-none object-cover object-center transition-transform duration-500 group-hover:scale-105"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-brand-charcoal/85 via-transparent to-transparent opacity-80" />
            {title && (
              <p className="pointer-events-none absolute inset-x-2 bottom-2 hidden truncate text-[10px] font-semibold text-brand-white/95 md:block">
                {title}
              </p>
            )}
          </div>
        );

        return (
          <div
            key={card.id}
            ref={(el) => {
              layerRefs.current[idx] = el;
            }}
            data-hero-floating-card={card.id}
            className={cn(
              "absolute will-change-transform",
              isRtl ? preset.rtlClass : preset.ltrClass
            )}
          >
            {card.href ? (
              <Link href={card.href} data-cursor="open" className="block">
                {cardInner}
              </Link>
            ) : (
              cardInner
            )}
          </div>
        );
      })}
    </div>
  );
}
