"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpLeft,
  ArrowUpRight,
  Sparkles,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { CmsProject } from "@/types/cms";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP);
}

interface DeckSlideItem {
  slideId: string;
  imageUrl: string;
  altEn: string;
  altAr: string;
  project: CmsProject;
  projectIndex: number;
  subImageIndex: number;
}

export interface InteractiveProjectShowcaseProps {
  projects: CmsProject[];
  locale: string;
  eyebrow?: string;
  heading?: string;
  subheading?: string;
  viewAllLabel?: string;
  viewProjectLabel?: string;
  showViewAllLink?: boolean;
  isPreviewMode?: boolean;
  isAdminInlinePreview?: boolean;
}

function getProjectPrimaryImage(project: CmsProject): string {
  if (project.coverImageUrl) return project.coverImageUrl;
  if (project.showcaseImages.length > 0 && project.showcaseImages[0]) {
    return project.showcaseImages[0];
  }
  for (const block of project.blocks) {
    if (block.images.length > 0 && block.images[0]?.url) {
      return block.images[0].url;
    }
  }
  return "";
}

function getProjectAllShowcaseImages(project: CmsProject): string[] {
  const primary = getProjectPrimaryImage(project);
  const extras = (project.showcaseImages || []).filter(
    (u) => Boolean(u) && u !== primary
  );
  return primary ? [primary, ...extras] : extras;
}

export function InteractiveProjectShowcase({
  projects,
  locale,
  eyebrow,
  heading,
  subheading,
  viewAllLabel,
  viewProjectLabel,
  showViewAllLink = true,
  isPreviewMode = false,
  isAdminInlinePreview = false,
}: InteractiveProjectShowcaseProps) {
  const isRtl = locale === "ar";

  // Filter strictly to showcase-enabled projects that actually have real visual artwork
  const validProjects = useMemo(() => {
    return [...projects]
      .filter((p) => p.inShowcase !== false && Boolean(getProjectPrimaryImage(p)))
      .sort((a, b) => a.showcaseOrder - b.showcaseOrder);
  }, [projects]);

  // Build layered deck items:
  // - Multiple projects: each card represents a project (with optional sub-gallery switcher on active project!)
  // - Single project with multiple showcase images: fans out that project's artwork boards as layered cards!
  const deckItems: DeckSlideItem[] = useMemo(() => {
    if (validProjects.length === 0) return [];

    if (validProjects.length === 1) {
      const onlyProj = validProjects[0];
      const imgs = getProjectAllShowcaseImages(onlyProj);
      return imgs.map((url, idx) => ({
        slideId: `${onlyProj.id}-img-${idx}`,
        imageUrl: url,
        altEn: `${onlyProj.titleEn} — Artwork ${idx + 1}`,
        altAr: `${onlyProj.titleAr} — تصميم ${idx + 1}`,
        project: onlyProj,
        projectIndex: 0,
        subImageIndex: idx,
      }));
    }

    return validProjects.map((proj, pIdx) => ({
      slideId: proj.id,
      imageUrl: getProjectPrimaryImage(proj),
      altEn: proj.titleEn,
      altAr: proj.titleAr,
      project: proj,
      projectIndex: pIdx,
      subImageIndex: 0,
    }));
  }, [validProjects]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [displayedIndex, setDisplayedIndex] = useState(0);
  const [activeSubImageIdx, setActiveSubImageIdx] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  const containerRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const textPanelRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const isInitialMountRef = useRef(true);

  // Clamp index if projects list changes dynamically in CMS preview
  useEffect(() => {
    if (deckItems.length === 0) {
      setActiveIndex(0);
      setDisplayedIndex(0);
      return;
    }
    if (activeIndex >= deckItems.length) {
      setActiveIndex(0);
      setDisplayedIndex(0);
    }
  }, [deckItems.length, activeIndex]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const goToSlide = useCallback(
    (nextIdx: number) => {
      if (deckItems.length <= 1) return;
      const normalized =
        ((nextIdx % deckItems.length) + deckItems.length) % deckItems.length;
      if (normalized === activeIndex) return;
      setActiveSubImageIdx(0);
      setActiveIndex(normalized);
    },
    [deckItems.length, activeIndex]
  );

  const goNext = useCallback(() => {
    goToSlide(activeIndex + 1);
  }, [goToSlide, activeIndex]);

  const goPrev = useCallback(() => {
    goToSlide(activeIndex - 1);
  }, [goToSlide, activeIndex]);

  // Compute shortest signed relative offset from activeIndex for layered depth hierarchy
  const getRelativeOffset = useCallback(
    (cardIndex: number, currentActive: number, total: number): number => {
      if (total <= 1) return 0;
      if (total === 2) return cardIndex - currentActive;

      let diff = cardIndex - currentActive;
      const half = total / 2;
      if (diff > half) diff -= total;
      if (diff < -half) diff += total;
      return diff;
    },
    []
  );

  // GSAP Layered-Card Choreography
  useGSAP(
    () => {
      const stage = stageRef.current;
      if (!stage || deckItems.length === 0) return;

      const cardEls = gsap.utils.toArray<HTMLElement>(
        "[data-showcase-card]",
        stage
      );
      if (cardEls.length === 0) return;

      const isMobile = window.innerWidth < 768;
      const dirSign = isRtl ? -1 : 1;
      const total = deckItems.length;
      const animDuration =
        reducedMotion || isInitialMountRef.current ? 0 : 0.72;

      cardEls.forEach((cardEl, idx) => {
        const rel = getRelativeOffset(idx, activeIndex, total);
        const absRel = Math.abs(rel);

        let xPct = 0;
        let yPct = 0;
        let scale = 1;
        let rot = 0;
        let alpha = 1;
        let zIdx = 30;

        if (rel === 0) {
          xPct = 0;
          yPct = 0;
          scale = 1;
          rot = 0;
          alpha = 1;
          zIdx = 30;
        } else if (absRel === 1) {
          const sign = rel > 0 ? 1 : -1;
          xPct = sign * (isMobile ? 31 : 45) * dirSign;
          yPct = isMobile ? 3.5 : 4.5;
          scale = isMobile ? 0.86 : 0.84;
          rot = reducedMotion ? 0 : sign * 5.5 * dirSign;
          alpha = 0.74;
          zIdx = 20;
        } else if (absRel === 2 && total >= 5) {
          const sign = rel > 0 ? 1 : -1;
          xPct = sign * (isMobile ? 52 : 76) * dirSign;
          yPct = isMobile ? 7 : 9.5;
          scale = isMobile ? 0.74 : 0.71;
          rot = reducedMotion ? 0 : sign * 9 * dirSign;
          alpha = 0.34;
          zIdx = 10;
        } else {
          const sign = rel >= 0 ? 1 : -1;
          xPct = sign * 88 * dirSign;
          yPct = 12;
          scale = 0.62;
          rot = 0;
          alpha = 0;
          zIdx = 1;
        }

        gsap.set(cardEl, { zIndex: zIdx });
        gsap.to(cardEl, {
          xPercent: xPct,
          yPercent: yPct,
          scale,
          rotation: rot,
          autoAlpha: alpha,
          duration: animDuration,
          ease: "power3.inOut",
          overwrite: "auto",
        });
      });

      isInitialMountRef.current = false;
    },
    {
      scope: containerRef,
      dependencies: [
        activeIndex,
        deckItems.length,
        isRtl,
        reducedMotion,
        getRelativeOffset,
      ],
    }
  );

  // Synchronized GSAP Editorial Text Transition
  useEffect(() => {
    if (displayedIndex === activeIndex) return;

    const panel = textPanelRef.current;
    if (!panel || reducedMotion) {
      setDisplayedIndex(activeIndex);
      return;
    }

    // If single project flipping sub-artworks, update counter smoothly without full text fade
    const prevProjId = deckItems[displayedIndex]?.project.id;
    const nextProjId = deckItems[activeIndex]?.project.id;
    if (prevProjId && prevProjId === nextProjId) {
      setDisplayedIndex(activeIndex);
      return;
    }

    const tween = gsap.to(panel, {
      autoAlpha: 0,
      y: -12,
      duration: 0.19,
      ease: "power2.in",
      onComplete: () => {
        setDisplayedIndex(activeIndex);
        gsap.fromTo(
          panel,
          { autoAlpha: 0, y: 16 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.44,
            ease: "power3.out",
          }
        );
      },
    });

    return () => {
      tween.kill();
    };
  }, [activeIndex, displayedIndex, reducedMotion, deckItems]);

  // Drag / Swipe Gesture Handlers
  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (deckItems.length <= 1) return;
    dragStartRef.current = { x: e.clientX, y: e.clientY, active: true };
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current.active || deckItems.length <= 1) return;
    const deltaX = e.clientX - dragStartRef.current.x;
    const deltaY = e.clientY - dragStartRef.current.y;
    dragStartRef.current.active = false;

    // Only trigger horizontal swipe when horizontal travel dominates vertical scroll
    if (Math.abs(deltaX) > 42 && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
      if (isRtl) {
        if (deltaX > 0) goNext();
        else goPrev();
      } else {
        if (deltaX < 0) goNext();
        else goPrev();
      }
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (deckItems.length <= 1) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      if (isRtl) goPrev();
      else goNext();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      if (isRtl) goNext();
      else goPrev();
    }
  };

  if (deckItems.length === 0) {
    if (isAdminInlinePreview) {
      return (
        <div className="rounded-2xl border border-dashed border-brand-white/20 bg-brand-charcoal/80 p-10 text-center text-xs text-brand-white/70">
          Upload a real project cover image and enable{" "}
          <strong className="text-brand-sky">Include in Interactive Showcase</strong>{" "}
          on at least one project to preview the layered-card showcase here.
        </div>
      );
    }
    return null;
  }

  const displayedSlide = deckItems[displayedIndex] || deckItems[0];
  const activeProject = displayedSlide.project;
  const projectMultiImages =
    validProjects.length > 1
      ? getProjectAllShowcaseImages(activeProject)
      : [];

  const ExternalArrow = isRtl ? ArrowUpLeft : ArrowUpRight;
  const PrevArrowIcon = isRtl ? ArrowRight : ArrowLeft;
  const NextArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const previewSuffix = isPreviewMode ? "?preview=1" : "";

  const formatNumber = (n: number) => {
    const str = String(n).padStart(2, "0");
    if (!isRtl) return str;
    return str.replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
  };

  return (
    <section
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label={
        isRtl
          ? "العرض التفاعلي للأعمال المختارة"
          : "Interactive Selected Projects Showcase"
      }
      className={cn(
        "relative overflow-hidden bg-brand-charcoal text-brand-white focus:outline-none",
        isAdminInlinePreview ? "rounded-2xl border border-brand-white/15 py-10" : "py-24 lg:py-32"
      )}
    >
      {/* Subtle Architectural Studio Ambient Glow (Strictly Approved Indigo & Electric Blue) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-65"
        style={{
          background:
            "radial-gradient(circle at 30% 50%, rgba(24,39,107,0.58) 0%, rgba(24,26,33,0) 62%)",
        }}
      />

      <div className="relative z-10 mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
        {/* Section Header */}
        {(eyebrow || heading || (showViewAllLink && viewAllLabel)) && (
          <div className="mb-14 flex flex-wrap items-end justify-between gap-6 border-b border-brand-white/12 pb-8 lg:mb-16">
            <div className="max-w-2xl space-y-3">
              {eyebrow && (
                <div className="flex items-center gap-2.5">
                  <Sparkles className="h-4 w-4 text-brand-orange" />
                  <span className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
                    {eyebrow}
                  </span>
                </div>
              )}
              {heading && (
                <h2 className="font-display-active text-3xl font-bold text-brand-white sm:text-5xl">
                  {heading}
                </h2>
              )}
              {subheading && (
                <p className="font-body-active text-sm text-brand-white/75 sm:text-base">
                  {subheading}
                </p>
              )}
            </div>

            {showViewAllLink && viewAllLabel && !isAdminInlinePreview && (
              <Link
                href={`/work${previewSuffix}`}
                data-cursor="explore"
                className="inline-flex items-center gap-2 rounded-full border border-brand-electric/45 bg-brand-indigo/55 px-6 py-3 text-xs font-semibold text-brand-white transition-colors hover:border-brand-orange hover:bg-brand-orange"
              >
                <span>{viewAllLabel}</span>
                <ExternalArrow className="h-4 w-4" />
              </Link>
            )}
          </div>
        )}

        {/* Balanced Side-by-Side Desktop Composition / Vertical Mobile Composition */}
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* 1. LAYERED OVERLAPPING ARTWORK STAGE (7 Columns on Desktop) */}
          <div className="lg:col-span-7">
            <div
              ref={stageRef}
              onPointerDown={handlePointerDown}
              onPointerUp={handlePointerUp}
              data-cursor={deckItems.length > 1 ? "drag" : "view"}
              className="relative mx-auto flex h-[380px] w-full items-center justify-center select-none sm:h-[470px] lg:h-[540px]"
            >
              {deckItems.map((slide, idx) => {
                const rel = getRelativeOffset(
                  idx,
                  activeIndex,
                  deckItems.length
                );
                const isCenter = rel === 0;
                const isNeighbor = Math.abs(rel) === 1 || Math.abs(rel) === 2;

                // Allow switching sub-images on the active center project when multi-project mode has extra preview frames
                const currentArtworkUrl =
                  isCenter &&
                  projectMultiImages.length > 1 &&
                  projectMultiImages[activeSubImageIdx]
                    ? projectMultiImages[activeSubImageIdx]
                    : slide.imageUrl;

                return (
                  <div
                    key={slide.slideId}
                    data-showcase-card={slide.slideId}
                    data-showcase-active={isCenter ? "true" : "false"}
                    onClick={() => {
                      if (!isCenter && isNeighbor) {
                        goToSlide(idx);
                      }
                    }}
                    data-cursor={isCenter ? "view" : isNeighbor ? "explore" : undefined}
                    className={cn(
                      "absolute aspect-[4/5] w-[66%] max-w-[390px] overflow-hidden rounded-2xl border bg-brand-charcoal transition-[border-color,box-shadow] duration-300 will-change-transform sm:w-[60%] lg:w-[62%] lg:max-w-[430px]",
                      isCenter
                        ? "border-brand-electric/55 shadow-[0_28px_70px_rgba(0,0,0,0.68)]"
                        : "cursor-pointer border-brand-white/15 shadow-[0_18px_40px_rgba(0,0,0,0.48)] hover:border-brand-sky/50"
                    )}
                  >
                    <img
                      src={currentArtworkUrl}
                      alt={isRtl ? slide.altAr : slide.altEn}
                      draggable={false}
                      style={{
                        objectPosition: `${slide.project.coverFocalX ?? 50}% ${slide.project.coverFocalY ?? 50}%`,
                      }}
                      className="h-full w-full object-cover"
                    />

                    {/* Subtle inactive depth dimmer so active artwork commands hierarchy */}
                    {!isCenter && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-brand-charcoal/30 transition-opacity hover:opacity-10"
                      />
                    )}

                    {/* Optional Draft Badge visible only in Admin Preview */}
                    {slide.project.status === "DRAFT" && (
                      <span className="absolute top-3.5 left-3.5 rounded-full bg-brand-orange px-3 py-1 text-[10px] font-bold tracking-wider text-brand-white uppercase shadow-md">
                        Draft Preview
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Sub-Artwork Frame Switcher (if active project has additional preview boards in multi-project showcase) */}
            {projectMultiImages.length > 1 && (
              <div className="mt-4 flex items-center justify-center gap-2">
                {projectMultiImages.map((thumbUrl, sIdx) => (
                  <button
                    key={`${activeProject.id}-sub-${sIdx}`}
                    type="button"
                    onClick={() => setActiveSubImageIdx(sIdx)}
                    aria-label={
                      isRtl
                        ? `معاينة لوحة رقم ${sIdx + 1}`
                        : `Preview board ${sIdx + 1}`
                    }
                    className={cn(
                      "h-11 w-11 overflow-hidden rounded-lg border transition-all",
                      activeSubImageIdx === sIdx
                        ? "scale-105 border-brand-orange ring-2 ring-brand-orange/40"
                        : "border-brand-white/20 opacity-60 hover:opacity-100"
                    )}
                  >
                    <img
                      src={thumbUrl}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 2. SYNCHRONIZED EDITORIAL PROJECT INFORMATION PANEL (5 Columns on Desktop) */}
          <div className="flex flex-col justify-between lg:col-span-5">
            {/* Progress Counter & Minimalist Navigation Controls */}
            <div className="mb-6 flex items-center justify-between border-b border-brand-white/12 pb-4">
              <div className="flex items-center gap-3">
                <span className="font-display-active text-lg font-bold text-brand-orange">
                  {formatNumber(displayedIndex + 1)}
                </span>
                <span className="h-[1px] w-8 bg-brand-white/25" />
                <span className="font-display-active text-sm font-semibold text-brand-white/55">
                  {formatNumber(deckItems.length)}
                </span>
              </div>

              {deckItems.length > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label={isRtl ? "المشروع السابق" : "Previous project"}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-brand-white/20 bg-brand-indigo/35 text-brand-white transition-colors hover:border-brand-electric hover:bg-brand-electric"
                  >
                    <PrevArrowIcon className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label={isRtl ? "المشروع التالي" : "Next project"}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-brand-white/20 bg-brand-indigo/35 text-brand-white transition-colors hover:border-brand-electric hover:bg-brand-electric"
                  >
                    <NextArrowIcon className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Synchronized Project Metadata Block */}
            <div
              ref={textPanelRef}
              data-testid="showcase-active-text"
              className="space-y-5 will-change-transform"
            >
              <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold tracking-wider uppercase">
                <span className="rounded-full border border-brand-electric/45 bg-brand-indigo/65 px-3.5 py-1 text-brand-sky">
                  {isRtl ? activeProject.categoryAr : activeProject.categoryEn}
                </span>
                {activeProject.year && (
                  <span className="text-brand-white/55">
                    · {activeProject.year}
                  </span>
                )}
                {(isRtl ? activeProject.clientAr : activeProject.clientEn) && (
                  <span className="text-brand-white/75">
                    · {isRtl ? activeProject.clientAr : activeProject.clientEn}
                  </span>
                )}
              </div>

              <h3 className="font-display-active text-3xl font-bold text-brand-white sm:text-4xl lg:text-[2.65rem]">
                {isRtl ? activeProject.titleAr : activeProject.titleEn}
              </h3>

              {(isRtl ? activeProject.summaryAr : activeProject.summaryEn) && (
                <p className="font-body-active text-base text-brand-white/78 sm:text-lg">
                  {isRtl ? activeProject.summaryAr : activeProject.summaryEn}
                </p>
              )}

              {/* Services Tags */}
              {(isRtl
                ? activeProject.servicesAr
                : activeProject.servicesEn
              ).length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {(isRtl
                    ? activeProject.servicesAr
                    : activeProject.servicesEn
                  )
                    .slice(0, 5)
                    .map((srv, sIdx) => (
                      <span
                        key={`${activeProject.id}-srv-${sIdx}`}
                        className="rounded-full border border-brand-white/15 bg-brand-white/[0.04] px-3 py-1 text-xs text-brand-white/80"
                      >
                        {srv}
                      </span>
                    ))}
                </div>
              )}

              {/* Case Study Action Link */}
              {!isAdminInlinePreview && (
                <div className="pt-3">
                  <Link
                    href={`/work/${activeProject.slug}${previewSuffix}`}
                    data-cursor="view"
                    className="group inline-flex items-center gap-2.5 rounded-full bg-brand-orange px-7 py-3.5 text-sm font-semibold text-brand-white transition-colors hover:bg-brand-electric"
                  >
                    <span>
                      {viewProjectLabel ||
                        (isRtl ? "عرض دراسة الحالة" : "Open Case Study")}
                    </span>
                    <ExternalArrow className="h-4 w-4 transition-transform group-hover:-translate-y-0.5" />
                  </Link>
                </div>
              )}
            </div>

            {/* Subtle Progress Dots */}
            {deckItems.length > 1 && (
              <div className="mt-8 flex items-center gap-2 pt-4">
                {deckItems.map((slide, idx) => (
                  <button
                    key={`dot-${slide.slideId}`}
                    type="button"
                    onClick={() => goToSlide(idx)}
                    aria-label={
                      isRtl
                        ? `انتقل إلى ${slide.altAr}`
                        : `Go to ${slide.altEn}`
                    }
                    className={cn(
                      "h-1.5 rounded-full transition-all duration-300",
                      idx === activeIndex
                        ? "w-8 bg-brand-orange"
                        : "w-2.5 bg-brand-white/25 hover:bg-brand-sky"
                    )}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
