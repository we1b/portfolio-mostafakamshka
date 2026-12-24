"use client";

import { useState } from "react";
import { Eye, EyeOff, GripVertical, Plus, Save, Trash2, Upload } from "lucide-react";
import type { CmsStackedCardItem } from "@/types/cms";

export function StackedCardsManagerPanel({
  initialCards,
  busy,
  onUploadSingle,
  onSaveCards,
}: {
  initialCards?: CmsStackedCardItem[];
  busy: boolean;
  onUploadSingle: (
    file: File,
    category: "hero" | "logo" | "project" | "general"
  ) => Promise<string | null>;
  onSaveCards: (cards: CmsStackedCardItem[]) => Promise<void>;
}) {
  const [cards, setCards] = useState<CmsStackedCardItem[]>(
    [...(initialCards || [])].sort((a, b) => a.sortOrder - b.sortOrder)
  );
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const addEmptyCard = () => {
    setCards((prev) => [
      ...prev,
      {
        id: `stack-${Date.now()}`,
        imageUrl: "",
        titleEn: "Featured Project",
        titleAr: "مشروع مختار",
        subtitleEn: "Brand Identity",
        subtitleAr: "هوية بصرية",
        href: "/work",
        visible: true,
        sortOrder: prev.length,
      },
    ]);
  };

  const handleDrop = (targetIdx: number) => {
    if (dragIndex === null || dragIndex === targetIdx) return;
    setCards((prev) => {
      const next = [...prev];
      const [moved] = next.splice(dragIndex, 1);
      next.splice(targetIdx, 0, moved);
      return next.map((c, idx) => ({ ...c, sortOrder: idx }));
    });
    setDragIndex(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
            Hero & Showcase 3D Stack
          </p>
          <h1 className="mt-1 text-2xl font-bold">
            Stacked Cards ({cards.length})
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={addEmptyCard}
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-electric px-4 py-2 text-xs font-semibold text-brand-white hover:bg-brand-orange"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Card</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onSaveCards(cards)}
            className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-5 py-2 text-xs font-semibold text-brand-white hover:bg-brand-electric disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save & Publish Stacked Cards</span>
          </button>
        </div>
      </div>

      {cards.length === 0 ? (
        <div className="rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-10 text-center text-sm text-brand-white/65">
          No custom stacked cards configured yet. When empty, the site falls
          back to your published projects automatically. Click &ldquo;Add
          Card&rdquo; to curate custom cards.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {cards.map((card, idx) => (
            <div
              key={card.id}
              draggable
              onDragStart={() => setDragIndex(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(idx)}
              className="rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5 space-y-3"
            >
              <div className="flex items-center justify-between text-xs text-brand-white/60">
                <span className="inline-flex cursor-grab items-center gap-1.5 font-semibold">
                  <GripVertical className="h-4 w-4 text-brand-sky" />
                  <span>Card #{idx + 1} (Drag to reorder)</span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setCards((prev) =>
                        prev.map((c) =>
                          c.id === card.id ? { ...c, visible: !c.visible } : c
                        )
                      )
                    }
                    className="rounded-full border border-brand-white/15 px-2.5 py-1 text-[11px] font-semibold"
                  >
                    {card.visible ? (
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
                      setCards((prev) =>
                        prev
                          .filter((c) => c.id !== card.id)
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
                {card.imageUrl && (
                  <img
                    src={card.imageUrl}
                    alt={card.titleEn}
                    className="h-20 w-20 shrink-0 rounded-xl object-cover"
                  />
                )}
                <div className="flex-1 space-y-2">
                  <input
                    type="text"
                    value={card.imageUrl}
                    onChange={(e) =>
                      setCards((prev) =>
                        prev.map((c) =>
                          c.id === card.id
                            ? { ...c, imageUrl: e.target.value }
                            : c
                        )
                      )
                    }
                    placeholder="Image URL (/media/...)"
                    className="w-full rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-brand-white/20 px-3 py-1 text-[11px] font-semibold text-brand-white hover:border-brand-sky">
                    <Upload className="h-3 w-3" />
                    <span>Upload Card Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          const url = await onUploadSingle(f, "project");
                          if (url) {
                            setCards((prev) =>
                              prev.map((c) =>
                                c.id === card.id ? { ...c, imageUrl: url } : c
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
                  value={card.titleEn}
                  onChange={(e) =>
                    setCards((prev) =>
                      prev.map((c) =>
                        c.id === card.id ? { ...c, titleEn: e.target.value } : c
                      )
                    )
                  }
                  placeholder="Title (EN)"
                  className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                />
                <input
                  type="text"
                  dir="rtl"
                  value={card.titleAr}
                  onChange={(e) =>
                    setCards((prev) =>
                      prev.map((c) =>
                        c.id === card.id ? { ...c, titleAr: e.target.value } : c
                      )
                    )
                  }
                  placeholder="العنوان (عربي)"
                  className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                />
                <input
                  type="text"
                  value={card.subtitleEn}
                  onChange={(e) =>
                    setCards((prev) =>
                      prev.map((c) =>
                        c.id === card.id
                          ? { ...c, subtitleEn: e.target.value }
                          : c
                      )
                    )
                  }
                  placeholder="Subtitle (EN)"
                  className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                />
                <input
                  type="text"
                  dir="rtl"
                  value={card.subtitleAr}
                  onChange={(e) =>
                    setCards((prev) =>
                      prev.map((c) =>
                        c.id === card.id
                          ? { ...c, subtitleAr: e.target.value }
                          : c
                      )
                    )
                  }
                  placeholder="العنوان الفرعي"
                  className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                />
              </div>

              <input
                type="text"
                value={card.href}
                onChange={(e) =>
                  setCards((prev) =>
                    prev.map((c) =>
                      c.id === card.id ? { ...c, href: e.target.value } : c
                    )
                  )
                }
                placeholder="Link URL (e.g. /work/project-slug or /work)"
                className="w-full rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
