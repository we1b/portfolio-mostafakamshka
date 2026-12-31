"use client";

import { useState } from "react";
import { Eye, EyeOff, GripVertical, Plus, Save, Trash2, Upload } from "lucide-react";
import { ServicesTiltedCardsSection } from "@/components/services/ServicesTiltedCardsSection";
import { BrandFoldersSection } from "@/components/home/BrandFoldersSection";
import { FOLDER_COLOR_OPTIONS } from "@/components/folders/FileCabinetFolderSheet";
import type {
  CmsCategory,
  CmsFolderColor,
  CmsShowcaseMotionConfig,
} from "@/types/cms";

export function ServicesCardsManagerPanel({
  initialCategories,
  initialMotion,
  busy,
  onUploadSingle,
  onSave,
}: {
  initialCategories: CmsCategory[];
  initialMotion?: CmsShowcaseMotionConfig;
  busy: boolean;
  onUploadSingle: (
    file: File,
    category: "hero" | "logo" | "project" | "general"
  ) => Promise<string | null>;
  onSave: (
    categories: CmsCategory[],
    motion: CmsShowcaseMotionConfig
  ) => Promise<void>;
}) {
  const [items, setItems] = useState<CmsCategory[]>(
    [...(initialCategories || [])].sort((a, b) => a.sortOrder - b.sortOrder)
  );
  const [hoverMs, setHoverMs] = useState<number>(
    initialMotion?.servicesHoverMs ?? 420
  );
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const addCategory = () => {
    const id = `cat-${Date.now()}`;
    setItems((prev) => [
      ...prev,
      {
        id,
        slug: `category-${prev.length + 1}`,
        nameEn: "New Service",
        nameAr: "خدمة جديدة",
        coverImageUrl: "",
        visible: true,
        sortOrder: prev.length,
      },
    ]);
  };

  const handleDrop = (targetIdx: number) => {
    if (dragIndex === null || dragIndex === targetIdx) return;
    setItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(dragIndex, 1);
      next.splice(targetIdx, 0, moved);
      return next.map((c, idx) => ({ ...c, sortOrder: idx }));
    });
    setDragIndex(null);
  };

  const handleSaveAll = () => {
    onSave(items, {
      posterCycleMs: initialMotion?.posterCycleMs ?? 3400,
      posterFanDurationMs: initialMotion?.posterFanDurationMs ?? 750,
      servicesHoverMs: hoverMs,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
            Tilted Category Cards (Home & About)
          </p>
          <h1 className="mt-1 text-2xl font-bold">
            Services & Category Cards ({items.length})
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={addCategory}
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-electric px-4 py-2 text-xs font-semibold text-brand-white hover:bg-brand-orange"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Category</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleSaveAll}
            className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-5 py-2 text-xs font-semibold text-brand-white hover:bg-brand-electric disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save & Publish Services Cards</span>
          </button>
        </div>
      </div>

      {/* Hover Speed Control */}
      <div className="rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5 space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="text-brand-sky uppercase">
            Card Rise & Straighten Speed
          </span>
          <span className="font-mono text-brand-white">{hoverMs} ms</span>
        </div>
        <input
          type="range"
          min={200}
          max={900}
          step={20}
          value={hoverMs}
          onChange={(e) => setHoverMs(Number(e.target.value))}
          className="w-full accent-brand-orange"
        />
      </div>

      {/* Live Interactive Preview Before Saving */}
      <div className="space-y-4">
        <p className="text-xs font-bold tracking-wider text-brand-sky uppercase">
          Live Home Stacked Folders Preview (Click Any Tab to Bring Forward)
        </p>
        <BrandFoldersSection
          categories={items}
          locale="en"
          eyebrow="Creative Disciplines"
          heading="Stacked Folders Preview"
          isAdminPreview
        />

        <p className="pt-2 text-xs font-bold tracking-wider text-brand-sky uppercase">
          Live About Tilted Cards Preview (Hover Cards to Test)
        </p>
        <ServicesTiltedCardsSection
          categories={items}
          locale="en"
          hoverDurationMs={hoverMs}
          isAdminPreview
        />
      </div>

      {/* Category Cards Editor */}
      <div className="grid gap-4 md:grid-cols-2">
        {items.map((cat, idx) => (
          <div
            key={cat.id}
            draggable
            onDragStart={() => setDragIndex(idx)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => handleDrop(idx)}
            className="space-y-3 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5"
          >
            <div className="flex items-center justify-between text-xs text-brand-white/60">
              <span className="inline-flex cursor-grab items-center gap-1.5 font-semibold">
                <GripVertical className="h-4 w-4 text-brand-sky" />
                <span>#{idx + 1} (Drag to reorder)</span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setItems((prev) =>
                      prev.map((c) =>
                        c.id === cat.id ? { ...c, visible: !c.visible } : c
                      )
                    )
                  }
                  className="rounded-full border border-brand-white/15 px-2.5 py-1 text-[11px] font-semibold"
                >
                  {cat.visible ? (
                    <span className="inline-flex items-center gap-1 text-brand-sky">
                      <Eye className="h-3 w-3" /> Visible
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-brand-white/50">
                      <EyeOff className="h-3 w-3" /> Hidden
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setItems((prev) =>
                      prev
                        .filter((c) => c.id !== cat.id)
                        .map((c, i) => ({ ...c, sortOrder: i }))
                    )
                  }
                  className="rounded-full border border-brand-orange/40 p-1.5 text-brand-orange hover:bg-brand-orange/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {cat.coverImageUrl && (
                <img
                  src={cat.coverImageUrl}
                  alt={cat.nameEn}
                  className="h-16 w-16 shrink-0 rounded-xl object-cover"
                />
              )}
              <div className="flex-1 space-y-2">
                <input
                  type="text"
                  value={cat.coverImageUrl || ""}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((c) =>
                        c.id === cat.id
                          ? { ...c, coverImageUrl: e.target.value }
                          : c
                      )
                    )
                  }
                  placeholder="Category Cover URL (optional)"
                  className="w-full rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-brand-white/20 px-3 py-1 text-[11px] font-semibold text-brand-white hover:border-brand-sky">
                  <Upload className="h-3 w-3" />
                  <span>Upload Cover</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        const url = await onUploadSingle(f, "general");
                        if (url) {
                          setItems((prev) =>
                            prev.map((c) =>
                              c.id === cat.id ? { ...c, coverImageUrl: url } : c
                            )
                          );
                        }
                      }
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={cat.nameEn}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((c) =>
                      c.id === cat.id ? { ...c, nameEn: e.target.value } : c
                    )
                  )
                }
                placeholder="Category Name (EN)"
                className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
              />
              <input
                type="text"
                dir="rtl"
                value={cat.nameAr}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((c) =>
                      c.id === cat.id ? { ...c, nameAr: e.target.value } : c
                    )
                  )
                }
                placeholder="اسم القسم (عربي)"
                className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                dir="ltr"
                value={cat.slug}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((c) =>
                      c.id === cat.id ? { ...c, slug: e.target.value } : c
                    )
                  )
                }
                placeholder="slug (e.g. brand-identity)"
                className="flex-1 rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white/80"
              />
              <select
                value={cat.folderColor || ""}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((c) =>
                      c.id === cat.id
                        ? {
                            ...c,
                            folderColor: (e.target.value || undefined) as
                              | CmsFolderColor
                              | undefined,
                          }
                        : c
                    )
                  )
                }
                className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-2.5 py-1.5 text-xs font-semibold text-brand-white"
              >
                <option value="">Auto Brand Color</option>
                {FOLDER_COLOR_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.labelEn}
                  </option>
                ))}
              </select>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
