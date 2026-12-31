"use client";

import { useState } from "react";
import { Eye, EyeOff, GripVertical, Save, Trash2, Upload } from "lucide-react";
import { FieldHelp, useAdminLang } from "./AdminLangContext";
import { PosterFanShowcase } from "@/components/work/PosterFanShowcase";
import type {
  CmsDesignItem,
  CmsInteractionConfig,
  CmsShowcaseMotionConfig,
} from "@/types/cms";

export function DesignsManagerPanel({
  initialDesigns,
  initialMotion,
  initialInteractionConfig,
  busy,
  onUploadSingle,
  onSaveDesigns,
}: {
  initialDesigns?: CmsDesignItem[];
  initialMotion?: CmsShowcaseMotionConfig;
  initialInteractionConfig?: CmsInteractionConfig;
  busy: boolean;
  onUploadSingle: (
    file: File,
    category: "hero" | "logo" | "project" | "general"
  ) => Promise<string | null>;
  onSaveDesigns: (
    designs: CmsDesignItem[],
    motion?: CmsShowcaseMotionConfig,
    interactionConfig?: CmsInteractionConfig
  ) => Promise<void>;
}) {
  const { t } = useAdminLang();
  const [items, setItems] = useState<CmsDesignItem[]>(
    [...(initialDesigns || [])].sort((a, b) => a.sortOrder - b.sortOrder)
  );
  const [posterCycleMs, setPosterCycleMs] = useState<number>(
    initialMotion?.posterCycleMs ?? 3400
  );
  const [posterFanDurationMs, setPosterFanDurationMs] = useState<number>(
    initialMotion?.posterFanDurationMs ?? 750
  );
  const [interactionCfg, setInteractionCfg] = useState<CmsInteractionConfig>({
    enabled: initialInteractionConfig?.enabled ?? false,
    provider: initialInteractionConfig?.provider ?? "firebase",
    endpointUrl: initialInteractionConfig?.endpointUrl ?? "",
    firebaseProjectId: initialInteractionConfig?.firebaseProjectId ?? "",
    firebaseApiKey: initialInteractionConfig?.firebaseApiKey ?? "",
    botProtectionEnabled: initialInteractionConfig?.botProtectionEnabled ?? true,
    cooldownSeconds: initialInteractionConfig?.cooldownSeconds ?? 10,
  });
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const handleUploadMany = async (files: FileList) => {
    const added: CmsDesignItem[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const url = await onUploadSingle(file, "general");
      if (url) {
        const baseName = file.name.replace(/\.[^/.]+$/, "");
        added.push({
          id: `design-${Date.now()}-${i}`,
          imageUrl: url,
          titleEn: baseName,
          titleAr: baseName,
          categoryEn: "Visual Design",
          categoryAr: "تصميم بصري",
          visible: true,
          sortOrder: items.length + added.length,
          createdAt: new Date().toISOString(),
        });
      }
    }
    if (added.length > 0) {
      setItems((prev) =>
        [...prev, ...added].map((d, idx) => ({ ...d, sortOrder: idx }))
      );
    }
  };

  const handleDrop = (targetIdx: number) => {
    if (dragIndex === null || dragIndex === targetIdx) return;
    setItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(dragIndex, 1);
      next.splice(targetIdx, 0, moved);
      return next.map((d, idx) => ({ ...d, sortOrder: idx }));
    });
    setDragIndex(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
            {t("Masonry Artworks Gallery", "معرض الأعمال البصرية")}
          </p>
          <h1 className="mt-1 text-2xl font-bold">
            {t(`Designs Gallery (${items.length})`, `معرض التصاميم (${items.length})`)}
          </h1>
          <FieldHelp
            en="Upload standalone posters or visual designs, drag cards to reorder, and toggle visibility before publishing."
            ar="ارفع التصاميم المستقلة، واسحب البطاقات لإعادة الترتيب، وتحكم في الظهور قبل النشر."
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-brand-electric px-4 py-2 text-xs font-semibold text-brand-white hover:bg-brand-orange">
            <Upload className="h-3.5 w-3.5" />
            <span>{t("Upload Designs", "رفع تصاميم")}</span>
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={async (e) => {
                if (e.target.files?.length) {
                  await handleUploadMany(e.target.files);
                  e.target.value = "";
                }
              }}
            />
          </label>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              onSaveDesigns(
                items,
                {
                  posterCycleMs,
                  posterFanDurationMs,
                  servicesHoverMs: initialMotion?.servicesHoverMs ?? 420,
                },
                interactionCfg
              )
            }
            className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-5 py-2 text-xs font-semibold text-brand-white hover:bg-brand-electric disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{t("Save & Publish Designs", "حفظ ونشر التصاميم")}</span>
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-10 text-center text-sm text-brand-white/65">
          {t(
            'No handmade designs uploaded yet. Click "Upload Designs" to add portrait or landscape artworks.',
            'لم يتم رفع أي تصاميم بعد. اضغط على "رفع تصاميم" لإضافة أعمال رأسية أو أفقية.'
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, idx) => (
            <div
              key={item.id}
              draggable
              onDragStart={() => setDragIndex(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(idx)}
              className="flex flex-col justify-between rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-4 space-y-3"
            >
              <div className="flex items-center justify-between text-xs text-brand-white/60">
                <span className="inline-flex cursor-grab items-center gap-1.5 font-semibold">
                  <GripVertical className="h-4 w-4 text-brand-sky" />
                  <span>{t(`#${idx + 1} (Drag to reorder)`, `#${idx + 1} (اسحب للترتيب)`)}</span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setItems((prev) =>
                        prev.map((d) =>
                          d.id === item.id ? { ...d, visible: !d.visible } : d
                        )
                      )
                    }
                    className="rounded-full border border-brand-white/15 px-2.5 py-1 text-[11px] font-semibold hover:border-brand-sky"
                  >
                    {item.visible ? (
                      <span className="inline-flex items-center gap-1 text-brand-sky">
                        <Eye className="h-3 w-3" /> {t("Visible", "ظاهر")}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-brand-white/50">
                        <EyeOff className="h-3 w-3" /> {t("Hidden", "مخفي")}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label={t("Delete design", "حذف التصميم")}
                    title={t("Delete design", "حذف التصميم")}
                    onClick={() =>
                      setItems((prev) =>
                        prev
                          .filter((d) => d.id !== item.id)
                          .map((d, i) => ({ ...d, sortOrder: i }))
                      )
                    }
                    className="rounded-full border border-brand-orange/40 p-1.5 text-brand-orange hover:bg-brand-orange/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="overflow-hidden rounded-xl bg-brand-charcoal">
                <img
                  src={item.imageUrl}
                  alt={item.titleEn}
                  className="max-h-52 w-full object-contain"
                />
              </div>

              <div className="grid gap-2">
                <div>
                  <input
                    type="text"
                    value={item.titleEn}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((d) =>
                          d.id === item.id ? { ...d, titleEn: e.target.value } : d
                        )
                      )
                    }
                    placeholder={t("Title (English)", "العنوان (بالإنجليزية)")}
                    className="w-full rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                  />
                  <FieldHelp
                    en="Artwork title shown on the English site."
                    ar="عنوان التصميم الذي يظهر في النسخة الإنجليزية."
                  />
                </div>
                <div>
                  <input
                    type="text"
                    dir="rtl"
                    value={item.titleAr}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((d) =>
                          d.id === item.id ? { ...d, titleAr: e.target.value } : d
                        )
                      )
                    }
                    placeholder={t("Title (Arabic)", "العنوان (بالعربية)")}
                    className="w-full rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                  />
                  <FieldHelp
                    en="Artwork title shown on the Arabic site."
                    ar="عنوان التصميم الذي يظهر في النسخة العربية."
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <input
                      type="text"
                      value={item.categoryEn}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((d) =>
                            d.id === item.id
                              ? { ...d, categoryEn: e.target.value }
                              : d
                          )
                        )
                      }
                      placeholder={t("Category (EN)", "التصنيف (إنجليزي)")}
                      className="w-full rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                    />
                  </div>
                  <div>
                    <input
                      type="text"
                      dir="rtl"
                      value={item.categoryAr}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((d) =>
                            d.id === item.id
                              ? { ...d, categoryAr: e.target.value }
                              : d
                          )
                        )
                      }
                      placeholder={t("Category (AR)", "التصنيف (عربي)")}
                      className="w-full rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                    />
                  </div>
                </div>
                <FieldHelp
                  en="Category badge displayed under the artwork in both languages."
                  ar="اسم التصنيف الذي يظهر أسفل التصميم باللغتين."
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Real Shared Interactions & Bot Protection */}
      <div className="space-y-4 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-wider text-brand-sky uppercase">
              {t(
                "Real Shared Interactions & Bot Protection",
                "التفاعل الحقيقي المشترك والحماية من السبام"
              )}
            </p>
            <FieldHelp
              en="Deploy scripts/google-apps-script/design-interactions.gs to share real Likes & Views across all visitors."
              ar="ارفع scripts/google-apps-script/design-interactions.gs عشان عداد اللايكات والمشاهدات يكون حقيقي ومشترك بين كل الزوار."
            />
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={interactionCfg.enabled}
              onChange={(e) =>
                setInteractionCfg((p) => ({ ...p, enabled: e.target.checked }))
              }
              className="h-4 w-4 accent-brand-orange"
            />
            <span>{t("Enable Shared Counts", "تفعيل العداد المشترك")}</span>
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            dir="ltr"
            value={interactionCfg.firebaseProjectId || ""}
            onChange={(e) =>
              setInteractionCfg((p) => ({
                ...p,
                provider: "firebase",
                firebaseProjectId: e.target.value,
              }))
            }
            placeholder="Firebase Project ID (e.g. mustafa-studio-123)"
            className="w-full rounded-xl border border-brand-white/15 bg-brand-charcoal px-3.5 py-2 text-xs text-brand-white"
          />
          <input
            type="text"
            dir="ltr"
            value={interactionCfg.firebaseApiKey || ""}
            onChange={(e) =>
              setInteractionCfg((p) => ({
                ...p,
                provider: "firebase",
                firebaseApiKey: e.target.value,
              }))
            }
            placeholder="Firebase Web API Key (public AIza...)"
            className="w-full rounded-xl border border-brand-white/15 bg-brand-charcoal px-3.5 py-2 text-xs text-brand-white"
          />
        </div>

        <input
          type="url"
          dir="ltr"
          value={interactionCfg.endpointUrl}
          onChange={(e) =>
            setInteractionCfg((p) => ({ ...p, endpointUrl: e.target.value }))
          }
          placeholder="Fallback Apps Script URL (https://script.google.com/macros/s/.../exec)"
          className="w-full rounded-xl border border-brand-white/15 bg-brand-charcoal px-3.5 py-2 text-xs text-brand-white"
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-brand-white/85">
            <input
              type="checkbox"
              checked={interactionCfg.botProtectionEnabled}
              onChange={(e) =>
                setInteractionCfg((p) => ({
                  ...p,
                  botProtectionEnabled: e.target.checked,
                }))
              }
              className="h-4 w-4 accent-brand-orange"
            />
            <span>
              {t(
                "Bot & Spam Protection (honeypot + cooldown)",
                "الحماية من البوتات والسبام (تأخير ومنع تكرار)"
              )}
            </span>
          </label>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-brand-sky">
                {t("Anti-Spam Cooldown", "فترة الانتظار بين الضغطات")}
              </span>
              <span className="font-mono text-brand-white">
                {interactionCfg.cooldownSeconds}s
              </span>
            </div>
            <input
              type="range"
              min={2}
              max={60}
              step={2}
              value={interactionCfg.cooldownSeconds}
              onChange={(e) =>
                setInteractionCfg((p) => ({
                  ...p,
                  cooldownSeconds: Number(e.target.value),
                }))
              }
              className="w-full accent-brand-electric"
            />
          </div>
        </div>
      </div>

      {/* Poster Fan Speed Controls */}
      <div className="grid gap-4 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-brand-sky">
              {t("Switch Speed (Cycle)", "سرعة تبديل البوسترات")}
            </span>
            <span className="font-mono text-brand-white">
              {(posterCycleMs / 1000).toFixed(1)}s
            </span>
          </div>
          <input
            type="range"
            min={1600}
            max={7000}
            step={200}
            value={posterCycleMs}
            onChange={(e) => setPosterCycleMs(Number(e.target.value))}
            className="w-full accent-brand-orange"
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-brand-sky">
              {t("Fan Motion Duration", "نعومة حركة التفتح والتجمع")}
            </span>
            <span className="font-mono text-brand-white">
              {posterFanDurationMs}ms
            </span>
          </div>
          <input
            type="range"
            min={350}
            max={1300}
            step={50}
            value={posterFanDurationMs}
            onChange={(e) => setPosterFanDurationMs(Number(e.target.value))}
            className="w-full accent-brand-electric"
          />
        </div>
      </div>

      {items.some((d) => d.visible && d.imageUrl) && (
        <div className="space-y-3">
          <p className="text-xs font-bold tracking-wider text-brand-sky uppercase">
            {t(
              "Live Poster Stack Preview (Before Saving)",
              "معاينة حية لمعرض البوسترات قبل الحفظ"
            )}
          </p>
          <PosterFanShowcase
            designs={items}
            locale="en"
            motionConfig={{ posterCycleMs, posterFanDurationMs }}
            isAdminPreview
          />
        </div>
      )}

      {items.some((d) => d.visible && d.imageUrl) && (
        <div className="space-y-3 rounded-2xl border border-brand-electric/35 bg-brand-charcoal p-5">
          <p className="text-xs font-bold tracking-wider text-brand-sky uppercase">
            Live Pinterest Preview (Before Saving)
          </p>
          <div className="columns-2 gap-3 space-y-3 sm:columns-4">
            {items
              .filter((d) => d.visible && d.imageUrl)
              .map((d) => (
                <div
                  key={`preview-${d.id}`}
                  className="break-inside-avoid overflow-hidden rounded-xl border border-brand-white/12 bg-brand-white/[0.03]"
                >
                  <img
                    src={d.imageUrl}
                    alt={d.titleEn}
                    className="h-auto w-full object-cover"
                  />
                  <div className="p-2.5">
                    <p className="text-[10px] font-semibold text-brand-sky uppercase">
                      {d.categoryEn}
                    </p>
                    <p className="text-xs font-bold text-brand-white">
                      {d.titleEn}
                    </p>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
