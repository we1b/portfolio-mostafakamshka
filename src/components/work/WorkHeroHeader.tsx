"use client";

import { useEffect, useState } from "react";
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
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  useEffect(() => {
    const mobileMq = window.matchMedia("(max-width: 767px)");
    setIsMobileViewport(mobileMq.matches);
    const onMobileChange = (e: MediaQueryListEvent) =>
      setIsMobileViewport(e.matches);
    mobileMq.addEventListener("change", onMobileChange);
    return () => mobileMq.removeEventListener("change", onMobileChange);
  }, []);

  const focalY = isMobileViewport
    ? headerVisual.mobileFocalY ?? headerVisual.focalY
    : headerVisual.focalY;

  return (
    <section
      aria-label={isRtl ? "واجهة صفحة الأعمال" : "Selected Works Header"}
      className="relative flex min-h-[450px] items-center overflow-hidden bg-brand-charcoal pt-28 pb-10 md:min-h-[560px] md:pt-36 md:pb-12 lg:min-h-[620px] lg:pt-40 lg:pb-14"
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
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-24"
        style={{
          background:
            "linear-gradient(0deg, #181A21 0%, rgba(24,26,33,0.68) 48%, rgba(24,26,33,0) 100%)",
        }}
      />

      {/* Work Page Headline Content */}
      <div className="relative z-20 mx-auto w-full max-w-[1440px] px-6 sm:px-10 lg:px-16">
        <div className="max-w-xl">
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
