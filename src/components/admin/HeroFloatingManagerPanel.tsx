"use client";

import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  GripVertical,
  Image as ImageIcon,
  Layers,
  Monitor,
  Plus,
  Save,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { FieldHelp, useAdminLang } from "./AdminLangContext";
import {
  clampFloatingCardsList,
  MAX_HERO_FLOATING_CARDS,
  resolveVisibleFloatingCards,
} from "@/lib/hero/floating-cards";
import { cn } from "@/lib/utils";
import type {
  CmsDesignItem,
  CmsHomePageContent,
  CmsMediaCategory,
  CmsMediaItem,
  CmsProject,
} from "@/types/cms";
import type {
  HeroExperienceConfig,
  HeroFloatingCardItem,
  HeroSceneConfig,
} from "@/types/hero";

const PREVIEW_SLOT_CLASSES_LTR = [
  "top-[16%] right-[3%] w-[10.5%] rotate-[4.5deg]",
  "top-[40%] right-[2.5%] w-[11%] -rotate-[5.5deg]",
  "top-[15.5%] right-[15%] w-[9.5%] rotate-[3deg]",
  "top-[15.5%] left-[44%] w-[9.5%] -rotate-[4deg]",
  "bottom-[6%] left-[47%] w-[9.5%] rotate-[5deg]",
  "top-[63%] right-[3%] w-[10%] -rotate-[3.5deg]",
];

const PREVIEW_SLOT_CLASSES_RTL = [
  "top-[16%] left-[3%] w-[10.5%] rotate-[4.5deg]",
  "top-[40%] left-[2.5%] w-[11%] -rotate-[5.5deg]",
  "top-[15.5%] left-[15%] w-[9.5%] rotate-[3deg]",
  "top-[15.5%] left-[38%] w-[9.5%] -rotate-[4deg]",
  "bottom-[6%] left-[44%] w-[9.5%] rotate-[5deg]",
  "top-[63%] left-[3%] w-[10%] -rotate-[3.5deg]",
];

export function HeroFloatingManagerPanel({
  initialHeroConfig,
  heroCopy,
  designs,
  projects,
  media,
  busy,
  onUploadSingle,
  onSaveHeroConfig,
}: {
  initialHeroConfig: HeroExperienceConfig;
  heroCopy: CmsHomePageContent["hero"];
  designs: CmsDesignItem[];
  projects: CmsProject[];
  media: CmsMediaItem[];
  busy: boolean;
  onUploadSingle: (
    file: File,
    category: CmsMediaCategory
  ) => Promise<string | null>;
  onSaveHeroConfig: (nextConfig: HeroExperienceConfig) => Promise<void>;
}) {
  const { isAr, t } = useAdminLang();
  const [heroConfig, setHeroConfig] = useState<HeroExperienceConfig>(
    () => structuredClone(initialHeroConfig)
  );
  const [previewLang, setPreviewLang] = useState<"en" | "ar">(
    isAr ? "ar" : "en"
  );
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">(
    "desktop"
  );
  const [pickerTab, setPickerTab] = useState<"designs" | "projects" | "media">(
    "designs"
  );
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  useEffect(() => {
    setHeroConfig(structuredClone(initialHeroConfig));
  }, [initialHeroConfig]);

  const primaryScene: HeroSceneConfig = heroConfig.scenes[0];
  const floatingCards: HeroFloatingCardItem[] = heroConfig.floatingCards || [];
  const visiblePreviewCards = resolveVisibleFloatingCards(floatingCards);
  const atCardLimit = floatingCards.length >= MAX_HERO_FLOATING_CARDS;

  const updatePrimaryScene = (patch: Partial<HeroSceneConfig>) => {
    setHeroConfig((prev) => ({
      ...prev,
      scenes: prev.scenes.map((scene, idx) =>
        idx === 0 ? { ...scene, ...patch } : scene
      ),
    }));
  };

  const updatePrimaryComposition = (
    patch: Partial<HeroSceneConfig["compositionEn"]>
  ) => {
    setHeroConfig((prev) => ({
      ...prev,
      scenes: prev.scenes.map((scene, idx) =>
        idx === 0
          ? {
              ...scene,
              compositionEn: { ...scene.compositionEn, ...patch },
              compositionAr: { ...scene.compositionAr, ...patch },
            }
          : scene
      ),
    }));
  };

  const setFloatingCards = (
    updater: (prev: HeroFloatingCardItem[]) => HeroFloatingCardItem[]
  ) => {
    setHeroConfig((prev) => ({
      ...prev,
      floatingCards: clampFloatingCardsList(updater(prev.floatingCards || [])),
    }));
  };

  const handleUploadHeroPhoto = async (file: File) => {
    const url = await onUploadSingle(file, "hero");
    if (!url) return;
    updatePrimaryScene({
      imageUrl: url,
      highResImageUrl: url,
      mobileImageUrl: url,
    });
  };

  const addFromDesign = (design: CmsDesignItem) => {
    if (atCardLimit) return;
    if (
      floatingCards.some(
        (c) => c.sourceType === "design" && c.sourceId === design.id
      )
    ) {
      return;
    }
    setFloatingCards((prev) => [
      ...prev,
      {
        id: `float-design-${design.id}-${Date.now().toString().slice(-4)}`,
        sourceType: "design",
        sourceId: design.id,
        imageUrl: design.imageUrl,
        titleEn: design.titleEn || "Featured Design",
        titleAr: design.titleAr || "تصميم مختار",
        subtitleEn: design.categoryEn,
        subtitleAr: design.categoryAr,
        href: "/work",
        visible: true,
        sortOrder: prev.length,
      },
    ]);
  };

  const addFromProject = (project: CmsProject) => {
    if (atCardLimit) return;
    if (
      floatingCards.some(
        (c) => c.sourceType === "project" && c.sourceId === project.id
      )
    ) {
      return;
    }
    const imageUrl =
      project.coverImageUrl ||
      project.showcaseImages[0] ||
      project.blocks.find((b) => b.images[0]?.url)?.images[0]?.url ||
      "";
    if (!imageUrl) return;
    setFloatingCards((prev) => [
      ...prev,
      {
        id: `float-proj-${project.id}-${Date.now().toString().slice(-4)}`,
        sourceType: "project",
        sourceId: project.id,
        imageUrl,
        titleEn: project.titleEn || "Featured Project",
        titleAr: project.titleAr || "مشروع مختار",
        subtitleEn: project.categoryEn,
        subtitleAr: project.categoryAr,
        href: `/work/${project.slug}`,
        visible: true,
        sortOrder: prev.length,
      },
    ]);
  };

  const addFromMedia = (item: CmsMediaItem) => {
    if (atCardLimit) return;
    if (floatingCards.some((c) => c.imageUrl === item.url)) return;
    const cleanTitle = item.altEn.replace(/\.[^.]+$/, "") || item.filename;
    setFloatingCards((prev) => [
      ...prev,
      {
        id: `float-media-${item.id}-${Date.now().toString().slice(-4)}`,
        sourceType: item.category === "project" ? "project" : "design",
        sourceId: item.id,
        imageUrl: item.url,
        titleEn: cleanTitle,
        titleAr: (item.altAr || cleanTitle).replace(/\.[^.]+$/, ""),
        href: "/work",
        visible: true,
        sortOrder: prev.length,
      },
    ]);
  };

  const addCustomUploadedCard = async (file: File) => {
    if (atCardLimit) return;
    const url = await onUploadSingle(file, "general");
    if (!url) return;
    const baseName = file.name.replace(/\.[^.]+$/, "");
    setFloatingCards((prev) => [
      ...prev,
      {
        id: `float-custom-${Date.now()}`,
        sourceType: "custom",
        imageUrl: url,
        titleEn: baseName || "Custom Design",
        titleAr: baseName || "تصميم مخصص",
        href: "/work",
        visible: true,
        sortOrder: prev.length,
      },
    ]);
  };

  const moveCard = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= floatingCards.length) return;
    setFloatingCards((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const handleDrop = (targetIdx: number) => {
    if (dragIndex === null || dragIndex === targetIdx) return;
    setFloatingCards((prev) => {
      const next = [...prev];
      const [moved] = next.splice(dragIndex, 1);
      next.splice(targetIdx, 0, moved);
      return next;
    });
    setDragIndex(null);
  };

  const previewIsRtl = previewLang === "ar";
  const comp = primaryScene.compositionEn;

  return (
    <div className="space-y-8">
      {/* Header & Save */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
            {t(
              "Home Hero Visual Experience",
              "الواجهة الرئيسية للهيرو والكروت العائمة"
            )}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-brand-white">
            {t(
              "Hero Image & Floating Design Cards",
              "صورة الهيرو وكروت التصاميم العائمة"
            )}
          </h1>
          <FieldHelp
            en="Upload your main hero photograph, check focal framing with live preview, and pick up to 6 floating design cards around it."
            ar="ارفع صورة الهيرو الرئيسية، راجع التموضع في المعاينة الحية، واختر حتى ٦ كروت من تصاميمك أو مشاريعك لتطفو حولها."
          />
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() => onSaveHeroConfig(heroConfig)}
          className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-6 py-2.5 text-xs font-semibold text-brand-white hover:bg-brand-electric disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" />
          <span>
            {t("Save & Publish Hero", "حفظ ونشر الهيرو")}
          </span>
        </button>
      </div>

      {/* SECTION 1: HERO PHOTOGRAPH UPLOAD + FOCAL POINT + LIVE PREVIEW */}
      <div className="grid gap-6 xl:grid-cols-12">
        <div className="space-y-4 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5 xl:col-span-5">
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-brand-sky uppercase">
            <ImageIcon className="h-4 w-4 text-brand-orange" />
            <span>{t("Hero Image Settings", "إعدادات صورة الهيرو")}</span>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-brand-white">
              {t("Upload Hero Photograph", "رفع صورة الهيرو الرئيسية")}
            </label>
            <FieldHelp
              en="Upload a high-resolution studio photo (JPG, PNG, or WebP). It is compressed automatically into fast WebP for instant loading."
              ar="ارفع صورة الاستوديو عالية الجودة (JPG أو PNG أو WebP). يتم ضغطها تلقائياً إلى WebP لسرعة التحميل."
            />
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-brand-electric px-4 py-2 text-xs font-semibold text-brand-white hover:bg-brand-orange">
                <Upload className="h-3.5 w-3.5" />
                <span>
                  {busy
                    ? t("Uploading & Compressing...", "جاري الرفع والضغط...")
                    : t("Upload Hero Image", "رفع صورة الهيرو")}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={busy}
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) await handleUploadHeroPhoto(f);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-brand-white">
              {t("Hero Image URL", "رابط صورة الهيرو")}
            </label>
            <FieldHelp
              en="Path to the currently active hero image. Updates automatically when you upload above, or select an image below."
              ar="مسار صورة الهيرو الحالية. يتحدث تلقائياً بعد الرفع أو يمكنك اختيار صورة من المكتبة بالأسفل."
            />
            <input
              type="text"
              dir="ltr"
              value={primaryScene.imageUrl}
              onChange={(e) =>
                updatePrimaryScene({
                  imageUrl: e.target.value,
                  highResImageUrl: e.target.value,
                  mobileImageUrl: e.target.value,
                })
              }
              placeholder="/uploads/site/hero-editorial-1920w.webp"
              className="w-full rounded-xl border border-brand-white/15 bg-brand-charcoal px-3.5 py-2 text-xs text-brand-white focus:border-brand-electric focus:outline-none"
            />
          </div>

          {media.length > 0 && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-brand-white">
                {t(
                  "Quick Select from Media Library",
                  "اختيار سريع من مكتبة الصور"
                )}
              </label>
              <FieldHelp
                en="Click any previously uploaded image to preview it as the hero background."
                ar="اضغط على أي صورة مرفوعة مسبقاً لتجربتها كخلفية للهيرو."
              />
              <div className="flex max-h-24 gap-2 overflow-x-auto pb-1">
                {media.slice(0, 12).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      updatePrimaryScene({
                        imageUrl: m.url,
                        highResImageUrl: m.url,
                        mobileImageUrl: m.url,
                      })
                    }
                    className={cn(
                      "relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border transition-all",
                      primaryScene.imageUrl === m.url
                        ? "border-brand-orange ring-2 ring-brand-orange/50"
                        : "border-brand-white/15 opacity-75 hover:opacity-100"
                    )}
                  >
                    <img
                      src={m.url}
                      alt={m.altEn}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Face Focal Point Control */}
          <div className="space-y-2.5 rounded-xl border border-brand-white/10 bg-brand-charcoal/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-brand-sky">
                {t("Face / Subject Focal Point", "نقطة تركيز الوجه والظهور")}
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    updatePrimaryComposition({
                      focalX: 65,
                      focalY: 22,
                      mobileFocalY: 20,
                    })
                  }
                  className="rounded-full border border-brand-white/15 px-2.5 py-1 text-[10px] font-semibold text-brand-white/80 hover:border-brand-sky"
                >
                  {t("Right Studio Pose (65/22)", "يمين الكادر (65/22)")}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updatePrimaryComposition({
                      focalX: 50,
                      focalY: 16,
                      mobileFocalY: 16,
                    })
                  }
                  className="rounded-full border border-brand-white/15 px-2.5 py-1 text-[10px] font-semibold text-brand-white/80 hover:border-brand-sky"
                >
                  {t("Center (50/16)", "المنتصف (50/16)")}
                </button>
              </div>
            </div>
            <FieldHelp
              en="Keeps your face properly centered when the screen resizes or scrolls, especially on mobile portrait view."
              ar="يحافظ على ظهور وجهك بوضوح عند اختلاف مقاسات الشاشة والموبايل أو أثناء التمرير."
            />
            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-brand-white/75">
                  {t(`Horizontal X (${comp.focalX}%)`, `الأفقي X (${comp.focalX}%)`)}
                </span>
                <input
                  type="range"
                  min={15}
                  max={85}
                  value={comp.focalX}
                  onChange={(e) =>
                    updatePrimaryComposition({ focalX: Number(e.target.value) })
                  }
                  className="w-full accent-brand-orange"
                />
              </label>
              <label className="space-y-1">
                <span className="text-brand-white/75">
                  {t(`Vertical Y (${comp.focalY}%)`, `الرأسي Y (${comp.focalY}%)`)}
                </span>
                <input
                  type="range"
                  min={5}
                  max={60}
                  value={comp.focalY}
                  onChange={(e) =>
                    updatePrimaryComposition({
                      focalY: Number(e.target.value),
                      mobileFocalY: Number(e.target.value),
                    })
                  }
                  className="w-full accent-brand-orange"
                />
              </label>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-brand-white">
                {t("Alt Text (English)", "النص البديل (إنجليزي)")}
              </span>
              <input
                type="text"
                value={primaryScene.altEn}
                onChange={(e) => updatePrimaryScene({ altEn: e.target.value })}
                className="w-full rounded-xl border border-brand-white/15 bg-brand-charcoal px-3 py-2 text-xs text-brand-white"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-brand-white">
                {t("Alt Text (Arabic)", "النص البديل (عربي)")}
              </span>
              <input
                type="text"
                dir="rtl"
                value={primaryScene.altAr}
                onChange={(e) => updatePrimaryScene({ altAr: e.target.value })}
                className="w-full rounded-xl border border-brand-white/15 bg-brand-charcoal px-3 py-2 text-xs text-brand-white"
              />
            </label>
          </div>
          <FieldHelp
            en="Describes the hero photo for search engines and screen readers in both languages."
            ar="وصف الصورة لمحركات البحث وقارئات الشاشة باللغتين."
          />
        </div>

        {/* LIVE PREVIEW PANE */}
        <div className="space-y-3 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5 xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold tracking-wider text-brand-sky uppercase">
                {t(
                  "Live Hero & Floating Cards Preview",
                  "معاينة حية للهيرو والكروت العائمة"
                )}
              </span>
              <p className="text-[11px] text-brand-white/60">
                {t(
                  "Instant preview of unsaved hero photo, headline, and floating cards.",
                  "معاينة فورية لصورة الهيرو والعنوان والكروت العائمة قبل الحفظ."
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-full border border-brand-white/15 bg-brand-charcoal p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setPreviewDevice("desktop")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-3 py-1 font-semibold",
                    previewDevice === "desktop"
                      ? "bg-brand-electric text-brand-white"
                      : "text-brand-white/70"
                  )}
                >
                  <Monitor className="h-3 w-3" />
                  <span>{t("Desktop", "ديسكتوب")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice("mobile")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-3 py-1 font-semibold",
                    previewDevice === "mobile"
                      ? "bg-brand-electric text-brand-white"
                      : "text-brand-white/70"
                  )}
                >
                  <Smartphone className="h-3 w-3" />
                  <span>{t("Mobile", "موبايل")}</span>
                </button>
              </div>
              <div className="inline-flex rounded-full border border-brand-white/15 bg-brand-charcoal p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setPreviewLang("en")}
                  className={cn(
                    "rounded-full px-3 py-1 font-semibold",
                    previewLang === "en"
                      ? "bg-brand-orange text-brand-white"
                      : "text-brand-white/70"
                  )}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewLang("ar")}
                  className={cn(
                    "rounded-full px-3 py-1 font-semibold",
                    previewLang === "ar"
                      ? "bg-brand-orange text-brand-white"
                      : "text-brand-white/70"
                  )}
                >
                  عربي
                </button>
              </div>
            </div>
          </div>

          <div className="flex justify-center rounded-2xl border border-brand-white/10 bg-brand-charcoal/90 p-3">
            <div
              dir={previewIsRtl ? "rtl" : "ltr"}
              className={cn(
                "relative overflow-hidden rounded-xl border border-brand-white/15 bg-brand-charcoal shadow-2xl",
                previewDevice === "desktop"
                  ? "aspect-[16/9] w-full"
                  : "aspect-[9/16] w-[260px]"
              )}
            >
              {primaryScene.imageUrl ? (
                <img
                  src={primaryScene.imageUrl}
                  alt={previewIsRtl ? primaryScene.altAr : primaryScene.altEn}
                  className="h-full w-full object-cover"
                  style={{
                    objectPosition: `${comp.focalX}% ${
                      previewDevice === "mobile" ? comp.mobileFocalY : comp.focalY
                    }%`,
                  }}
                />
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-brand-white/40">
                  {t("No hero image selected", "لم يتم اختيار صورة هيرو")}
                </div>
              )}

              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background: previewIsRtl
                    ? "linear-gradient(270deg, rgba(24,26,33,0.85) 0%, rgba(24,39,107,0.45) 45%, rgba(24,26,33,0.12) 80%)"
                    : "linear-gradient(90deg, rgba(24,26,33,0.85) 0%, rgba(24,39,107,0.45) 45%, rgba(24,26,33,0.12) 80%)",
                }}
              />

              {/* Floating Cards Overlay inside Preview */}
              {visiblePreviewCards.map((fc, idx) => {
                const slotCls =
                  previewDevice === "mobile"
                    ? idx >= 3
                      ? "hidden"
                      : idx === 0
                        ? "top-[18%] left-[4.5%] w-[16%]"
                        : idx === 1
                          ? previewIsRtl
                            ? "bottom-[10.5%] left-[5%] w-[16%]"
                            : "bottom-[10.5%] right-[5%] w-[16%]"
                          : previewIsRtl
                            ? "bottom-[24.5%] left-[5%] w-[15%]"
                            : "bottom-[24.5%] right-[5%] w-[15%]"
                    : previewIsRtl
                      ? PREVIEW_SLOT_CLASSES_RTL[idx % PREVIEW_SLOT_CLASSES_RTL.length]
                      : PREVIEW_SLOT_CLASSES_LTR[idx % PREVIEW_SLOT_CLASSES_LTR.length];

                return (
                  <div
                    key={fc.id}
                    className={cn(
                      "pointer-events-none absolute aspect-[4/5] overflow-hidden rounded-lg border border-brand-white/25 bg-brand-charcoal/85 shadow-xl",
                      slotCls
                    )}
                  >
                    <img
                      src={fc.imageUrl}
                      alt={previewIsRtl ? fc.titleAr : fc.titleEn}
                      className="h-full w-full object-cover"
                    />
                  </div>
                );
              })}

              {/* Headline Preview */}
              <div className="relative z-10 flex h-full flex-col justify-between p-4 sm:p-5">
                <div className="flex items-center gap-2 text-[9px] font-semibold text-brand-sky uppercase">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-orange" />
                  <span className="truncate">
                    {previewIsRtl
                      ? heroCopy.positioningTag.ar
                      : heroCopy.positioningTag.en}
                  </span>
                </div>
                <div className="my-auto max-w-[55%]">
                  <p className="text-[9px] font-semibold text-brand-sky">
                    {previewIsRtl
                      ? heroCopy.act1Eyebrow.ar
                      : heroCopy.act1Eyebrow.en}
                  </p>
                  <p className="font-display-active mt-1 text-base leading-tight font-bold text-brand-white sm:text-xl">
                    {previewIsRtl ? heroCopy.act1Title.ar : heroCopy.act1Title.en}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-brand-orange px-2.5 py-1 text-[9px] font-semibold text-brand-white">
                    {previewIsRtl
                      ? heroCopy.ctaPrimaryLabel.ar
                      : heroCopy.ctaPrimaryLabel.en}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 2: FLOATING CARDS PICKER (DESIGNS + PROJECTS, MAX 6, ORDER + VISIBILITY) */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Left: Choose from Existing Designs / Projects */}
        <div className="space-y-4 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5 xl:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-brand-sky uppercase">
              <Sparkles className="h-4 w-4 text-brand-orange" />
              <span>
                {t(
                  "Pick Designs & Projects",
                  "اختر من التصاميم والمشاريع"
                )}
              </span>
            </div>
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                atCardLimit
                  ? "bg-brand-orange/20 text-brand-orange"
                  : "bg-brand-electric/20 text-brand-sky"
              )}
            >
              {floatingCards.length} / {MAX_HERO_FLOATING_CARDS}
            </span>
          </div>

          <FieldHelp
            en="Select up to 6 designs or projects to float softly around your hero photo. Images are lazy-loaded automatically."
            ar="اختر حتى ٦ تصاميم أو مشاريع لتطفو بهدوء حول صورة الهيرو. الصور تُحمّل تدريجياً (Lazy-load) لعدم إبطاء الصفحة."
          />

          <div className="flex flex-wrap gap-2 border-b border-brand-white/10 pb-3">
            <button
              type="button"
              onClick={() => setPickerTab("designs")}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-semibold",
                pickerTab === "designs"
                  ? "bg-brand-indigo text-brand-white ring-1 ring-brand-electric"
                  : "bg-brand-charcoal text-brand-white/70 hover:text-brand-white"
              )}
            >
              {t(`Designs (${designs.length})`, `التصاميم (${designs.length})`)}
            </button>
            <button
              type="button"
              onClick={() => setPickerTab("projects")}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-semibold",
                pickerTab === "projects"
                  ? "bg-brand-indigo text-brand-white ring-1 ring-brand-electric"
                  : "bg-brand-charcoal text-brand-white/70 hover:text-brand-white"
              )}
            >
              {t(`Projects (${projects.length})`, `المشاريع (${projects.length})`)}
            </button>
            <button
              type="button"
              onClick={() => setPickerTab("media")}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-semibold",
                pickerTab === "media"
                  ? "bg-brand-indigo text-brand-white ring-1 ring-brand-electric"
                  : "bg-brand-charcoal text-brand-white/70 hover:text-brand-white"
              )}
            >
              {t(`Media (${media.length})`, `مكتبة الصور (${media.length})`)}
            </button>
          </div>

          {pickerTab === "designs" ? (
            designs.length === 0 ? (
              <p className="text-xs text-brand-white/55">
                {t(
                  "No designs uploaded yet in Designs Gallery.",
                  "لا توجد تصاميم مرفوعة في معرض التصاميم بعد."
                )}
              </p>
            ) : (
              <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {designs.map((design) => {
                  const added = floatingCards.some(
                    (c) => c.sourceType === "design" && c.sourceId === design.id
                  );
                  return (
                    <div
                      key={design.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-brand-white/10 bg-brand-charcoal/80 p-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <img
                          src={design.imageUrl}
                          alt={design.titleEn}
                          className="aspect-[4/5] w-10 shrink-0 rounded-lg object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-brand-white">
                            {isAr ? design.titleAr : design.titleEn}
                          </p>
                          <p className="truncate text-[10px] text-brand-sky">
                            {isAr ? design.categoryAr : design.categoryEn}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={added || atCardLimit}
                        onClick={() => addFromDesign(design)}
                        className={cn(
                          "inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold",
                          added
                            ? "border border-brand-electric/40 bg-brand-electric/15 text-brand-sky"
                            : "bg-brand-orange text-brand-white hover:bg-brand-electric disabled:opacity-40"
                        )}
                      >
                        {added ? (
                          <>
                            <Check className="h-3 w-3" />
                            <span>{t("Added", "مضاف")}</span>
                          </>
                        ) : (
                          <>
                            <Plus className="h-3 w-3" />
                            <span>{t("Add", "إضافة")}</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )
          ) : pickerTab === "projects" ? (
            projects.length === 0 ? (
            <p className="text-xs text-brand-white/55">
              {t("No projects created yet.", "لا توجد مشاريع مضافة بعد.")}
            </p>
          ) : (
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {projects.map((proj) => {
                const added = floatingCards.some(
                  (c) => c.sourceType === "project" && c.sourceId === proj.id
                );
                const thumb =
                  proj.coverImageUrl || proj.showcaseImages[0] || "";
                return (
                  <div
                    key={proj.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-brand-white/10 bg-brand-charcoal/80 p-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {thumb && (
                        <img
                          src={thumb}
                          alt={proj.titleEn}
                          className="aspect-[4/5] w-10 shrink-0 rounded-lg object-cover"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-brand-white">
                          {isAr ? proj.titleAr : proj.titleEn}
                        </p>
                        <p className="truncate text-[10px] text-brand-sky">
                          {isAr ? proj.categoryAr : proj.categoryEn} · {proj.status}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={added || atCardLimit || !thumb}
                      onClick={() => addFromProject(proj)}
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold",
                        added
                          ? "border border-brand-electric/40 bg-brand-electric/15 text-brand-sky"
                          : "bg-brand-orange text-brand-white hover:bg-brand-electric disabled:opacity-40"
                      )}
                    >
                      {added ? (
                        <>
                          <Check className="h-3 w-3" />
                          <span>{t("Added", "مضاف")}</span>
                        </>
                      ) : (
                        <>
                          <Plus className="h-3 w-3" />
                          <span>{t("Add", "إضافة")}</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )
          ) : (
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {media
                .filter((m) => m.category === "project" || m.category === "general")
                .map((item) => {
                  const added = floatingCards.some(
                    (c) => c.imageUrl === item.url
                  );
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-brand-white/10 bg-brand-charcoal/80 p-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <img
                          src={item.url}
                          alt={item.altEn}
                          className="aspect-[4/5] w-10 shrink-0 rounded-lg object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-brand-white">
                            {item.filename}
                          </p>
                          <p className="truncate text-[10px] text-brand-sky">
                            {item.width}×{item.height}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={added || atCardLimit}
                        onClick={() => addFromMedia(item)}
                        className={cn(
                          "inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold",
                          added
                            ? "border border-brand-electric/40 bg-brand-electric/15 text-brand-sky"
                            : "bg-brand-orange text-brand-white hover:bg-brand-electric disabled:opacity-40"
                        )}
                      >
                        {added ? (
                          <>
                            <Check className="h-3 w-3" />
                            <span>{t("Added", "مضاف")}</span>
                          </>
                        ) : (
                          <>
                            <Plus className="h-3 w-3" />
                            <span>{t("Add", "إضافة")}</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
            </div>
          )}

          {/* Upload custom card directly */}
          <div className="border-t border-brand-white/10 pt-3">
            <label
              className={cn(
                "inline-flex cursor-pointer items-center gap-2 rounded-full border border-brand-white/20 px-4 py-2 text-xs font-semibold text-brand-white hover:border-brand-sky",
                (atCardLimit || busy) && "pointer-events-none opacity-45"
              )}
            >
              <Upload className="h-3.5 w-3.5" />
              <span>
                {t(
                  "Or Upload New Card Image (Auto-Compressed)",
                  "أو رفع صورة كارت جديدة (تُضغط تلقائياً)"
                )}
              </span>
              <input
                type="file"
                accept="image/*"
                disabled={atCardLimit || busy}
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) await addCustomUploadedCard(f);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
        </div>

        {/* Right: Ordered Floating Cards (Max 6, Show/Hide, Reorder) */}
        <div className="space-y-4 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5 xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-brand-sky uppercase">
              <Layers className="h-4 w-4 text-brand-orange" />
              <span>
                {t(
                  `Active Hero Floating Cards (${floatingCards.length} / ${MAX_HERO_FLOATING_CARDS})`,
                  `الكروت العائمة المختارة (${floatingCards.length} / ${MAX_HERO_FLOATING_CARDS})`
                )}
              </span>
            </div>
          </div>

          <FieldHelp
            en="Drag cards or use arrows to set their order around the hero image. Toggle the eye button to show or hide any card without removing it."
            ar="اسحب الكروت أو استخدم الأسهم لتحديد ترتيبها حول صورة الهيرو. اضغط زر العين لإظهار أو إخفاء أي كارت بدون حذفه."
          />

          {floatingCards.length === 0 ? (
            <div className="rounded-xl border border-dashed border-brand-white/20 p-10 text-center text-xs text-brand-white/60">
              {t(
                "No floating cards chosen yet. Pick designs or projects from the panel beside this one.",
                "لم يتم اختيار كروت عائمة بعد. اختر من التصاميم أو المشاريع من القائمة المجاورة."
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {floatingCards.map((card, idx) => (
                <div
                  key={card.id}
                  draggable
                  onDragStart={() => setDragIndex(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDrop(idx)}
                  className={cn(
                    "space-y-3 rounded-xl border p-3.5 transition-colors",
                    card.visible
                      ? "border-brand-white/15 bg-brand-charcoal/85"
                      : "border-brand-white/10 bg-brand-charcoal/40 opacity-65"
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <GripVertical className="h-4 w-4 cursor-grab text-brand-white/40" />
                      <span className="rounded-full bg-brand-indigo px-2.5 py-0.5 text-[11px] font-bold text-brand-sky">
                        #{idx + 1}
                      </span>
                      <span className="text-[11px] font-semibold text-brand-white/65 uppercase">
                        {card.sourceType === "design"
                          ? t("Design", "تصميم")
                          : card.sourceType === "project"
                            ? t("Project", "مشروع")
                            : t("Custom", "مخصص")}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveCard(idx, -1)}
                        aria-label={t("Move up", "تحريك لأعلى")}
                        className="rounded-lg border border-brand-white/15 p-1.5 text-brand-white/80 hover:border-brand-sky disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === floatingCards.length - 1}
                        onClick={() => moveCard(idx, 1)}
                        aria-label={t("Move down", "تحريك لأسفل")}
                        className="rounded-lg border border-brand-white/15 p-1.5 text-brand-white/80 hover:border-brand-sky disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setFloatingCards((prev) =>
                            prev.map((c) =>
                              c.id === card.id
                                ? { ...c, visible: !c.visible }
                                : c
                            )
                          )
                        }
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold",
                          card.visible
                            ? "border-brand-electric/50 text-brand-sky"
                            : "border-brand-white/20 text-brand-white/60"
                        )}
                      >
                        {card.visible ? (
                          <>
                            <Eye className="h-3 w-3" />
                            <span>{t("Shown", "ظاهر")}</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3 w-3" />
                            <span>{t("Hidden", "مخفي")}</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setFloatingCards((prev) =>
                            prev.filter((c) => c.id !== card.id)
                          )
                        }
                        aria-label={t("Remove card", "إزالة الكارت")}
                        className="rounded-full border border-brand-orange/40 p-1.5 text-brand-orange hover:bg-brand-orange/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <img
                      src={card.imageUrl}
                      alt={card.titleEn}
                      className="aspect-[4/5] w-14 shrink-0 rounded-lg object-cover object-center"
                    />
                    <div className="grid flex-1 gap-2 sm:grid-cols-3">
                      <input
                        type="text"
                        value={card.titleEn}
                        onChange={(e) =>
                          setFloatingCards((prev) =>
                            prev.map((c) =>
                              c.id === card.id
                                ? { ...c, titleEn: e.target.value }
                                : c
                            )
                          )
                        }
                        placeholder={t("Label (EN)", "الاسم (إنجليزي)")}
                        className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-2.5 py-1.5 text-xs text-brand-white"
                      />
                      <input
                        type="text"
                        dir="rtl"
                        value={card.titleAr}
                        onChange={(e) =>
                          setFloatingCards((prev) =>
                            prev.map((c) =>
                              c.id === card.id
                                ? { ...c, titleAr: e.target.value }
                                : c
                            )
                          )
                        }
                        placeholder={t("Label (AR)", "الاسم (عربي)")}
                        className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-2.5 py-1.5 text-xs text-brand-white"
                      />
                      <input
                        type="text"
                        dir="ltr"
                        value={card.href || ""}
                        onChange={(e) =>
                          setFloatingCards((prev) =>
                            prev.map((c) =>
                              c.id === card.id
                                ? { ...c, href: e.target.value }
                                : c
                            )
                          )
                        }
                        placeholder={t("Link (/work)", "الرابط (/work)")}
                        className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-2.5 py-1.5 text-xs text-brand-white"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
