"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";
import type { CmsFolderColor } from "@/types/cms";

export interface FolderBrandTheme {
  stops: [string, string, string];
  fallbackGradient: string;
  tabTextClass: string;
  badgeClass: string;
  accentTextClass: string;
  cardSurfaceClass: string;
}

/**
 * Strictly derived from Mustafa Kamshka Studio's approved brand palette:
 * Primary Indigo (#18276B), Electric Blue (#1E8BFC), Supporting Sky (#79ADFB),
 * Accent Orange (#F77635), Dark Charcoal (#181A21), White (#FFFFFF).
 */
export const FOLDER_BRAND_THEMES: Record<CmsFolderColor, FolderBrandTheme> = {
  orange: {
    stops: ["#F77635", "#f98a52", "#d95718"],
    fallbackGradient:
      "linear-gradient(115deg, #F77635 0%, #f98a52 50%, #d95718 100%)",
    tabTextClass: "text-brand-white",
    badgeClass: "bg-brand-charcoal/35 text-brand-white border-white/20",
    accentTextClass: "text-brand-white/90",
    cardSurfaceClass: "bg-brand-charcoal/35 border-white/20",
  },
  sky: {
    stops: ["#79ADFB", "#4b97fc", "#1E8BFC"],
    fallbackGradient:
      "linear-gradient(115deg, #79ADFB 0%, #4b97fc 52%, #1E8BFC 100%)",
    tabTextClass: "text-brand-charcoal",
    badgeClass: "bg-brand-charcoal/25 text-brand-white border-white/25",
    accentTextClass: "text-brand-white",
    cardSurfaceClass: "bg-brand-indigo/45 border-white/25",
  },
  electric: {
    stops: ["#1E8BFC", "#1a62cc", "#18276B"],
    fallbackGradient:
      "linear-gradient(115deg, #1E8BFC 0%, #1a62cc 55%, #18276B 100%)",
    tabTextClass: "text-brand-white",
    badgeClass: "bg-brand-charcoal/35 text-brand-sky border-brand-sky/30",
    accentTextClass: "text-brand-sky",
    cardSurfaceClass: "bg-brand-charcoal/40 border-white/18",
  },
  indigo: {
    stops: ["#18276B", "#1e3a9a", "#1E8BFC"],
    fallbackGradient:
      "linear-gradient(115deg, #18276B 0%, #1e3a9a 56%, #1E8BFC 100%)",
    tabTextClass: "text-brand-white",
    badgeClass: "bg-brand-electric/25 text-brand-sky border-brand-sky/30",
    accentTextClass: "text-brand-sky",
    cardSurfaceClass: "bg-brand-charcoal/45 border-brand-sky/20",
  },
  sunset: {
    stops: ["#18276B", "#1E8BFC", "#F77635"],
    fallbackGradient:
      "linear-gradient(110deg, #18276B 0%, #1E8BFC 45%, #F77635 100%)",
    tabTextClass: "text-brand-white",
    badgeClass: "bg-brand-charcoal/40 text-brand-white border-white/20",
    accentTextClass: "text-brand-white/95",
    cardSurfaceClass: "bg-brand-charcoal/45 border-white/20",
  },
  charcoal: {
    stops: ["#181A21", "#1b2547", "#18276B"],
    fallbackGradient:
      "linear-gradient(115deg, #181A21 0%, #1b2547 55%, #18276B 100%)",
    tabTextClass: "text-brand-sky",
    badgeClass: "bg-brand-orange/20 text-brand-orange border-brand-orange/35",
    accentTextClass: "text-brand-sky",
    cardSurfaceClass: "bg-white/[0.05] border-brand-sky/20",
  },
};

export const FOLDER_COLOR_CYCLE: CmsFolderColor[] = [
  "orange",
  "sky",
  "electric",
  "indigo",
  "sunset",
  "charcoal",
];

export const FOLDER_COLOR_OPTIONS: Array<{
  value: CmsFolderColor;
  labelEn: string;
  labelAr: string;
}> = [
  { value: "orange", labelEn: "Studio Orange (#F77635)", labelAr: "برتقالي الاستوديو" },
  { value: "sky", labelEn: "Sky Blue (#79ADFB)", labelAr: "أزرق سماوي فاتح" },
  { value: "electric", labelEn: "Electric Blue (#1E8BFC)", labelAr: "أزرق كهربائي" },
  { value: "indigo", labelEn: "Royal Indigo (#18276B)", labelAr: "كحلي إنديجو" },
  { value: "sunset", labelEn: "Brand Fusion (Blue → Orange)", labelAr: "تدرج الهوية (أزرق ← برتقالي)" },
  { value: "charcoal", labelEn: "Dark Charcoal (#181A21)", labelAr: "فحمي داكن" },
];

export interface FolderSlotPlacement {
  offset: number;
  isFront: boolean;
  visualCol: number;
  numCols: number;
  yUpPx: number;
  scale: number;
  zIndex: number;
}

/**
 * Computes receding 3D filing-cabinet stack geometry.
 * Guarantees tabs in the same column never obscure each other while keeping
 * cross-column rows tightly cascaded like a real physical file drawer.
 */
export function computeCabinetStackLayout({
  total,
  activeIndex,
  isRtl,
  isCabinetHovered,
  isAdminPreview,
  tabHeight,
}: {
  total: number;
  activeIndex: number;
  isRtl: boolean;
  isCabinetHovered: boolean;
  isAdminPreview: boolean;
  tabHeight: number;
}): FolderSlotPlacement[] {
  if (total <= 0) return [];
  const safeActive = ((activeIndex % total) + total) % total;
  const numCols = Math.min(4, Math.max(1, total));
  const baseStep = isAdminPreview
    ? isCabinetHovered
      ? 20
      : 16
    : isCabinetHovered
      ? 27
      : 21;
  const sameColClearance = tabHeight + (isAdminPreview ? 4 : 6);

  // Compute by stack depth (offset = 0 is front, total-1 is back)
  const byOffset: Array<{ idx: number; visualCol: number; yUpPx: number }> = [];

  for (let offset = 0; offset < total; offset++) {
    const idx = (safeActive + offset) % total;
    const rawCol = idx % numCols;
    const visualCol = isRtl ? numCols - 1 - rawCol : rawCol;

    let yUpPx = 0;
    if (offset > 0) {
      yUpPx = byOffset[offset - 1].yUpPx + baseStep;
      for (let j = 0; j < offset; j++) {
        if (byOffset[j].visualCol === visualCol) {
          yUpPx = Math.max(yUpPx, byOffset[j].yUpPx + sameColClearance);
        }
      }
    }
    byOffset.push({ idx, visualCol, yUpPx });
  }

  const placements: FolderSlotPlacement[] = new Array(total);
  for (let offset = 0; offset < total; offset++) {
    const { idx, visualCol, yUpPx } = byOffset[offset];
    const scale = Math.max(0.78, 1 - offset * 0.024);
    const zIndex = total - offset + 10;
    placements[idx] = {
      offset,
      isFront: offset === 0,
      visualCol,
      numCols,
      yUpPx,
      scale,
      zIndex,
    };
  }

  return placements;
}

/**
 * Builds a single continuous SVG path for a die-cut manila/acrylic file folder
 * with smooth cubic-bezier sloped tab shoulders and rounded body corners.
 */
function buildDieCutFolderPath({
  w,
  h,
  tabH,
  visualCol,
  numCols,
}: {
  w: number;
  h: number;
  tabH: number;
  visualCol: number;
  numCols: number;
}): {
  d: string;
  tabLeftPx: number;
  tabWidthPx: number;
} {
  const R = Math.min(26, Math.max(14, Math.floor(Math.min(w, h - tabH) * 0.045)));
  const TR = Math.min(12, Math.floor(tabH * 0.32));
  const slotW = w / numCols;
  const shoulder = numCols === 1 ? 0 : Math.min(18, Math.max(10, Math.floor(slotW * 0.11)));

  // Slight overlap of 1/4-cut tab bases for authentic filing-cabinet proportions
  const rawLeft = visualCol * slotW;
  const rawRight = (visualCol + 1) * slotW;
  const isFlushLeft = visualCol === 0;
  const isFlushRight = visualCol === numCols - 1;

  const tabLeftPx = isFlushLeft ? 0 : Math.max(R + 4, rawLeft - shoulder * 0.25);
  const tabRightPx = isFlushRight
    ? w
    : Math.min(w - R - 4, rawRight + shoulder * 0.25);
  const tabWidthPx = Math.max(48, tabRightPx - tabLeftPx);

  if (numCols === 1) {
    const d = [
      `M 0 ${TR}`,
      `Q 0 0 ${TR} 0`,
      `L ${w - TR} 0`,
      `Q ${w} 0 ${w} ${TR}`,
      `L ${w} ${h - R}`,
      `Q ${w} ${h} ${w - R} ${h}`,
      `L ${R} ${h}`,
      `Q 0 ${h} 0 ${h - R}`,
      "Z",
    ].join(" ");
    return { d, tabLeftPx: 0, tabWidthPx: w };
  }

  const segs: string[] = [];

  if (isFlushLeft) {
    // Left vertical edge rises straight into the left tab corner (like SECTION 01)
    segs.push(`M 0 ${h - R}`);
    segs.push(`L 0 ${TR}`);
    segs.push(`Q 0 0 ${TR} 0`);
  } else {
    // Rounded top-left body corner -> flat top edge -> smooth S-curve left tab shoulder
    const sStart = Math.max(R + 2, tabLeftPx - shoulder * 0.45);
    const sTop = tabLeftPx + shoulder * 0.85;
    segs.push(`M 0 ${h - R}`);
    segs.push(`L 0 ${tabH + R}`);
    segs.push(`Q 0 ${tabH} ${R} ${tabH}`);
    segs.push(`L ${sStart.toFixed(1)} ${tabH}`);
    segs.push(
      `C ${(tabLeftPx + shoulder * 0.15).toFixed(1)} ${tabH}, ${(
        tabLeftPx +
        shoulder * 0.25
      ).toFixed(1)} 0, ${sTop.toFixed(1)} 0`
    );
  }

  if (isFlushRight) {
    // Tab top runs flush to right vertical edge (like FILE 03)
    segs.push(`L ${(w - TR).toFixed(1)} 0`);
    segs.push(`Q ${w} 0 ${w} ${TR}`);
    segs.push(`L ${w} ${h - R}`);
  } else {
    // Tab top -> smooth S-curve right tab shoulder -> flat top edge -> rounded top-right body corner
    const sTopRight = tabRightPx - shoulder * 0.85;
    const sEnd = Math.min(w - R - 2, tabRightPx + shoulder * 0.45);
    segs.push(`L ${sTopRight.toFixed(1)} 0`);
    segs.push(
      `C ${(tabRightPx - shoulder * 0.25).toFixed(1)} 0, ${(
        tabRightPx -
        shoulder * 0.15
      ).toFixed(1)} ${tabH}, ${sEnd.toFixed(1)} ${tabH}`
    );
    segs.push(`L ${(w - R).toFixed(1)} ${tabH}`);
    segs.push(`Q ${w} ${tabH} ${w} ${tabH + R}`);
    segs.push(`L ${w} ${h - R}`);
  }

  // Bottom corners
  segs.push(`Q ${w} ${h} ${w - R} ${h}`);
  segs.push(`L ${R} ${h}`);
  segs.push(`Q 0 ${h} 0 ${h - R}`);
  segs.push("Z");

  return { d: segs.join(" "), tabLeftPx, tabWidthPx };
}

export function FileCabinetFolderSheet({
  colorKey,
  tabNumber,
  tabTitle,
  tabHeight,
  visualCol,
  numCols,
  isFront,
  isPulling,
  isHoveredBack,
  yUpPx,
  scale,
  zIndex,
  reducedMotion,
  className,
  onHoverStart,
  onHoverEnd,
  onTabClick,
  children,
}: {
  colorKey: CmsFolderColor;
  tabNumber: string;
  tabTitle: string;
  tabHeight: number;
  visualCol: number;
  numCols: number;
  isFront: boolean;
  isPulling: boolean;
  isHoveredBack: boolean;
  yUpPx: number;
  scale: number;
  zIndex: number;
  reducedMotion: boolean;
  className?: string;
  onHoverStart: () => void;
  onHoverEnd: () => void;
  onTabClick: () => void;
  children: ReactNode;
}) {
  const rawUid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const gradId = `folder-grad-${rawUid}`;
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      // Divide by current scale so internal SVG uses true unscaled layout pixels
      const unscaledW = Math.round(el.offsetWidth || rect.width);
      const unscaledH = Math.round(el.offsetHeight || rect.height);
      if (unscaledW > 0 && unscaledH > 0) {
        setSize((prev) =>
          prev.w === unscaledW && prev.h === unscaledH
            ? prev
            : { w: unscaledW, h: unscaledH }
        );
      }
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const theme = FOLDER_BRAND_THEMES[colorKey] || FOLDER_BRAND_THEMES.orange;

  const hoverLift = isPulling ? 112 : isHoveredBack ? 64 : 0;
  const translateY = -(yUpPx + hoverLift);
  const effectiveZ = isPulling ? zIndex + 60 : zIndex;
  const effectiveScale = isPulling ? Math.min(1, scale + 0.025) : scale;

  const geometry =
    size.w > 0 && size.h > tabHeight + 40
      ? buildDieCutFolderPath({
          w: size.w,
          h: size.h,
          tabH: tabHeight,
          visualCol,
          numCols,
        })
      : null;

  const fallbackLeftPct = (visualCol / numCols) * 100;
  const fallbackWidthPct = 100 / numCols;

  const wrapperStyle: CSSProperties = {
    zIndex: effectiveZ,
    transform: `translate3d(0, ${translateY}px, 0) scale(${effectiveScale})`,
    transformOrigin: "center bottom",
    transition: reducedMotion
      ? "opacity 150ms ease"
      : isPulling
        ? "transform 190ms cubic-bezier(0.2, 0.9, 0.3, 1)"
        : "transform 540ms cubic-bezier(0.22, 1, 0.36, 1), filter 360ms ease",
    filter: isFront
      ? "drop-shadow(0 -10px 24px rgba(7, 9, 16, 0.55)) drop-shadow(0 24px 54px rgba(5, 7, 14, 0.6))"
      : "drop-shadow(0 -8px 18px rgba(7, 9, 16, 0.52))",
  };

  return (
    <div
      ref={containerRef}
      style={wrapperStyle}
      className={cn(
        // pointer-events-none on outer box prevents empty space next to the tab from blocking back tabs!
        "pointer-events-none absolute inset-x-0 bottom-0 select-none will-change-transform",
        className
      )}
    >
      {/* Vector Die-Cut Seamless Folder Silhouette */}
      {geometry ? (
        <svg
          width={size.w}
          height={size.h}
          viewBox={`0 0 ${size.w} ${size.h}`}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        >
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="85%">
              <stop offset="0%" stopColor={theme.stops[0]} />
              <stop offset="52%" stopColor={theme.stops[1]} />
              <stop offset="100%" stopColor={theme.stops[2]} />
            </linearGradient>
          </defs>
          <path
            d={geometry.d}
            fill={`url(#${gradId})`}
            stroke="rgba(255, 255, 255, 0.28)"
            strokeWidth="1.25"
          />
        </svg>
      ) : (
        /* Instant SSR Fallback before first ResizeObserver tick */
        <div className="pointer-events-none absolute inset-0">
          <div
            style={{
              left: `${fallbackLeftPct}%`,
              width: `${fallbackWidthPct}%`,
              height: `${tabHeight + 4}px`,
              background: theme.fallbackGradient,
            }}
            className="absolute top-0 rounded-t-2xl"
          />
          <div
            style={{
              top: `${tabHeight}px`,
              background: theme.fallbackGradient,
            }}
            className="absolute inset-x-0 bottom-0 rounded-3xl"
          />
        </div>
      )}

      {/* Interactive Die-Cut Tab Hitbox (ONLY occupies actual tab width, leaving neighbors unobstructed!) */}
      <button
        type="button"
        onMouseEnter={onHoverStart}
        onMouseLeave={onHoverEnd}
        onClick={(e) => {
          e.stopPropagation();
          onTabClick();
        }}
        style={
          geometry
            ? {
                left: `${geometry.tabLeftPx}px`,
                width: `${geometry.tabWidthPx}px`,
                height: `${tabHeight}px`,
              }
            : {
                left: `${fallbackLeftPct}%`,
                width: `${fallbackWidthPct}%`,
                height: `${tabHeight}px`,
              }
        }
        className={cn(
          "pointer-events-auto absolute top-0 z-20 flex items-center justify-center gap-1.5 px-3 text-[11px] font-bold tracking-wide transition-opacity focus:outline-none sm:gap-2 sm:px-5 sm:text-xs",
          theme.tabTextClass,
          !isFront && "cursor-pointer"
        )}
      >
        <span className="shrink-0 font-mono text-[10px] opacity-85 sm:text-[11px]">
          {tabNumber}
        </span>
        <span className="truncate">{tabTitle}</span>
        {isFront && (
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-85"
          />
        )}
      </button>

      {/* Folder Sheet Body Content Area */}
      <div
        onMouseEnter={() => {
          if (!isFront) onHoverStart();
        }}
        onMouseLeave={() => {
          if (!isFront) onHoverEnd();
        }}
        onClick={() => {
          if (!isFront) onTabClick();
        }}
        style={{ top: `${tabHeight}px` }}
        className={cn(
          "pointer-events-auto absolute inset-x-0 bottom-0 z-10 overflow-hidden rounded-b-[24px]",
          !isFront && "cursor-pointer"
        )}
      >
        {/* Subtle dim veil on back folders so the front folder stays visually dominant */}
        {!isFront && (
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-0 z-20 transition-opacity duration-300",
              isHoveredBack ? "bg-black/5" : "bg-black/18"
            )}
          />
        )}
        {children}
      </div>
    </div>
  );
}
