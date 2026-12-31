"use client";

import { useEffect, useRef, useState } from "react";
import { Eye, Heart } from "lucide-react";
import {
  fetchSharedStatsBatch,
  recordSharedInteraction,
} from "@/lib/interactions/shared-interactions";
import type { CmsInteractionConfig } from "@/types/cms";

const LIKED_STORAGE_KEY = "mk_liked_items_v1";

function readLikedMap(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(LIKED_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function InteractionCounterBar({
  itemId,
  interactionConfig,
  autoTrackView = false,
  compact = false,
}: {
  itemId: string;
  interactionConfig?: CmsInteractionConfig;
  autoTrackView?: boolean;
  compact?: boolean;
}) {
  const [views, setViews] = useState(0);
  const [likes, setLikes] = useState(0);
  const [liked, setLiked] = useState(false);
  const lastLikeAtRef = useRef(0);
  const trackedRef = useRef(false);

  const botProtection = interactionConfig?.botProtectionEnabled !== false;
  const cooldownMs =
    Math.max(2, interactionConfig?.cooldownSeconds || 10) * 1000;

  useEffect(() => {
    const likedMap = readLikedMap();
    setLiked(Boolean(likedMap[itemId]));

    let cancelled = false;

    const load = async () => {
      if (autoTrackView && !trackedRef.current) {
        trackedRef.current = true;
        const updated = await recordSharedInteraction(
          itemId,
          "view",
          interactionConfig
        );
        if (!cancelled && updated) {
          setViews(updated.views);
          setLikes(updated.likes);
          return;
        }
      }

      const batch = await fetchSharedStatsBatch([itemId], interactionConfig);
      if (!cancelled && batch[itemId]) {
        setViews(batch[itemId].views);
        setLikes(batch[itemId].likes);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [itemId, autoTrackView, interactionConfig]);

  const handleToggleLike = async () => {
    const now = Date.now();
    if (botProtection && now - lastLikeAtRef.current < cooldownMs) return;
    lastLikeAtRef.current = now;

    const nextLiked = !liked;
    setLiked(nextLiked);
    setLikes((prev) => Math.max(0, prev + (nextLiked ? 1 : -1)));

    try {
      const map = readLikedMap();
      map[itemId] = nextLiked;
      window.localStorage.setItem(LIKED_STORAGE_KEY, JSON.stringify(map));
    } catch {
      // Ignore storage errors
    }

    const updated = await recordSharedInteraction(
      itemId,
      nextLiked ? "like" : "unlike",
      interactionConfig
    );
    if (updated) {
      setViews(updated.views);
      setLikes(updated.likes);
    }
  };

  return (
    <div
      className={
        compact
          ? "inline-flex items-center gap-3 text-[11px] text-brand-white/70"
          : "inline-flex items-center gap-4 rounded-full border border-brand-white/15 bg-brand-charcoal/70 px-4 py-2 text-xs text-brand-white/80"
      }
    >
      <span className="inline-flex items-center gap-1.5">
        <Eye className="h-3.5 w-3.5 text-brand-sky" />
        <span className="font-mono font-semibold">{views}</span>
      </span>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          handleToggleLike();
        }}
        className="inline-flex items-center gap-1.5 transition-colors hover:text-brand-orange"
      >
        <Heart
          className={`h-3.5 w-3.5 ${
            liked ? "fill-brand-orange text-brand-orange" : ""
          }`}
        />
        <span className="font-mono font-semibold">{likes}</span>
      </button>
    </div>
  );
}
