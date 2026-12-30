"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowDown, ArrowUpRight, ArrowUpLeft } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { DEFAULT_HERO_EXPERIENCE } from "@/data/default-hero-config";
import { Magnetic } from "@/components/motion/Magnetic";
import { cn } from "@/lib/utils";
import type { HeroExperienceConfig, HeroSceneConfig } from "@/types/hero";
import type { CmsHomePageContent, CmsStackedCardItem } from "@/types/cms";
import { AnimatedStackedCards } from "@/components/motion/AnimatedStackedCards";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

interface InteractiveHeroProps {
  heroConfig?: HeroExperienceConfig;
  heroCopy?: CmsHomePageContent["hero"];
  stackedCards?: CmsStackedCardItem[];
}

export function InteractiveHero({
  heroConfig = DEFAULT_HERO_EXPERIENCE,
  heroCopy,
  stackedCards = [],
}: InteractiveHeroProps) {
  const locale = useLocale();
  const isRtl = locale === "ar";
  const t = useTranslations("Hero");

  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);

  const [highResReadyMap, setHighResReadyMap] = useState<
    Record<string, boolean>
  >({});
  const [reducedMotion, setReducedMotion] = useState(false);
  const [activeBeatIndex, setActiveBeatIndex] = useState(0);

  const activeScenes: HeroSceneConfig[] = useMemo(() => {
    const enabled = heroConfig.scenes
      .filter((s) => s.enabled)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    return enabled.length > 0 ? enabled : [heroConfig.scenes[0]];
  }, [heroConfig.scenes]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.innerWidth < 900) return;

    activeScenes.forEach((scene) => {
      if (!scene.highResImageUrl || highResReadyMap[scene.id]) return;
      const img = new window.Image();
      img.decoding = "async";
      img.src = scene.highResImageUrl;
      img.onload = () => {
        setHighResReadyMap((prev) => ({ ...prev, [scene.id]: true }));
      };
    });
  }, [activeScenes, highResReadyMap]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  useGSAP(
    () => {
      const section = sectionRef.current;
      const stage = stageRef.current;
      if (!section || !stage) return;

      const mm = gsap.matchMedia();

      mm.add(
        {
          isDesktop:
            "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
          isMobile:
            "(max-width: 1023px) and (prefers-reduced-motion: no-preference)",
        },
        (context) => {
          const { isDesktop } = context.conditions as {
            isDesktop: boolean;
            isMobile: boolean;
          };

          const sceneEls = gsap.utils.toArray<HTMLElement>(
            "[data-hero-scene]",
            stage
          );
          const mediaEls = gsap.utils.toArray<HTMLElement>(
            "[data-hero-media]",
            stage
          );
          const beatEls = gsap.utils.toArray<HTMLElement>(
            "[data-hero-beat]",
            stage
          );

          const totalScrollVh = isDesktop
            ? heroConfig.scrollDistanceVh
            : Math.max(220, Math.round(heroConfig.scrollDistanceVh * 0.76));

          const tl = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: section,
              start: "top top",
              end: () => `+=${(window.innerHeight * totalScrollVh) / 100}`,
              pin: stage,
              scrub: heroConfig.scrubSmoothness,
              anticipatePin: 1,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                const p = self.progress;
                if (progressBarRef.current) {
                  gsap.set(progressBarRef.current, { scaleY: p });
                }

                const beatsCount = heroConfig.textBeats.length;
                const currentBeat = Math.min(
                  beatsCount - 1,
                  Math.floor(p * beatsCount)
                );
                setActiveBeatIndex(currentBeat);
              },
            },
          });

          if (activeScenes.length === 1) {
            const scene = activeScenes[0];
            const mediaEl = mediaEls[0];
            if (mediaEl && scene) {
              const comp = isRtl ? scene.compositionAr : scene.compositionEn;
              const focalY = isDesktop ? comp.focalY : comp.mobileFocalY;
              const panX = isDesktop
                ? comp.panXPercent * 0.45
                : comp.panXPercent * 0.2;
              const panY = isDesktop
                ? comp.panYPercent * 0.45
                : comp.panYPercent * 0.25;

              // First screen: full photo (1.18) with no text; first scroll pulls frame back (1.0) while text enters; moderate zoom in (1.28 / 1.22)
              const startScale = Math.max(1.18, scene.zoomFrom);
              const pullBackScale = 1.0;
              const moderateZoomInScale = isDesktop ? 1.28 : 1.22;

              gsap.set(mediaEl, {
                transformOrigin: `${comp.focalX}% ${focalY}%`,
                scale: startScale,
                xPercent: 0,
                yPercent: 0,
              });

              tl.to(
                mediaEl,
                {
                  scale: pullBackScale,
                  xPercent: 0,
                  yPercent: 0,
                  duration: 0.42,
                  ease: "sine.inOut",
                },
                0
              );

              tl.to(
                mediaEl,
                {
                  scale: moderateZoomInScale,
                  xPercent: panX,
                  yPercent: panY,
                  duration: 0.58,
                  ease: "sine.inOut",
                },
                0.42
              );
            }
          } else {
            const count = activeScenes.length;
            const segDuration = 1 / count;

            activeScenes.forEach((scene, idx) => {
              const sceneWrapper = sceneEls[idx];
              const mediaEl = mediaEls[idx];
              if (!sceneWrapper || !mediaEl) return;

              const comp = isRtl ? scene.compositionAr : scene.compositionEn;
              const focalY = isDesktop ? comp.focalY : comp.mobileFocalY;
              const panX = isDesktop
                ? comp.panXPercent
                : comp.panXPercent * 0.32;
              const panY = isDesktop
                ? comp.panYPercent
                : comp.panYPercent * 0.5;
              const targetZoom = isDesktop
                ? scene.zoomTo
                : Math.min(scene.zoomTo, 2.25);

              const segStart = idx * segDuration;
              const overlap = Math.min(
                segDuration * 0.4,
                scene.transitionDuration * segDuration
              );

              gsap.set(sceneWrapper, {
                zIndex: idx + 1,
                autoAlpha: idx === 0 ? 1 : 0,
                clipPath:
                  idx > 0 && heroConfig.transitionMode === "EDITORIAL_WIPE"
                    ? isRtl
                      ? "inset(0% 0% 0% 100%)"
                      : "inset(0% 100% 0% 0%)"
                    : "inset(0% 0% 0% 0%)",
              });

              gsap.set(mediaEl, {
                transformOrigin: `${comp.focalX}% ${focalY}%`,
                scale: scene.zoomFrom,
                xPercent: 0,
                yPercent: 0,
              });

              if (idx > 0) {
                if (heroConfig.transitionMode === "EDITORIAL_WIPE") {
                  tl.to(
                    sceneWrapper,
                    {
                      autoAlpha: 1,
                      clipPath: "inset(0% 0% 0% 0%)",
                      duration: Math.max(0.08, overlap),
                      ease: "power2.inOut",
                    },
                    Math.max(0, segStart - overlap * 0.5)
                  );
                } else {
                  tl.to(
                    sceneWrapper,
                    {
                      autoAlpha: 1,
                      duration: Math.max(0.08, overlap),
                      ease: "sine.inOut",
                    },
                    Math.max(0, segStart - overlap * 0.5)
                  );
                }
              }

              tl.to(
                mediaEl,
                {
                  scale: targetZoom,
                  xPercent: panX,
                  yPercent: panY,
                  duration: segDuration,
                  ease: "sine.inOut",
                },
                segStart
              );
            });
          }

          const revealEls = gsap.utils.toArray<HTMLElement>(
            "[data-hero-reveal]",
            stage
          );
          const vignetteEls = gsap.utils.toArray<HTMLElement>(
            "[data-hero-vignette]",
            stage
          );

          // Photo appears completely clean on initial load (scroll 0); first scroll pulls frame back & brings text in smoothly (reverses on scroll up)
          if (vignetteEls.length > 0) {
            gsap.set(vignetteEls, { autoAlpha: 0 });
            tl.to(
              vignetteEls,
              { autoAlpha: 1, duration: 0.22, ease: "sine.out" },
              0.04
            );
          }

          if (revealEls.length > 0) {
            gsap.set(revealEls, { autoAlpha: 0, y: 28 });
            tl.to(
              revealEls,
              {
                autoAlpha: 1,
                y: 0,
                duration: 0.22,
                ease: "sine.out",
                stagger: 0.03,
              },
              0.06
            );
          }

          const beatsCount = beatEls.length;
          if (beatsCount > 0) {
            const slice = 1 / beatsCount;
            beatEls.forEach((beatEl, idx) => {
              const start = idx * slice;
              const end = (idx + 1) * slice;

              if (idx === 0) {
                gsap.set(beatEl, { autoAlpha: 0, y: 34 });
                tl.to(
                  beatEl,
                  {
                    autoAlpha: 1,
                    y: 0,
                    duration: Math.min(0.22, slice * 0.55),
                    ease: "sine.out",
                  },
                  0.06
                );
              } else {
                gsap.set(beatEl, { autoAlpha: 0, y: 34 });
                tl.to(
                  beatEl,
                  {
                    autoAlpha: 1,
                    y: 0,
                    duration: slice * 0.24,
                    ease: "power2.out",
                  },
                  start + slice * 0.04
                );
              }

              if (idx < beatsCount - 1) {
                tl.to(
                  beatEl,
                  {
                    autoAlpha: 0,
                    y: -26,
                    duration: slice * 0.2,
                    ease: "power2.in",
                  },
                  end - slice * 0.2
                );
              }
            });
          }
        }
      );

      if (typeof document !== "undefined" && document.fonts) {
        document.fonts.ready.then(() => {
          ScrollTrigger.refresh();
        });
      }

      return () => mm.revert();
    },
    {
      scope: sectionRef,
      dependencies: [
        locale,
        isRtl,
        heroConfig.scrollDistanceVh,
        heroConfig.scrubSmoothness,
        heroConfig.transitionMode,
        activeScenes,
      ],
      revertOnUpdate: true,
    }
  );

  const activeReducedScene =
    activeScenes[Math.min(activeBeatIndex, activeScenes.length - 1)] ||
    activeScenes[0];

  const positioningTag = heroCopy
    ? isRtl
      ? heroCopy.positioningTag.ar
      : heroCopy.positioningTag.en
    : t("positioningTag");

  const scrollCue = heroCopy
    ? isRtl
      ? heroCopy.scrollCue.ar
      : heroCopy.scrollCue.en
    : t("scrollCue");

  const ctaPrimaryText = heroCopy
    ? isRtl
      ? heroCopy.ctaPrimaryLabel.ar
      : heroCopy.ctaPrimaryLabel.en
    : t("ctaPrimary");

  const ctaPrimaryHref = heroCopy?.ctaPrimaryHref || "/work";

  const ctaSecondaryText = heroCopy
    ? isRtl
      ? heroCopy.ctaSecondaryLabel.ar
      : heroCopy.ctaSecondaryLabel.en
    : t("ctaSecondary");

  const ctaSecondaryHref = heroCopy?.ctaSecondaryHref || "/methodology";

  return (
    <section
      ref={sectionRef}
      aria-label={
        isRtl ? "واجهة الاستوديو التفاعلية" : "Interactive Studio Hero"
      }
      className="relative w-full bg-brand-charcoal text-brand-white"
    >
      <div
        ref={stageRef}
        className="relative h-[100svh] min-h-[640px] w-full overflow-hidden bg-brand-charcoal"
      >
        {/* PHOTOGRAPH SCENE LAYERS */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          {reducedMotion ? (
            <div className="relative h-full w-full">
              <img
                src={activeReducedScene.imageUrl}
                alt={
                  isRtl ? activeReducedScene.altAr : activeReducedScene.altEn
                }
                className="h-full w-full object-cover object-top"
              />
            </div>
          ) : (
            activeScenes.map((scene, idx) => {
              const comp = isRtl ? scene.compositionAr : scene.compositionEn;
              const isHighResLoaded = Boolean(highResReadyMap[scene.id]);

              return (
                <div
                  key={scene.id}
                  data-hero-scene={scene.id}
                  className="absolute inset-0 h-full w-full overflow-hidden"
                  style={{ zIndex: idx + 1 }}
                >
                  <div
                    data-hero-media={scene.id}
                    className="relative h-full w-full will-change-transform"
                    style={{
                      backgroundImage: scene.blurDataURL
                        ? `url(${scene.blurDataURL})`
                        : undefined,
                      backgroundSize: "cover",
                      backgroundPosition: `${comp.focalX}% ${comp.focalY}%`,
                    }}
                  >
                    <picture>
                      {scene.mobileImageUrl && (
                        <source
                          media="(max-width: 768px)"
                          srcSet={scene.mobileImageUrl}
                        />
                      )}
                      <img
                        src={scene.imageUrl}
                        alt={isRtl ? scene.altAr : scene.altEn}
                        fetchPriority={idx === 0 ? "high" : "auto"}
                        decoding={idx === 0 ? "sync" : "async"}
                        draggable={false}
                        className="h-full w-full select-none object-cover"
                        style={{
                          objectPosition: `${comp.focalX}% ${comp.focalY}%`,
                        }}
                      />
                    </picture>

                    {scene.highResImageUrl && (
                      <img
                        src={scene.highResImageUrl}
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                        className={cn(
                          "pointer-events-none absolute inset-0 h-full w-full select-none object-cover transition-opacity duration-500",
                          isHighResLoaded ? "opacity-100" : "opacity-0"
                        )}
                        style={{
                          objectPosition: `${comp.focalX}% ${comp.focalY}%`,
                        }}
                      />
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* EDITORIAL DIRECTIONAL VIGNETTE */}
        <div
          aria-hidden="true"
          data-hero-vignette="true"
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            background: isRtl
              ? "linear-gradient(270deg, rgba(24,26,33,0.88) 0%, rgba(24,39,107,0.52) 42%, rgba(24,26,33,0.12) 74%, rgba(24,26,33,0.38) 100%)"
              : "linear-gradient(90deg, rgba(24,26,33,0.88) 0%, rgba(24,39,107,0.52) 42%, rgba(24,26,33,0.12) 74%, rgba(24,26,33,0.38) 100%)",
          }}
        />
        <div
          aria-hidden="true"
          data-hero-vignette="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-52"
          style={{
            background:
              "linear-gradient(0deg, rgba(24,26,33,0.95) 0%, rgba(24,26,33,0.55) 50%, rgba(24,26,33,0) 100%)",
          }}
        />

        {/* EDITORIAL FOREGROUND CONTENT GRID */}
        <div className="relative z-20 mx-auto flex h-full max-w-[1440px] flex-col justify-between px-6 pt-24 pb-8 sm:px-10 lg:px-16 lg:pt-28 lg:pb-12">
          {/* Clean Top Positioning Strip (Reveals on scroll so photo starts text-free) */}
          <div
            data-hero-reveal="true"
            className="flex flex-wrap items-center justify-between gap-4 border-b border-brand-white/15 pb-4"
          >
            <div className="flex items-center gap-3">
              <span className="inline-block h-2 w-2 rounded-full bg-brand-orange" />
              <p className="text-xs font-medium tracking-wider text-brand-sky uppercase">
                {positioningTag}
              </p>
            </div>
          </div>

          {/* Center-Start Scroll-Synchronized Narrative Beats */}
          <div className="relative my-auto flex min-h-[300px] w-full max-w-2xl items-center py-6 lg:min-h-[360px]">
            {reducedMotion ? (
              <div className="w-full space-y-5 rounded-2xl border border-brand-white/15 bg-brand-charcoal/80 p-6 backdrop-blur-md sm:p-8">
                <p className="text-xs font-semibold tracking-widest text-brand-orange uppercase">
                  {t("reducedMotionNote")}
                </p>
                <div className="flex flex-wrap gap-2">
                  {heroConfig.textBeats.map((beat, idx) => (
                    <button
                      key={beat.id}
                      type="button"
                      onClick={() => setActiveBeatIndex(idx)}
                      className={cn(
                        "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                        activeBeatIndex === idx
                          ? "border-brand-orange bg-brand-orange text-brand-white"
                          : "border-brand-white/20 bg-brand-charcoal text-brand-white/75 hover:border-brand-electric"
                      )}
                    >
                      {isRtl ? beat.labelAr : beat.labelEn}
                    </button>
                  ))}
                </div>
                {(() => {
                  const beat =
                    heroConfig.textBeats[activeBeatIndex] ||
                    heroConfig.textBeats[0];
                  return (
                    <div className="space-y-4 pt-2">
                      <p className="text-sm font-medium text-brand-sky">
                        {isRtl ? beat.eyebrowAr : beat.eyebrowEn}
                      </p>
                      <h1 className="font-display-active text-3xl font-bold text-brand-white sm:text-5xl">
                        {isRtl ? beat.titleAr : beat.titleEn}
                      </h1>
                      <p className="font-body-active max-w-xl text-base text-brand-white/80 sm:text-lg">
                        {isRtl ? beat.subtitleAr : beat.subtitleEn}
                      </p>
                    </div>
                  );
                })()}
              </div>
            ) : (
              <div className="relative w-full">
                {heroConfig.textBeats.map((beat, idx) => (
                  <div
                    key={beat.id}
                    data-hero-beat={beat.id}
                    className={cn(
                      "w-full",
                      idx === 0
                        ? "relative"
                        : "pointer-events-none absolute inset-x-0 top-0"
                    )}
                  >
                    <div className="mb-4 inline-flex items-center gap-2.5 rounded-full border border-brand-electric/40 bg-brand-indigo/65 px-3.5 py-1.5 backdrop-blur-md">
                      <span className="h-1.5 w-1.5 rounded-full bg-brand-orange" />
                      <span className="text-xs font-semibold tracking-wider text-brand-sky uppercase">
                        {isRtl ? beat.labelAr : beat.labelEn}
                      </span>
                      <span className="text-brand-white/30">·</span>
                      <span className="text-xs font-medium text-brand-white/90">
                        {isRtl ? beat.eyebrowAr : beat.eyebrowEn}
                      </span>
                    </div>

                    {idx === 0 && (
                      <p className="font-display-active mb-2 text-lg font-bold tracking-wide text-brand-sky sm:text-2xl">
                        {isRtl ? "مصطفى كمشكاة" : "Mustafa Kamshka"}
                      </p>
                    )}

                    <h1 className="font-display-active text-4xl font-bold text-brand-white drop-shadow-sm sm:text-6xl lg:text-[4.25rem]">
                      {isRtl ? beat.titleAr : beat.titleEn}
                    </h1>

                    <p className="font-body-active mt-5 max-w-xl text-base text-brand-white/85 sm:text-lg lg:text-xl">
                      {isRtl ? beat.subtitleAr : beat.subtitleEn}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bottom Action Bar & Stacked Cards + Scroll Cue */}
          <div
            data-hero-reveal="true"
            className="flex flex-wrap items-end justify-between gap-4 lg:flex-nowrap lg:gap-6"
          >
            <div className="flex flex-wrap items-center gap-4">
              <Magnetic>
                <Link
                  href={ctaPrimaryHref}
                  data-cursor="explore"
                  className="group inline-flex items-center gap-2.5 rounded-full bg-brand-orange px-6 py-3.5 text-sm font-semibold text-brand-white transition-colors hover:bg-brand-electric"
                >
                  <span>{ctaPrimaryText}</span>
                  {isRtl ? (
                    <ArrowUpLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5 group-hover:-translate-y-0.5" />
                  ) : (
                    <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  )}
                </Link>
              </Magnetic>

              <Magnetic>
                <Link
                  href={ctaSecondaryHref}
                  data-cursor="open"
                  className="inline-flex items-center gap-2 rounded-full border border-brand-white/25 bg-brand-charcoal/65 px-6 py-3.5 text-sm font-semibold text-brand-white backdrop-blur-md transition-colors hover:border-brand-sky hover:text-brand-sky"
                >
                  <span>{ctaSecondaryText}</span>
                </Link>
              </Magnetic>
            </div>

            <div className="flex flex-wrap items-end gap-4 sm:flex-nowrap lg:gap-6">
              {stackedCards.length > 0 && (
                <div className="hidden sm:block">
                  <AnimatedStackedCards
                    cards={stackedCards}
                    locale={locale}
                    variant="hero"
                  />
                </div>
              )}

              {!reducedMotion && (
                <div className="flex items-center gap-3 text-xs font-medium text-brand-white/75">
                  <span>{scrollCue}</span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full border border-brand-white/20 bg-brand-charcoal/65 backdrop-blur-md">
                    <ArrowDown className="h-4 w-4 animate-bounce text-brand-orange" />
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* VERTICAL SCROLL RAIL INDICATOR */}
        {!reducedMotion && (
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute top-1/2 z-20 hidden h-44 w-[2px] -translate-y-1/2 bg-brand-white/15 lg:block",
              isRtl ? "left-7" : "right-7"
            )}
          >
            <div
              ref={progressBarRef}
              className="h-full w-full origin-top scale-y-0 bg-brand-orange"
            />
          </div>
        )}
      </div>
    </section>
  );
}
