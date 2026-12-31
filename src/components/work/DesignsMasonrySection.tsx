"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Heart,
  Share2,
  X,
  Check,
} from "lucide-react";
import { EditorialReveal } from "@/components/motion/EditorialReveal";
import {
  fetchSharedStatsBatch,
  recordSharedInteraction,
} from "@/lib/interactions/shared-interactions";
import type { CmsDesignItem, CmsInteractionConfig } from "@/types/cms";

const LIKED_STORAGE_KEY = "mk_design_liked_v2";

interface DesignInteractionStats {
  views: number;
  likes: number;
}

function readLikedMap(): Record<string, boolean> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(LIKED_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
    // Migrate from v1 storage if present
    const legacy = window.localStorage.getItem("mk_design_interactions_v1");
    if (legacy) {
      const parsed = JSON.parse(legacy) as Record<string, { liked?: boolean }>;
      const migrated: Record<string, boolean> = {};
      for (const [k, v] of Object.entries(parsed)) {
        if (v?.liked) migrated[k] = true;
      }
      return migrated;
    }
  } catch {
    // Ignore storage errors
  }
  return {};
}

export function DesignsMasonrySection({
  designs,
  locale,
  interactionConfig,
}: {
  designs: CmsDesignItem[];
  locale: string;
  interactionConfig?: CmsInteractionConfig;
}) {
  const isRtl = locale === "ar";
  const visibleDesigns = useMemo(
    () =>
      (designs || [])
        .filter((d) => d.visible && d.imageUrl)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [designs]
  );

  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sharingId, setSharingId] = useState<string | null>(null);
  const [statsMap, setStatsMap] = useState<
    Record<string, DesignInteractionStats>
  >({});
  const [likedMap, setLikedMap] = useState<Record<string, boolean>>({});

  const viewedThisVisitRef = useRef<Set<string>>(new Set());
  const lastLikeAtRef = useRef<Record<string, number>>({});
  const lastLightboxViewAtRef = useRef<Record<string, number>>({});
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const botProtection = interactionConfig?.botProtectionEnabled !== false;
  const viewCooldownMs =
    Math.max(2, interactionConfig?.cooldownSeconds || 10) * 1000;
  const likeDebounceMs = botProtection ? 1200 : 300;

  // 1. Load liked flags from localStorage & fetch authoritative shared counts from Firestore
  useEffect(() => {
    setLikedMap(readLikedMap());

    if (!interactionConfig?.enabled || visibleDesigns.length === 0) return;

    let cancelled = false;
    fetchSharedStatsBatch(
      visibleDesigns.map((d) => d.id),
      interactionConfig
    ).then((remoteMap) => {
      if (cancelled || Object.keys(remoteMap).length === 0) return;
      setStatsMap((prev) => {
        const merged: Record<string, DesignInteractionStats> = { ...prev };
        for (const [id, remote] of Object.entries(remoteMap)) {
          const existing = prev[id];
          merged[id] = {
            views: Math.max(remote.views, existing?.views ?? 0),
            likes: remote.likes,
          };
        }
        return merged;
      });
    });

    return () => {
      cancelled = true;
    };
  }, [interactionConfig, visibleDesigns]);

  // 2. Support shared deep-link (?design=<id>) opening that exact design automatically
  useEffect(() => {
    if (typeof window === "undefined" || visibleDesigns.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    const targetId = params.get("design");
    if (!targetId) return;
    const idx = visibleDesigns.findIndex((d) => d.id === targetId);
    if (idx !== -1) {
      setActiveIndex(idx);
    }
  }, [visibleDesigns]);

  const syncRemote = useCallback(
    (id: string, action: "view" | "like" | "unlike") => {
      if (!interactionConfig?.enabled) return;
      recordSharedInteraction(id, action, interactionConfig).then((updated) => {
        if (!updated) return;
        setStatsMap((prev) => ({
          ...prev,
          [id]: {
            views: updated.views,
            likes: updated.likes,
          },
        }));
      });
    },
    [interactionConfig]
  );

  // 3. Automatically record 1 real shared view per design when it enters the visitor's viewport
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !interactionConfig?.enabled ||
      visibleDesigns.length === 0
    ) {
      return;
    }

    const triggerView = (id: string) => {
      if (viewedThisVisitRef.current.has(id)) return;
      viewedThisVisitRef.current.add(id);
      setStatsMap((prev) => {
        const cur = prev[id] || { views: 0, likes: 0 };
        return { ...prev, [id]: { ...cur, views: cur.views + 1 } };
      });
      syncRemote(id, "view");
    };

    if (typeof IntersectionObserver === "undefined") {
      visibleDesigns.forEach((d) => triggerView(d.id));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const id = (entry.target as HTMLElement).dataset.designId;
          if (id) {
            triggerView(id);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.25 }
    );

    for (const item of visibleDesigns) {
      const el = cardRefs.current[item.id];
      if (el && !viewedThisVisitRef.current.has(item.id)) {
        observer.observe(el);
      }
    }

    return () => observer.disconnect();
  }, [interactionConfig, visibleDesigns, syncRemote]);

  const recordLightboxView = (id: string) => {
    // If already auto-counted on this page load, respect cooldown before adding another view
    const now = Date.now();
    const last = lastLightboxViewAtRef.current[id] || 0;
    if (viewedThisVisitRef.current.has(id) && now - last < viewCooldownMs) {
      return;
    }
    viewedThisVisitRef.current.add(id);
    lastLightboxViewAtRef.current[id] = now;

    setStatsMap((prev) => {
      const cur = prev[id] || { views: 0, likes: 0 };
      return { ...prev, [id]: { ...cur, views: cur.views + 1 } };
    });
    syncRemote(id, "view");
  };

  const toggleLike = (id: string) => {
    const now = Date.now();
    const last = lastLikeAtRef.current[id] || 0;
    if (now - last < likeDebounceMs) return;
    lastLikeAtRef.current[id] = now;

    const nextLiked = !likedMap[id];
    const nextLikedMap = { ...likedMap, [id]: nextLiked };
    setLikedMap(nextLikedMap);
    try {
      window.localStorage.setItem(
        LIKED_STORAGE_KEY,
        JSON.stringify(nextLikedMap)
      );
    } catch {
      // Ignore storage errors
    }

    setStatsMap((prev) => {
      const cur = prev[id] || { views: 0, likes: 0 };
      return {
        ...prev,
        [id]: {
          ...cur,
          likes: Math.max(0, cur.likes + (nextLiked ? 1 : -1)),
        },
      };
    });
    syncRemote(id, nextLiked ? "like" : "unlike");
  };

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveIndex(null);
      if (e.key === "ArrowRight") {
        setActiveIndex((prev) =>
          prev === null ? null : (prev + 1) % visibleDesigns.length
        );
      }
      if (e.key === "ArrowLeft") {
        setActiveIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + visibleDesigns.length) % visibleDesigns.length
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, visibleDesigns.length]);

  if (visibleDesigns.length === 0) return null;

  const activeItem =
    activeIndex !== null ? visibleDesigns[activeIndex] || null : null;

  const handleShare = async (item: CmsDesignItem) => {
    if (typeof window === "undefined") return;
    const title =
      (isRtl ? item.titleAr : item.titleEn) ||
      (isRtl ? "خاطرة بصرية — مصطفى كمشكاة" : "Visual Reflection — Mustafa Kamshka");
    const deepLink = `${window.location.origin}${window.location.pathname}?design=${encodeURIComponent(
      item.id
    )}`;
    const shareText = isRtl
      ? `${title} — من خواطر بصرية لمصطفى كمشكاة`
      : `${title} — Visual Reflection by Mustafa Kamshka`;

    setSharingId(item.id);
    try {
      // 1. Prefer sharing the actual image file via Web Share API when supported
      if (
        typeof navigator !== "undefined" &&
        typeof navigator.share === "function" &&
        typeof navigator.canShare === "function" &&
        item.imageUrl
      ) {
        try {
          const res = await fetch(item.imageUrl);
          if (res.ok) {
            const blob = await res.blob();
            const ext = blob.type.includes("png")
              ? "png"
              : blob.type.includes("jpeg") || blob.type.includes("jpg")
                ? "jpg"
                : "webp";
            const file = new File([blob], `${item.id}.${ext}`, {
              type: blob.type || "image/webp",
            });
            if (navigator.canShare({ files: [file] })) {
              await navigator.share({
                files: [file],
                title,
                text: shareText,
                url: deepLink,
              });
              return;
            }
          }
        } catch {
          // Fall through to URL share
        }
      }

      // 2. Fallback: native Web Share with direct design link
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        await navigator.share({ title, text: shareText, url: deepLink });
        return;
      }

      // 3. Desktop fallback: copy direct link to this specific design image
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(deepLink);
        setCopiedId(item.id);
        setTimeout(() => setCopiedId(null), 2200);
      }
    } catch {
      // User cancelled share or clipboard blocked
    } finally {
      setSharingId(null);
    }
  };

  return (
    <section className="border-t border-brand-white/10 py-20 lg:py-28">
      <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="h-2 w-2 rounded-full bg-brand-orange" />
              <span className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
                {isRtl ? "معرض التصاميم المختارة" : "Handmade Visuals"}
              </span>
            </div>
            <h2 className="font-display-active mt-3 text-3xl font-bold text-brand-white sm:text-5xl">
              {isRtl ? "تصاميم وبوسترات" : "Selected Designs"}
            </h2>
          </div>
          <p className="text-xs text-brand-white/60">
            {isRtl
              ? "اضغط على أي تصميم للتكبير أو استخدم زر الإعجاب والمشاركة"
              : "Click any artwork to inspect in full size, like, or share"}
          </p>
        </div>

        {/* Pinterest Masonry: 2 columns on mobile, 4 columns on desktop */}
        <div className="columns-2 gap-4 space-y-4 lg:columns-4">
          {visibleDesigns.map((item, idx) => {
            const title = isRtl ? item.titleAr : item.titleEn;
            const category = isRtl ? item.categoryAr : item.categoryEn;
            const stats = statsMap[item.id] || { views: 0, likes: 0 };
            const isLiked = Boolean(likedMap[item.id]);
            const isCopied = copiedId === item.id;
            return (
              <EditorialReveal
                key={item.id}
                delay={(idx % 8) * 0.04}
                className="break-inside-avoid"
              >
                <div
                  ref={(el) => {
                    cardRefs.current[item.id] = el;
                  }}
                  data-design-id={item.id}
                  className="group relative overflow-hidden rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] transition-all duration-300 hover:border-brand-electric"
                >
                  <button
                    type="button"
                    data-cursor="view"
                    onClick={() => {
                      recordLightboxView(item.id);
                      setActiveIndex(idx);
                    }}
                    className="block w-full text-start"
                  >
                    <div className="overflow-hidden">
                      <img
                        src={item.imageUrl}
                        alt={title || "Studio design"}
                        loading="lazy"
                        className="h-auto w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                      />
                    </div>
                    {(title || category) && (
                      <div className="p-3.5 pb-2">
                        {category && (
                          <p className="text-[10px] font-semibold tracking-wider text-brand-sky uppercase">
                            {category}
                          </p>
                        )}
                        {title && (
                          <p className="mt-1 text-xs font-bold text-brand-white sm:text-sm">
                            {title}
                          </p>
                        )}
                      </div>
                    )}
                  </button>

                  {/* Action bar: Views + Bigger Clearer Like Heart + Per-Design Share */}
                  <div className="flex items-center justify-between gap-2 border-t border-brand-white/10 px-3 py-2.5">
                    <span
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-white/75"
                      title={isRtl ? "المشاهدات" : "Views"}
                    >
                      <Eye className="h-4 w-4 text-brand-sky" />
                      <span className="font-mono tabular-nums" data-views-count={item.id}>
                        {stats.views}
                      </span>
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleLike(item.id);
                        }}
                        aria-label={isRtl ? "إعجاب بالتصميم" : "Like design"}
                        aria-pressed={isLiked}
                        data-like-btn={item.id}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-all duration-200 active:scale-95 ${
                          isLiked
                            ? "border-brand-orange bg-brand-orange/20 text-brand-orange shadow-[0_0_14px_rgba(247,118,53,0.28)]"
                            : "border-brand-white/20 bg-brand-white/[0.06] text-brand-white hover:border-brand-orange hover:bg-brand-orange/15 hover:text-brand-orange"
                        }`}
                      >
                        <Heart
                          className={`h-5 w-5 transition-transform duration-200 ${
                            isLiked
                              ? "scale-110 fill-brand-orange text-brand-orange"
                              : "stroke-[2.2]"
                          }`}
                        />
                        <span className="font-mono text-xs tabular-nums" data-likes-count={item.id}>
                          {stats.likes}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleShare(item);
                        }}
                        disabled={sharingId === item.id}
                        aria-label={isRtl ? "مشاركة التصميم" : "Share design"}
                        title={isRtl ? "مشاركة التصميم" : "Share design"}
                        data-share-btn={item.id}
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
                          isCopied
                            ? "border-brand-orange bg-brand-orange/15 text-brand-orange"
                            : "border-brand-white/20 bg-brand-white/[0.06] text-brand-white/85 hover:border-brand-sky hover:bg-brand-sky/15 hover:text-brand-sky"
                        }`}
                      >
                        {isCopied ? (
                          <>
                            <Check className="h-4 w-4 text-brand-orange" />
                            <span className="hidden sm:inline">
                              {isRtl ? "تم النسخ" : "Copied"}
                            </span>
                          </>
                        ) : (
                          <Share2 className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </EditorialReveal>
            );
          })}
        </div>
      </div>

      {/* Lightbox Modal */}
      {activeItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-brand-charcoal/95 p-4 backdrop-blur-md sm:p-8"
          onClick={() => setActiveIndex(null)}
        >
          <div
            className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-brand-white/15 bg-brand-charcoal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-white/10 px-5 py-3.5">
              <div>
                <p className="text-[11px] font-semibold text-brand-sky uppercase">
                  {isRtl ? activeItem.categoryAr : activeItem.categoryEn}
                </p>
                <h3 className="text-sm font-bold text-brand-white sm:text-base">
                  {isRtl ? activeItem.titleAr : activeItem.titleEn}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-white/15 bg-brand-white/[0.04] px-3 py-1.5 text-xs font-semibold text-brand-white/80">
                  <Eye className="h-4 w-4 text-brand-sky" />
                  <span className="font-mono tabular-nums">
                    {(statsMap[activeItem.id] || { views: 0 }).views}
                  </span>
                </span>

                <button
                  type="button"
                  onClick={() => toggleLike(activeItem.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${
                    likedMap[activeItem.id]
                      ? "border-brand-orange bg-brand-orange/20 text-brand-orange"
                      : "border-brand-white/20 bg-brand-white/[0.06] text-brand-white hover:border-brand-orange hover:text-brand-orange"
                  }`}
                >
                  <Heart
                    className={`h-5 w-5 ${
                      likedMap[activeItem.id]
                        ? "fill-brand-orange text-brand-orange"
                        : "stroke-[2.2]"
                    }`}
                  />
                  <span className="font-mono tabular-nums">
                    {(statsMap[activeItem.id] || { likes: 0 }).likes}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleShare(activeItem)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-brand-white/20 px-3.5 py-1.5 text-xs font-semibold text-brand-white hover:border-brand-sky hover:text-brand-sky"
                >
                  {copiedId === activeItem.id ? (
                    <>
                      <Check className="h-4 w-4 text-brand-orange" />
                      <span>{isRtl ? "تم النسخ" : "Copied"}</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="h-4 w-4" />
                      <span>{isRtl ? "مشاركة" : "Share"}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveIndex(null)}
                  aria-label="Close lightbox"
                  className="rounded-full border border-brand-white/20 p-2 text-brand-white hover:border-brand-orange hover:text-brand-orange"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="relative flex flex-1 items-center justify-center overflow-auto bg-black/40 p-4">
              <img
                src={activeItem.imageUrl}
                alt={isRtl ? activeItem.titleAr : activeItem.titleEn}
                className="max-h-[75vh] w-auto max-w-full rounded-xl object-contain"
              />

              {visibleDesigns.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex((prev) =>
                        prev === null
                          ? 0
                          : (prev - 1 + visibleDesigns.length) %
                            visibleDesigns.length
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full border border-brand-white/20 bg-brand-charcoal/80 p-2.5 text-brand-white hover:border-brand-orange"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex((prev) =>
                        prev === null ? 0 : (prev + 1) % visibleDesigns.length
                      )
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full border border-brand-white/20 bg-brand-charcoal/80 p-2.5 text-brand-white hover:border-brand-orange"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
