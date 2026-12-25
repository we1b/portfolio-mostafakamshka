"use client";

import { useState } from "react";
import { Eye, EyeOff, GripVertical, Plus, Save, Trash2, Upload } from "lucide-react";
import { FieldHelp, useAdminLang } from "./AdminLangContext";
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
  const { t } = useAdminLang();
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
            {t("Hero & Showcase 3D Stack", "مجموعة البطاقات المتراكبة ثلاثية الأبعاد")}
          </p>
          <h1 className="mt-1 text-2xl font-bold">
            {t(`Stacked Cards (${cards.length})`, `البطاقات المتراكبة (${cards.length})`)}
          </h1>
          <FieldHelp
            en="Curate the interactive stacked cards on the home page (and work/about headers). Recommended image size: 1080×1350 px (4:5 portrait ratio). When empty, published projects are used automatically."
            ar="رتّب البطاقات التفاعلية المتراكبة في الصفحة الرئيسية وصفحتَي الأعمال وعن الاستوديو. مقاس الصورة الموصى به: 1080×1350 بكسل (نسبة طولية 4:5). عند تركها فارغة يستخدم الموقع المشاريع المنشورة تلقائياً."
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={addEmptyCard}
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-electric px-4 py-2 text-xs font-semibold text-brand-white hover:bg-brand-orange"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{t("Add Card", "إضافة بطاقة")}</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onSaveCards(cards)}
            className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-5 py-2 text-xs font-semibold text-brand-white hover:bg-brand-electric disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{t("Save & Publish Stacked Cards", "حفظ ونشر البطاقات")}</span>
          </button>
        </div>
      </div>

      {cards.length === 0 ? (
        <div className="rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-10 text-center text-sm text-brand-white/65">
          {t(
            'No custom stacked cards configured yet. When empty, the site falls back to your published projects automatically. Click "Add Card" to curate custom cards.',
            'لم يتم تخصيص بطاقات متراكبة بعد. عند تركها فارغة يعرض الموقع مشاريعك المنشورة تلقائياً. اضغط "إضافة بطاقة" للتخصيص.'
          )}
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
                  <span>{t(`Card #${idx + 1} (Drag to reorder)`, `بطاقة #${idx + 1} (اسحب للترتيب)`)}</span>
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
                        <Eye className="h-3 w-3" /> {t("Visible", "ظاهرة")}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-brand-white/50">
                        <EyeOff className="h-3 w-3" /> {t("Hidden", "مخفية")}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label={t("Delete card", "حذف البطاقة")}
                    title={t("Delete card", "حذف البطاقة")}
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
                    className="aspect-[4/5] w-20 shrink-0 rounded-xl object-cover object-center"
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
                    placeholder={t("Image URL (/media/...)", "رابط الصورة (/media/...)")}
                    className="w-full rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-brand-white/20 px-3 py-1 text-[11px] font-semibold text-brand-white hover:border-brand-sky">
                    <Upload className="h-3 w-3" />
                    <span>{t("Upload Card Image", "رفع صورة البطاقة")}</span>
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
              <FieldHelp
                en="Cover image displayed inside a 4:5 portrait frame. Recommended size: 1080×1350 px (ratio 4:5) so the full design is visible without distortion."
                ar="الصورة الرئيسية وتظهر داخل إطار بنسبة 4:5. المقاس الموصى به: 1080×1350 بكسل (نسبة 4:5) ليظهر التصميم كاملاً بوضوح بدون شد أو قص زائد."
              />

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
                  placeholder={t("Title (EN)", "العنوان (إنجليزي)")}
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
                  placeholder={t("Title (AR)", "العنوان (عربي)")}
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
                  placeholder={t("Subtitle (EN)", "العنوان الفرعي (إنجليزي)")}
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
                  placeholder={t("Subtitle (AR)", "العنوان الفرعي (عربي)")}
                  className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                />
              </div>
              <FieldHelp
                en="Card title and category subtitle in English and Arabic."
                ar="عنوان البطاقة والوصف الفرعي بالإنجليزية والعربية."
              />

              <div>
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
                  placeholder={t("Link URL (e.g. /work/project-slug or /work)", "رابط البطاقة (مثال: /work/project-slug)")}
                  className="w-full rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                />
                <FieldHelp
                  en="Destination path opened when a visitor clicks this card."
                  ar="الرابط الذي ينتقل إليه الزائر عند الضغط على هذه البطاقة."
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
