"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Eye, Heart, Share2, X, Check } from "lucide-react";
import { EditorialReveal } from "@/components/motion/EditorialReveal";
import type { CmsDesignItem, CmsInteractionConfig } from "@/types/cms";

const INTERACTIONS_STORAGE_KEY = "mk_design_interactions_v1";
const VISITOR_FP_KEY = "mk_visitor_fp_v1";

interface DesignInteractionStats {
  views: number;
  likes: number;
  liked?: boolean;
}

function getOrCreateVisitorFp(): string {
  try {
    const existing = window.localStorage.getItem(VISITOR_FP_KEY);
    if (existing) return existing;
    const fp = `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(VISITOR_FP_KEY, fp);
    return fp;
  } catch {
    return "anon";
  }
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
  const [statsMap, setStatsMap] = useState<Record<string, DesignInteractionStats>>({});
  const [lastActionAt, setLastActionAt] = useState<Record<string, number>>({});

  const remoteEndpoint =
    interactionConfig?.enabled && interactionConfig.endpointUrl?.trim()
      ? interactionConfig.endpointUrl.trim()
      : "";
  const botProtection = interactionConfig?.botProtectionEnabled !== false;
  const cooldownMs = Math.max(2, interactionConfig?.cooldownSeconds || 10) * 1000;

  useEffect(() => {
    let localParsed: Record<string, DesignInteractionStats> = {};
    try {
      const raw = window.localStorage.getItem(INTERACTIONS_STORAGE_KEY);
      if (raw) {
        localParsed = JSON.parse(raw);
        setStatsMap(localParsed);
      }
    } catch {
      // Ignore storage errors
    }

    if (!remoteEndpoint || visibleDesigns.length === 0) return;

    const idsQuery = visibleDesigns.map((d) => d.id).join(",");
    fetch(`${remoteEndpoint}?ids=${encodeURIComponent(idsQuery)}`)
      .then((r) => r.json())
      .then((data: { ok?: boolean; stats?: Record<string, { views: number; likes: number }> }) => {
        if (!data?.ok || !data.stats) return;
        setStatsMap((prev) => {
          const merged: Record<string, DesignInteractionStats> = { ...prev };
          for (const [id, remote] of Object.entries(data.stats!)) {
            merged[id] = {
              views: Math.max(0, Number(remote.views) || 0),
              likes: Math.max(0, Number(remote.likes) || 0),
              liked: Boolean(localParsed[id]?.liked || prev[id]?.liked),
            };
          }
          return merged;
        });
      })
      .catch(() => {
        // Keep local fallback quietly
      });
  }, [remoteEndpoint, visibleDesigns]);

  const persistStats = (next: Record<string, DesignInteractionStats>) => {
    setStatsMap(next);
    try {
      window.localStorage.setItem(INTERACTIONS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const syncRemote = (id: string, action: "view" | "like" | "unlike") => {
    if (!remoteEndpoint) return;
    const isAppsScript = remoteEndpoint.includes("script.google.com");
    fetch(remoteEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": isAppsScript
          ? "text/plain;charset=utf-8"
          : "application/json",
      },
      body: JSON.stringify({
        id,
        action,
        fingerprint: getOrCreateVisitorFp(),
        botProtection,
        cooldownSeconds: Math.round(cooldownMs / 1000),
        hp: "",
      }),
    })
      .then((r) => r.json())
      .then((data: { ok?: boolean; stats?: { views: number; likes: number } }) => {
        if (data?.ok && data.stats) {
          setStatsMap((prev) => ({
            ...prev,
            [id]: {
              views: Math.max(0, Number(data.stats!.views) || 0),
              likes: Math.max(0, Number(data.stats!.likes) || 0),
              liked: prev[id]?.liked,
            },
          }));
        }
      })
      .catch(() => {
        // Non-blocking
      });
  };

  const recordView = (id: string) => {
    const key = `view:${id}`;
    const now = Date.now();
    if (botProtection && lastActionAt[key] && now - lastActionAt[key] < cooldownMs) {
      return;
    }
    setLastActionAt((p) => ({ ...p, [key]: now }));

    const current = statsMap[id] || { views: 0, likes: 0, liked: false };
    persistStats({
      ...statsMap,
      [id]: { ...current, views: current.views + 1 },
    });
    syncRemote(id, "view");
  };

  const toggleLike = (id: string) => {
    const key = `like:${id}`;
    const now = Date.now();
    if (botProtection && lastActionAt[key] && now - lastActionAt[key] < cooldownMs) {
      return;
    }
    setLastActionAt((p) => ({ ...p, [key]: now }));

    const current = statsMap[id] || { views: 0, likes: 0, liked: false };
    const nextLiked = !current.liked;
    persistStats({
      ...statsMap,
      [id]: {
        ...current,
        liked: nextLiked,
        likes: Math.max(0, current.likes + (nextLiked ? 1 : -1)),
      },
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
    const title = isRtl ? item.titleAr : item.titleEn;
    const shareUrl =
      typeof window !== "undefined" ? window.location.href : "";
    try {
      if (navigator.share) {
        await navigator.share({ title, url: shareUrl });
        return;
      }
      if (navigator.clipboard && shareUrl) {
        await navigator.clipboard.writeText(shareUrl);
        setCopiedId(item.id);
        setTimeout(() => setCopiedId(null), 2000);
      }
    } catch {
      // User cancelled share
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
              ? "اضغط على أي تصميم للتكبير والمشاركة"
              : "Click any artwork to inspect in full size"}
          </p>
        </div>

        {/* Pinterest Masonry: 2 columns on mobile, 4 columns on desktop */}
        <div className="columns-2 gap-4 space-y-4 lg:columns-4">
          {visibleDesigns.map((item, idx) => {
            const title = isRtl ? item.titleAr : item.titleEn;
            const category = isRtl ? item.categoryAr : item.categoryEn;
            const stats = statsMap[item.id] || { views: 0, likes: 0, liked: false };
            return (
              <EditorialReveal
                key={item.id}
                delay={(idx % 8) * 0.04}
                className="break-inside-avoid"
              >
                <div className="group relative overflow-hidden rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] transition-all duration-300 hover:border-brand-electric">
                  <button
                    type="button"
                    data-cursor="view"
                    onClick={() => {
                      recordView(item.id);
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
                  <div className="flex items-center justify-between border-t border-brand-white/10 px-3.5 py-2 text-[11px] text-brand-white/65">
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5 text-brand-sky" />
                      <span>{stats.views}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleLike(item.id)}
                      className="inline-flex items-center gap-1 transition-colors hover:text-brand-orange"
                    >
                      <Heart
                        className={`h-3.5 w-3.5 ${
                          stats.liked ? "fill-brand-orange text-brand-orange" : ""
                        }`}
                      />
                      <span>{stats.likes}</span>
                    </button>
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
            <div className="flex items-center justify-between border-b border-brand-white/10 px-5 py-3.5">
              <div>
                <p className="text-[11px] font-semibold text-brand-sky uppercase">
                  {isRtl ? activeItem.categoryAr : activeItem.categoryEn}
                </p>
                <h3 className="text-sm font-bold text-brand-white sm:text-base">
                  {isRtl ? activeItem.titleAr : activeItem.titleEn}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleShare(activeItem)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-brand-white/20 px-3.5 py-1.5 text-xs font-semibold text-brand-white hover:border-brand-sky hover:text-brand-sky"
                >
                  {copiedId === activeItem.id ? (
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
