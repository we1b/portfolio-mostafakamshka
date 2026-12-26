"use client";

import { useEffect, useRef, useState } from "react";
import { FloatingHeroCards } from "@/components/hero/FloatingHeroCards";
import type { CmsWorkHeaderVisualConfig } from "@/types/cms";

interface WorkHeroHeaderProps {
  locale: string;
  eyebrow: string;
  heading: string;
  description: string;
  headerVisual: CmsWorkHeaderVisualConfig;
}

export function WorkHeroHeader({
  locale,
  eyebrow,
  heading,
  description,
  headerVisual,
}: WorkHeroHeaderProps) {
  const isRtl = locale === "ar";
  const stageRef = useRef<HTMLDivElement>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onMotionChange = (e: MediaQueryListEvent) =>
      setReducedMotion(e.matches);
    mq.addEventListener("change", onMotionChange);

    const mobileMq = window.matchMedia("(max-width: 767px)");
    setIsMobileViewport(mobileMq.matches);
    const onMobileChange = (e: MediaQueryListEvent) =>
      setIsMobileViewport(e.matches);
    mobileMq.addEventListener("change", onMobileChange);

    return () => {
      mq.removeEventListener("change", onMotionChange);
      mobileMq.removeEventListener("change", onMobileChange);
    };
  }, []);

  const focalY = isMobileViewport
    ? headerVisual.mobileFocalY ?? headerVisual.focalY
    : headerVisual.focalY;

  return (
    <section
      ref={stageRef}
      aria-label={isRtl ? "واجهة صفحة الأعمال" : "Selected Works Header"}
      className="relative flex min-h-[600px] items-start overflow-hidden bg-brand-charcoal pt-32 pb-36 md:min-h-[660px] md:items-center md:pt-36 md:pb-28 lg:min-h-[720px] lg:pt-44 lg:pb-32"
    >
      {/* Background Personal-Branding Studio Photo */}
      <div
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        style={{
          backgroundImage: headerVisual.blurDataURL
            ? `url(${headerVisual.blurDataURL})`
            : undefined,
          backgroundSize: "cover",
          backgroundPosition: `${headerVisual.focalX}% ${focalY}%`,
        }}
      >
        <picture>
          {headerVisual.mobileImageUrl && (
            <source
              media="(max-width: 768px)"
              srcSet={headerVisual.mobileImageUrl}
            />
          )}
          <img
            src={headerVisual.imageUrl}
            alt={isRtl ? headerVisual.altAr : headerVisual.altEn}
            fetchPriority="high"
            decoding="sync"
            draggable={false}
            className="h-full w-full select-none object-cover"
            style={{
              objectPosition: `${headerVisual.focalX}% ${focalY}%`,
            }}
          />
        </picture>
      </div>

      {/* Directional & Bottom Seam Vignettes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10"
        style={{
          background: isRtl
            ? "linear-gradient(270deg, rgba(24,26,33,0.9) 0%, rgba(24,39,107,0.58) 44%, rgba(24,26,33,0.14) 76%, rgba(24,26,33,0.34) 100%)"
            : "linear-gradient(90deg, rgba(24,26,33,0.9) 0%, rgba(24,39,107,0.58) 44%, rgba(24,26,33,0.14) 76%, rgba(24,26,33,0.34) 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-44"
        style={{
          background:
            "linear-gradient(0deg, #181A21 0%, rgba(24,26,33,0.68) 48%, rgba(24,26,33,0) 100%)",
        }}
      />

      {/* Floating Design Cards around Header Image */}
      <FloatingHeroCards
        cards={headerVisual.floatingCards}
        locale={locale}
        reducedMotion={reducedMotion}
        stageRef={stageRef}
      />

      {/* Work Page Headline Content */}
      <div className="pointer-events-none relative z-20 mx-auto w-full max-w-[1440px] px-6 sm:px-10 lg:px-16">
        <div className="pointer-events-auto max-w-xl">
          <span className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
            {eyebrow}
          </span>
          <h1 className="font-display-active mt-4 text-4xl font-bold text-brand-white sm:text-6xl lg:text-[4.25rem]">
            {heading}
          </h1>
          <p className="font-body-active mt-5 max-w-lg text-base text-brand-white/80 sm:text-lg">
            {description}
          </p>
        </div>
      </div>
    </section>
  );
}
