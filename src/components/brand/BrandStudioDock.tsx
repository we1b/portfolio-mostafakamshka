"use client";

import { useState, type ChangeEvent } from "react";
import {
  Sliders,
  Type,
  Layers,
  Plus,
  RotateCcw,
  ChevronUp,
  ChevronDown,
  Eye,
  EyeOff,
  X,
} from "lucide-react";
import {
  useStudioPreview,
  type EnglishDisplayCandidate,
} from "@/context/StudioPreviewContext";
import type { HeroPoseCategory, HeroTransitionMode } from "@/types/hero";
import { cn } from "@/lib/utils";

const FONT_CANDIDATES: {
  id: EnglishDisplayCandidate;
  name: string;
  character: string;
  spec: string;
}[] = [
  {
    id: "syne",
    name: "Syne (700–800)",
    character: "Art-Directed Contemporary Grotesque",
    spec: "Expressive studio proportions that command editorial scale alongside Archivo body text.",
  },
  {
    id: "clash",
    name: "Clash Display (600–700)",
    character: "Neo-Grotesque Display Precision",
    spec: "Sharp ink-traps and confident geometry tailored for contemporary branding studios.",
  },
  {
    id: "instrument",
    name: "Instrument Serif (400)",
    character: "High-Contrast Editorial Magazine",
    spec: "Refined serif contrast that mirrors Lyon Arabic Display's calligraphic authority.",
  },
  {
    id: "archivo",
    name: "Archivo Display (800 / -0.04em)",
    character: "Unified Swiss Modernist System",
    spec: "Single-family discipline using heavy weight and tight negative tracking.",
  },
];

export function BrandStudioDock() {
  const {
    englishDisplayFont,
    setEnglishDisplayFont,
    heroConfig,
    setHeroConfig,
    resetHeroConfig,
  } = useStudioPreview();

  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"typography" | "hero">(
    "typography"
  );

  const handleAddLocalTestPhoto = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const addedScenes = Array.from(files).map((file, index) => {
      const objectUrl = URL.createObjectURL(file);
      const nextOrder = heroConfig.scenes.length + index;
      return {
        id: `local-scene-${Date.now()}-${index}`,
        title: file.name,
        poseType: "MEDIUM_PORTRAIT" as HeroPoseCategory,
        imageUrl: objectUrl,
        altEn: `Uploaded hero preview photograph: ${file.name}`,
        altAr: `صورة معاينة مرفوعة للواجهة: ${file.name}`,
        enabled: true,
        isInitial: false,
        sortOrder: nextOrder,
        scrollStart: 0,
        scrollEnd: 1,
        zoomFrom: 1.04,
        zoomTo: 1.95,
        transitionDuration: 0.24,
        compositionEn: {
          focalX: 50,
          focalY: 22,
          panXPercent: 14,
          panYPercent: 2,
          mobileFocalY: 20,
          textSide: "start" as const,
        },
        compositionAr: {
          focalX: 50,
          focalY: 22,
          panXPercent: -14,
          panYPercent: 2,
          mobileFocalY: 20,
          textSide: "start" as const,
        },
      };
    });

    setHeroConfig((prev) => ({
      ...prev,
      scenes: [...prev.scenes, ...addedScenes],
    }));
    e.target.value = "";
  };

  const moveScene = (index: number, direction: -1 | 1) => {
    setHeroConfig((prev) => {
      const next = [...prev.scenes].sort((a, b) => a.sortOrder - b.sortOrder);
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= next.length) return prev;
      const temp = next[index];
      next[index] = next[targetIndex];
      next[targetIndex] = temp;
      return {
        ...prev,
        scenes: next.map((s, idx) => ({ ...s, sortOrder: idx })),
      };
    });
  };

  const toggleScene = (id: string) => {
    setHeroConfig((prev) => ({
      ...prev,
      scenes: prev.scenes.map((s) =>
        s.id === id ? { ...s, enabled: !s.enabled } : s
      ),
    }));
  };

  const updateSceneZoom = (id: string, zoomTo: number) => {
    setHeroConfig((prev) => ({
      ...prev,
      scenes: prev.scenes.map((s) => (s.id === id ? { ...s, zoomTo } : s)),
    }));
  };

  const updateSceneFocalY = (id: string, focalY: number) => {
    setHeroConfig((prev) => ({
      ...prev,
      scenes: prev.scenes.map((s) =>
        s.id === id
          ? {
              ...s,
              compositionEn: { ...s.compositionEn, focalY },
              compositionAr: { ...s.compositionAr, focalY },
            }
          : s
      ),
    }));
  };

  return (
    <div
      dir="ltr"
      className="fixed bottom-5 right-5 z-50 font-sans text-brand-white"
    >
      {!isOpen ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2.5 rounded-full border border-brand-electric/50 bg-brand-indigo/95 px-4 py-2.5 text-xs font-semibold text-brand-white shadow-2xl backdrop-blur-md transition-colors hover:border-brand-orange hover:bg-brand-charcoal"
        >
          <Sliders className="h-3.5 w-3.5 text-brand-orange" />
          <span>Phase 2 & 3 Studio Lab</span>
          <span className="rounded-full bg-brand-electric/25 px-2 py-0.5 text-[10px] text-brand-sky uppercase">
            {englishDisplayFont}
          </span>
        </button>
      ) : (
        <div className="w-[360px] max-w-[calc(100vw-2.5rem)] overflow-hidden rounded-2xl border border-brand-white/20 bg-brand-charcoal/95 shadow-2xl backdrop-blur-xl sm:w-[400px]">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-brand-white/15 bg-brand-indigo/60 px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-brand-orange" />
              <span className="text-xs font-bold tracking-wider uppercase">
                Studio Review & Hero Lab
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close Studio Lab"
              className="rounded-lg p-1 text-brand-white/70 hover:bg-brand-white/10 hover:text-brand-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Tabs */}
          <div className="grid grid-cols-2 border-b border-brand-white/15 bg-brand-charcoal">
            <button
              type="button"
              onClick={() => setActiveTab("typography")}
              className={cn(
                "flex items-center justify-center gap-2 py-2.5 text-xs font-semibold transition-colors",
                activeTab === "typography"
                  ? "border-b-2 border-brand-orange text-brand-white"
                  : "text-brand-white/60 hover:text-brand-white"
              )}
            >
              <Type className="h-3.5 w-3.5" />
              <span>EN Display Font</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("hero")}
              className={cn(
                "flex items-center justify-center gap-2 py-2.5 text-xs font-semibold transition-colors",
                activeTab === "hero"
                  ? "border-b-2 border-brand-orange text-brand-white"
                  : "text-brand-white/60 hover:text-brand-white"
              )}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Hero Prototype ({heroConfig.scenes.length})</span>
            </button>
          </div>

          {/* Body */}
          <div className="max-h-[65vh] overflow-y-auto p-4">
            {activeTab === "typography" ? (
              <div className="space-y-3">
                <p className="text-[11px] leading-relaxed text-brand-white/75">
                  English Display typography is intentionally unfinalized per
                  brand rules. Click each candidate below to preview live across
                  all English headlines:
                </p>
                <div className="space-y-2">
                  {FONT_CANDIDATES.map((item) => {
                    const active = englishDisplayFont === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setEnglishDisplayFont(item.id)}
                        className={cn(
                          "w-full rounded-xl border p-3 text-left transition-colors",
                          active
                            ? "border-brand-orange bg-brand-indigo/65"
                            : "border-brand-white/12 bg-brand-white/[0.03] hover:border-brand-electric/60"
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-brand-white">
                            {item.name}
                          </span>
                          {active && (
                            <span className="rounded-full bg-brand-orange px-2 py-0.5 text-[10px] font-bold text-brand-white">
                              Active
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] font-medium text-brand-sky">
                          {item.character}
                        </p>
                        <p className="mt-1 text-[11px] text-brand-white/65">
                          {item.spec}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-brand-electric px-3 py-1.5 text-xs font-semibold text-brand-white transition-colors hover:bg-brand-orange">
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Test Photo(s)</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleAddLocalTestPhoto}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={resetHeroConfig}
                    className="inline-flex items-center gap-1 rounded-lg border border-brand-white/20 px-2.5 py-1.5 text-[11px] text-brand-white/80 hover:border-brand-sky"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Reset</span>
                  </button>
                </div>

                {/* Global Hero Settings */}
                <div className="space-y-2.5 rounded-xl border border-brand-white/12 bg-brand-white/[0.03] p-3">
                  <div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-brand-white/75">
                        Multi-Scene Transition Mode
                      </span>
                    </div>
                    <select
                      value={heroConfig.transitionMode}
                      onChange={(e) =>
                        setHeroConfig((prev) => ({
                          ...prev,
                          transitionMode: e.target
                            .value as HeroTransitionMode,
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-brand-white/20 bg-brand-charcoal px-2.5 py-1.5 text-xs text-brand-white"
                    >
                      <option value="CROSSFADE_ZOOM">
                        Optical Crossfade + Camera Zoom
                      </option>
                      <option value="EDITORIAL_WIPE">
                        Directional Editorial Wipe
                      </option>
                      <option value="CAMERA_ZOOM">Depth Zoom Cut</option>
                    </select>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-brand-white/75">
                        Scroll Distance
                      </span>
                      <span className="font-semibold text-brand-sky">
                        {heroConfig.scrollDistanceVh}vh
                      </span>
                    </div>
                    <input
                      type="range"
                      min={200}
                      max={500}
                      step={20}
                      value={heroConfig.scrollDistanceVh}
                      onChange={(e) =>
                        setHeroConfig((prev) => ({
                          ...prev,
                          scrollDistanceVh: Number(e.target.value),
                        }))
                      }
                      className="mt-1 w-full accent-brand-orange"
                    />
                  </div>
                </div>

                {/* Ordered Photograph Scenes */}
                <div className="space-y-2.5">
                  <p className="text-[11px] font-semibold tracking-wider text-brand-sky uppercase">
                    Hero Scenes ({heroConfig.scenes.length})
                  </p>
                  {[...heroConfig.scenes]
                    .sort((a, b) => a.sortOrder - b.sortOrder)
                    .map((scene, idx, arr) => (
                      <div
                        key={scene.id}
                        className="space-y-2 rounded-xl border border-brand-white/15 bg-brand-white/[0.04] p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 truncate">
                            <img
                              src={scene.imageUrl}
                              alt=""
                              className="h-9 w-9 rounded-md object-cover object-top"
                            />
                            <div className="truncate">
                              <p className="truncate text-xs font-semibold">
                                {idx + 1}. {scene.title}
                              </p>
                              <p className="text-[10px] text-brand-sky">
                                {scene.poseType}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveScene(idx, -1)}
                              aria-label="Move scene up"
                              className="rounded p-1 text-brand-white/70 hover:bg-brand-white/10 disabled:opacity-30"
                            >
                              <ChevronUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === arr.length - 1}
                              onClick={() => moveScene(idx, 1)}
                              aria-label="Move scene down"
                              className="rounded p-1 text-brand-white/70 hover:bg-brand-white/10 disabled:opacity-30"
                            >
                              <ChevronDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleScene(scene.id)}
                              aria-label="Toggle scene active"
                              className="rounded p-1 text-brand-white/80 hover:bg-brand-white/10"
                            >
                              {scene.enabled ? (
                                <Eye className="h-3.5 w-3.5 text-brand-electric" />
                              ) : (
                                <EyeOff className="h-3.5 w-3.5 text-brand-orange" />
                              )}
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <div>
                            <div className="flex justify-between text-[10px] text-brand-white/70">
                              <span>Target Zoom</span>
                              <span className="text-brand-orange">
                                {scene.zoomTo.toFixed(2)}×
                              </span>
                            </div>
                            <input
                              type="range"
                              min={1.1}
                              max={3.5}
                              step={0.05}
                              value={scene.zoomTo}
                              onChange={(e) =>
                                updateSceneZoom(
                                  scene.id,
                                  Number(e.target.value)
                                )
                              }
                              className="w-full accent-brand-orange"
                            />
                          </div>

                          <div>
                            <div className="flex justify-between text-[10px] text-brand-white/70">
                              <span>Focal Y</span>
                              <span className="text-brand-sky">
                                {scene.compositionEn.focalY}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min={5}
                              max={65}
                              step={0.5}
                              value={scene.compositionEn.focalY}
                              onChange={(e) =>
                                updateSceneFocalY(
                                  scene.id,
                                  Number(e.target.value)
                                )
                              }
                              className="w-full accent-brand-electric"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
