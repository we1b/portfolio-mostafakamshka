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
  RotateCcw,
  Save,
  Sliders,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { FieldHelp, useAdminLang } from "./AdminLangContext";
import {
  clampFloatingCardsList,
  resolveVisibleFloatingCards,
} from "@/lib/hero/floating-cards";
import { cn } from "@/lib/utils";
import type {
  CmsDesignItem,
  CmsMediaCategory,
  CmsMediaItem,
  CmsProject,
  CmsWorkHeaderVisualConfig,
  CmsWorkPageContent,
} from "@/types/cms";
import type { HeroFloatingCardItem } from "@/types/hero";

const MAX_WORK_FLIP_CARDS = 3;

const DEFAULT_COVERFLOW_ANIMATION = {
  flipSpeedMs: 700,
  scrollDistanceVh: 135,
  pauseCooldownMs: 900,
};

const DEFAULT_WORK_HEADER_VISUAL: CmsWorkHeaderVisualConfig = {
  imageUrl: "/uploads/site/hero-editorial-1920w.webp",
  highResImageUrl: "/uploads/site/hero-editorial-2560w.webp",
  mobileImageUrl: "/uploads/site/hero-editorial-1280w.webp",
  altEn:
    "Mustafa Kamshka seated in his cobalt-blue studio beside brushed mustard calligraphy.",
  altAr:
    "مصطفى كمشكاة جالساً في الاستوديو الأزرق بجوار كتابة فنية لاسمه مصطفى.",
  focalX: 65,
  focalY: 22,
  mobileFocalY: 20,
  floatingCards: [],
  coverflowAnimation: { ...DEFAULT_COVERFLOW_ANIMATION },
};

export function HeroFloatingManagerPanel({
  initialWorkHeaderVisual,
  workCopy,
  designs,
  projects,
  media,
  busy,
  onUploadSingle,
  onSaveWorkHeaderVisual,
}: {
  initialWorkHeaderVisual?: CmsWorkHeaderVisualConfig;
  workCopy: CmsWorkPageContent;
  designs: CmsDesignItem[];
  projects: CmsProject[];
  media: CmsMediaItem[];
  busy: boolean;
  onUploadSingle: (
    file: File,
    category: CmsMediaCategory
  ) => Promise<string | null>;
  onSaveWorkHeaderVisual: (nextVisual: CmsWorkHeaderVisualConfig) => Promise<void>;
}) {
  const { isAr, t } = useAdminLang();
  const [visual, setVisual] = useState<CmsWorkHeaderVisualConfig>(() => ({
    ...DEFAULT_WORK_HEADER_VISUAL,
    ...(initialWorkHeaderVisual || {}),
    floatingCards: [...(initialWorkHeaderVisual?.floatingCards || [])],
  }));
  const [previewLang, setPreviewLang] = useState<"en" | "ar">(
    isAr ? "ar" : "en"
  );
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">(
    "desktop"
  );
  const [pickerTab, setPickerTab] = useState<"projects" | "designs" | "media">(
    "projects"
  );
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  useEffect(() => {
    setVisual({
      ...DEFAULT_WORK_HEADER_VISUAL,
      ...(initialWorkHeaderVisual || {}),
      floatingCards: [...(initialWorkHeaderVisual?.floatingCards || [])],
    });
  }, [initialWorkHeaderVisual]);

  const floatingCards: HeroFloatingCardItem[] = (visual.floatingCards || []).slice(
    0,
    MAX_WORK_FLIP_CARDS
  );
  const visiblePreviewCards = resolveVisibleFloatingCards(floatingCards).slice(
    0,
    MAX_WORK_FLIP_CARDS
  );
  const atCardLimit = floatingCards.length >= MAX_WORK_FLIP_CARDS;

  const updateVisual = (patch: Partial<CmsWorkHeaderVisualConfig>) => {
    setVisual((prev) => ({ ...prev, ...patch }));
  };

  const setFloatingCards = (
    updater: (prev: HeroFloatingCardItem[]) => HeroFloatingCardItem[]
  ) => {
    setVisual((prev) => ({
      ...prev,
      floatingCards: clampFloatingCardsList(
        updater(prev.floatingCards || []).slice(0, MAX_WORK_FLIP_CARDS)
      ),
    }));
  };

  const handleUploadHeaderPhoto = async (file: File) => {
    const url = await onUploadSingle(file, "hero");
    if (!url) return;
    updateVisual({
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

  return (
    <div className="space-y-8">
      {/* Header & Save */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
            {t(
              "Work Page Header & 3 Flipping Project Cards",
              "واجهة صفحة الأعمال والبطاقات الثلاث المتقلبة"
            )}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-brand-white">
            {t(
              "Work Header Image & 3 Flipping Cards",
              "صورة واجهة الأعمال والبطاقات الثلاث المتقلبة"
            )}
          </h1>
          <FieldHelp
            en="Upload your personal-branding image for the top of the Work page, and choose which 3 projects or designs appear in the stacked flipping cards below it (with order control and show/hide). Your Home Hero remains unchanged."
            ar="ارفع صورتك الشخصية لأعلى صفحة الأعمال، واختر المشاريع أو التصاميم الثلاثة التي تظهر في البطاقات المتراكبة المتقلبة أسفلها (مع التحكم في الترتيب والإظهار/الإخفاء). صورة الصفحة الرئيسية تظل كما هي."
          />
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() => onSaveWorkHeaderVisual(visual)}
          className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-6 py-2.5 text-xs font-semibold text-brand-white hover:bg-brand-electric disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" />
          <span>
            {t("Save & Publish Work Header", "حفظ ونشر واجهة الأعمال")}
          </span>
        </button>
      </div>

      {/* SECTION 1: WORK HEADER PHOTOGRAPH UPLOAD + FOCAL POINT + LIVE PREVIEW */}
      <div className="grid gap-6 xl:grid-cols-12">
        <div className="space-y-4 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5 xl:col-span-5">
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-brand-sky uppercase">
            <ImageIcon className="h-4 w-4 text-brand-orange" />
            <span>{t("Work Header Image Settings", "إعدادات صورة صفحة الأعمال")}</span>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-brand-white">
              {t("Upload Work Header Photograph", "رفع صورة واجهة صفحة الأعمال")}
            </label>
            <FieldHelp
              en="Upload your editorial studio photo (JPG, PNG, or WebP). It is compressed automatically into fast WebP for instant loading at the top of the Work page."
              ar="ارفع صورة الاستوديو عالية الجودة (JPG أو PNG أو WebP). يتم ضغطها تلقائياً إلى WebP وتظهر في أعلى صفحة الأعمال."
            />
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-brand-electric px-4 py-2 text-xs font-semibold text-brand-white hover:bg-brand-orange">
                <Upload className="h-3.5 w-3.5" />
                <span>
                  {busy
                    ? t("Uploading & Compressing...", "جاري الرفع والضغط...")
                    : t("Upload Work Header Image", "رفع صورة صفحة الأعمال")}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={busy}
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) await handleUploadHeaderPhoto(f);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-brand-white">
              {t("Work Header Image URL", "رابط صورة واجهة الأعمال")}
            </label>
            <FieldHelp
              en="Path to the currently active Work page header photo. Updates automatically on upload, or choose an image below."
              ar="مسار الصورة الحالية في أعلى صفحة الأعمال. يتحدث تلقائياً بعد الرفع أو يمكنك اختيار صورة من المكتبة."
            />
            <input
              type="text"
              dir="ltr"
              value={visual.imageUrl}
              onChange={(e) =>
                updateVisual({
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
                en="Click any previously uploaded image to preview it as the Work page header background."
                ar="اضغط على أي صورة مرفوعة مسبقاً لتجربتها في أعلى صفحة الأعمال."
              />
              <div className="flex max-h-24 gap-2 overflow-x-auto pb-1">
                {media.slice(0, 12).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      updateVisual({
                        imageUrl: m.url,
                        highResImageUrl: m.url,
                        mobileImageUrl: m.url,
                      })
                    }
                    className={cn(
                      "relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border transition-all",
                      visual.imageUrl === m.url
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
                    updateVisual({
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
                    updateVisual({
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
              en="Keeps your face properly centered when the screen resizes, especially on mobile portrait view."
              ar="يحافظ على ظهور وجهك بوضوح عند اختلاف مقاسات الشاشة والموبايل."
            />
            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-brand-white/75">
                  {t(`Horizontal X (${visual.focalX}%)`, `الأفقي X (${visual.focalX}%)`)}
                </span>
                <input
                  type="range"
                  min={15}
                  max={85}
                  value={visual.focalX}
                  onChange={(e) =>
                    updateVisual({ focalX: Number(e.target.value) })
                  }
                  className="w-full accent-brand-orange"
                />
              </label>
              <label className="space-y-1">
                <span className="text-brand-white/75">
                  {t(`Vertical Y (${visual.focalY}%)`, `الرأسي Y (${visual.focalY}%)`)}
                </span>
                <input
                  type="range"
                  min={5}
                  max={60}
                  value={visual.focalY}
                  onChange={(e) =>
                    updateVisual({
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
                value={visual.altEn}
                onChange={(e) => updateVisual({ altEn: e.target.value })}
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
                value={visual.altAr}
                onChange={(e) => updateVisual({ altAr: e.target.value })}
                className="w-full rounded-xl border border-brand-white/15 bg-brand-charcoal px-3 py-2 text-xs text-brand-white"
              />
            </label>
          </div>
          <FieldHelp
            en="Describes the Work header image for search engines and screen readers in both languages."
            ar="وصف الصورة لمحركات البحث وقارئات الشاشة باللغتين."
          />
        </div>

        {/* LIVE PREVIEW PANE */}
        <div className="space-y-3 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5 xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold tracking-wider text-brand-sky uppercase">
                {t(
                  "Live Work Header Preview (Clean Header, No Floating Cards)",
                  "معاينة حية لواجهة صفحة الأعمال (بدون كروت عائمة)"
                )}
              </span>
              <p className="text-[11px] text-brand-white/60">
                {t(
                  "Instant preview of your personal-branding header image and the 3 flipping cards section below.",
                  "معاينة فورية لصورتك الشخصية في أعلى صفحة الأعمال والبطاقات الثلاث المتقلبة."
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
                  : "aspect-[9/14] w-[260px]"
              )}
            >
              {visual.imageUrl ? (
                <img
                  src={visual.imageUrl}
                  alt={previewIsRtl ? visual.altAr : visual.altEn}
                  className="h-full w-full object-cover"
                  style={{
                    objectPosition: `${visual.focalX}% ${
                      previewDevice === "mobile"
                        ? visual.mobileFocalY
                        : visual.focalY
                    }%`,
                  }}
                />
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-brand-white/40">
                  {t("No image selected", "لم يتم اختيار صورة")}
                </div>
              )}

              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background: previewIsRtl
                    ? "linear-gradient(270deg, rgba(24,26,33,0.9) 0%, rgba(24,39,107,0.55) 45%, rgba(24,26,33,0.14) 80%)"
                    : "linear-gradient(90deg, rgba(24,26,33,0.9) 0%, rgba(24,39,107,0.55) 45%, rgba(24,26,33,0.14) 80%)",
                }}
              />

              {/* Work Headline Preview */}
              <div className="relative z-10 flex h-full flex-col justify-start p-5 pt-7 md:justify-center">
                <div className="max-w-[55%]">
                  <p className="text-[9px] font-semibold tracking-wider text-brand-sky uppercase">
                    {previewIsRtl ? workCopy.eyebrow.ar : workCopy.eyebrow.en}
                  </p>
                  <p className="font-display-active mt-1.5 text-base leading-tight font-bold text-brand-white sm:text-xl">
                    {previewIsRtl ? workCopy.heading.ar : workCopy.heading.en}
                  </p>
                  <p className="mt-2 line-clamp-3 text-[10px] text-brand-white/75">
                    {previewIsRtl
                      ? workCopy.description.ar
                      : workCopy.description.en}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {visiblePreviewCards.length > 0 && (
            <div className="flex items-center justify-center gap-3 rounded-xl border border-brand-white/10 bg-brand-charcoal/60 p-3">
              <span className="text-[11px] font-semibold text-brand-sky">
                {t("3 Flipping Cards Order:", "ترتيب البطاقات الثلاث المتقلبة:")}
              </span>
              <div className="flex items-center gap-2">
                {visiblePreviewCards.map((fc, i) => (
                  <div
                    key={fc.id}
                    className="relative aspect-[4/5] w-11 overflow-hidden rounded-lg border border-brand-electric/50 bg-brand-charcoal"
                  >
                    <img
                      src={fc.imageUrl}
                      alt={fc.titleEn}
                      className="h-full w-full object-cover object-center"
                    />
                    <span className="absolute top-0.5 left-0.5 rounded bg-brand-charcoal/85 px-1 text-[9px] font-bold text-brand-orange">
                      #{i + 1}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* SECTION 2: FLOATING CARDS PICKER (DESIGNS + PROJECTS + MEDIA, MAX 6, ORDER + VISIBILITY) */}
      <div className="grid gap-6 xl:grid-cols-12">
        <div className="space-y-4 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5 xl:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-brand-sky uppercase">
              <Sparkles className="h-4 w-4 text-brand-orange" />
              <span>
                {t("Pick Designs & Projects", "اختر من التصاميم والمشاريع")}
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
              {floatingCards.length} / {MAX_WORK_FLIP_CARDS}
            </span>
          </div>

          <FieldHelp
            en="Choose up to 3 projects, designs, or artworks to display in the flipping stacked cards on the Work page. When empty, the latest published projects are used automatically."
            ar="اختر حتى ٣ مشاريع أو تصاميم لتظهر في البطاقات الثلاث المتقلبة في صفحة الأعمال. عند تركها فارغة يعرض الموقع آخر المشاريع المنشورة تلقائياً."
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
                  `3 Flipping Cards on Work Page (${floatingCards.length} / ${MAX_WORK_FLIP_CARDS})`,
                  `البطاقات الثلاث المتقلبة في صفحة الأعمال (${floatingCards.length} / ${MAX_WORK_FLIP_CARDS})`
                )}
              </span>
            </div>
          </div>

          <FieldHelp
            en="Drag cards or use arrows to set their flip order (#1 front card, #2, #3 behind it). Toggle the eye button to show or hide any card."
            ar="اسحب البطاقات أو استخدم الأسهم لتحديد ترتيبها (#١ في الأمام، #٢ و #٣ خلفها). اضغط زر العين لإظهار أو إخفاء أي بطاقة."
          />

          {floatingCards.length === 0 ? (
            <div className="rounded-xl border border-dashed border-brand-white/20 p-10 text-center text-xs text-brand-white/60">
              {t(
                "No floating cards chosen yet. Pick designs, projects, or media artworks from the panel beside this one.",
                "لم يتم اختيار كروت عائمة بعد. اختر من التصاميم أو المشاريع أو الصور من القائمة المجاورة."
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

      {/* SECTION 3: COVERFLOW ANIMATION CONTROLS */}
      <div className="rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-brand-sky uppercase">
              <Sliders className="h-4 w-4 text-brand-orange" />
              <span>
                {t(
                  "3-Card Flipping Animation Settings",
                  "إعدادات حركة وتقليب البطاقات الثلاث"
                )}
              </span>
            </div>
            <FieldHelp
              en="Fine-tune how fast the 3 cards flip, how much scrolling triggers each flip, and how long manual swipe/tap pauses auto-flip."
              ar="اضبط سرعة تقليب البطاقات الثلاث، ومسافة التمرير المطلوبة لكل تقليب، ومدة التوقف المؤقت بعد السحب أو الضغط اليدوي."
            />
          </div>
          <button
            type="button"
            onClick={() =>
              updateVisual({
                coverflowAnimation: { ...DEFAULT_COVERFLOW_ANIMATION },
              })
            }
            className="inline-flex items-center gap-1.5 rounded-full border border-brand-white/20 px-3.5 py-1.5 text-[11px] font-semibold text-brand-white hover:border-brand-sky hover:text-brand-sky"
          >
            <RotateCcw className="h-3 w-3" />
            <span>{t("Reset Defaults", "استعادة الافتراضي")}</span>
          </button>
        </div>

        {(() => {
          const anim = {
            ...DEFAULT_COVERFLOW_ANIMATION,
            ...(visual.coverflowAnimation || {}),
          };
          const updateAnim = (patch: Partial<typeof DEFAULT_COVERFLOW_ANIMATION>) =>
            updateVisual({
              coverflowAnimation: { ...anim, ...patch },
            });

          return (
            <div className="grid gap-5 md:grid-cols-3">
              {/* Flip Speed */}
              <div className="space-y-2 rounded-xl border border-brand-white/10 bg-brand-charcoal/70 p-4">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                  <span className="text-brand-white">
                    {t("Flip Speed", "سرعة التقليب")}
                  </span>
                  <span className="rounded-full bg-brand-indigo px-2.5 py-0.5 text-[11px] font-bold text-brand-sky">
                    {anim.flipSpeedMs} ms
                  </span>
                </div>
                <FieldHelp
                  en="Controls how fast the cards slide and rotate into place on flip (250–1500 ms). Default: 700 ms."
                  ar="يتحكم في سرعة حركة البطاقات أثناء الانتقال للمركز (250–1500 مللي ثانية). الافتراضي: 700 مللي ثانية."
                />
                <input
                  type="range"
                  min={250}
                  max={1500}
                  step={50}
                  value={anim.flipSpeedMs}
                  onChange={(e) =>
                    updateAnim({ flipSpeedMs: Number(e.target.value) })
                  }
                  className="w-full accent-brand-orange"
                />
              </div>

              {/* Scroll Distance / Sensitivity */}
              <div className="space-y-2 rounded-xl border border-brand-white/10 bg-brand-charcoal/70 p-4">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                  <span className="text-brand-white">
                    {t("Scroll Distance / Sensitivity", "مسافة / حساسية التمرير")}
                  </span>
                  <span className="rounded-full bg-brand-indigo px-2.5 py-0.5 text-[11px] font-bold text-brand-sky">
                    {anim.scrollDistanceVh} vh
                  </span>
                </div>
                <FieldHelp
                  en="Controls scroll travel across the 3 cards (100–240 vh). Lower value = flips sooner with less scroll. Default: 135 vh."
                  ar="يحدد مسافة التمرير المطلوبة للتقليب بين البطاقات الثلاث (100–240 vh). قيمة أقل = تقليب أسرع بتمرير أقل. الافتراضي: 135 vh."
                />
                <input
                  type="range"
                  min={100}
                  max={240}
                  step={5}
                  value={anim.scrollDistanceVh}
                  onChange={(e) =>
                    updateAnim({ scrollDistanceVh: Number(e.target.value) })
                  }
                  className="w-full accent-brand-orange"
                />
              </div>

              {/* Pause on Touch / Click Cooldown */}
              <div className="space-y-2 rounded-xl border border-brand-white/10 bg-brand-charcoal/70 p-4">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                  <span className="text-brand-white">
                    {t("Pause-on-Touch Cooldown", "مدة التوقف بعد السحب/الضغط")}
                  </span>
                  <span className="rounded-full bg-brand-indigo px-2.5 py-0.5 text-[11px] font-bold text-brand-sky">
                    {anim.pauseCooldownMs} ms
                  </span>
                </div>
                <FieldHelp
                  en="How long scroll flipping pauses after a visitor taps or swipes a card manually (0–3000 ms). Default: 900 ms."
                  ar="المدة التي يتوقف فيها تقليب التمرير مؤقتاً بعد سحب أو ضغط الزائر على البطاقة يدوياً (0–3000 مللي ثانية). الافتراضي: 900 مللي ثانية."
                />
                <input
                  type="range"
                  min={0}
                  max={3000}
                  step={100}
                  value={anim.pauseCooldownMs}
                  onChange={(e) =>
                    updateAnim({ pauseCooldownMs: Number(e.target.value) })
                  }
                  className="w-full accent-brand-orange"
                />
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
