"use client";

import { useState } from "react";
import { Eye, EyeOff, GripVertical, Save, Trash2, Upload } from "lucide-react";
import type { CmsDesignItem } from "@/types/cms";

export function DesignsManagerPanel({
  initialDesigns,
  busy,
  onUploadSingle,
  onSaveDesigns,
}: {
  initialDesigns?: CmsDesignItem[];
  busy: boolean;
  onUploadSingle: (
    file: File,
    category: "hero" | "logo" | "project" | "general"
  ) => Promise<string | null>;
  onSaveDesigns: (designs: CmsDesignItem[]) => Promise<void>;
}) {
  const [items, setItems] = useState<CmsDesignItem[]>(
    [...(initialDesigns || [])].sort((a, b) => a.sortOrder - b.sortOrder)
  );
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
            Pinterest Masonry Gallery
          </p>
          <h1 className="mt-1 text-2xl font-bold">
            Designs Gallery ({items.length})
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-brand-electric px-4 py-2 text-xs font-semibold text-brand-white hover:bg-brand-orange">
            <Upload className="h-3.5 w-3.5" />
            <span>Upload Designs</span>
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
            onClick={() => onSaveDesigns(items)}
            className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-5 py-2 text-xs font-semibold text-brand-white hover:bg-brand-electric disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save & Publish Designs</span>
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-10 text-center text-sm text-brand-white/65">
          No handmade designs uploaded yet. Click &ldquo;Upload Designs&rdquo;
          to add portrait or landscape artworks.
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
                  <span>#{idx + 1} (Drag to reorder)</span>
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
                  placeholder="Title (EN)"
                  className="w-full rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                />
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
                  placeholder="العنوان (عربي)"
                  className="w-full rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                />
                <div className="grid grid-cols-2 gap-2">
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
                    placeholder="Category (EN)"
                    className="w-full rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                  />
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
                    placeholder="التصنيف"
                    className="w-full rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
