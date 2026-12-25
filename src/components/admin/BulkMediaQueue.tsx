"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  GripVertical,
  Save,
  Trash2,
  Upload,
  XCircle,
} from "lucide-react";
import { FieldHelp, useAdminLang } from "./AdminLangContext";
import { cn } from "@/lib/utils";
import type { CmsMediaCategory } from "@/types/cms";

export const HUGE_FILE_WARN_BYTES = 5 * 1024 * 1024; // 5 MB

export interface StagedMediaItem {
  id: string;
  file: File;
  previewUrl: string;
  title: string;
  category: CmsMediaCategory;
  status: "ready" | "uploading" | "done" | "error";
  error?: string;
}

export interface BulkCommitResult {
  succeeded: number;
  failedIds: string[];
  errors: Record<string, string>;
}

export function BulkMediaQueue({
  busy,
  onCommitBatch,
  defaultCategory = "general",
}: {
  busy: boolean;
  defaultCategory?: CmsMediaCategory;
  onCommitBatch: (
    items: StagedMediaItem[],
    isDraftOnly: boolean,
    onProgress: (index: number, total: number, filename: string) => void
  ) => Promise<BulkCommitResult>;
}) {
  const { t } = useAdminLang();
  const [queue, setQueue] = useState<StagedMediaItem[]>([]);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [progress, setProgress] = useState<{
    done: number;
    total: number;
    label: string;
  } | null>(null);
  const [lastSummary, setLastSummary] = useState<string | null>(null);

  const addFiles = (files: FileList | File[]) => {
    const incoming: StagedMediaItem[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith("image/")) continue;
      const baseTitle = file.name.replace(/\.[^/.]+$/, "");
      incoming.push({
        id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        title: baseTitle,
        category: defaultCategory,
        status: "ready",
      });
    }
    if (incoming.length > 0) {
      setQueue((prev) => [...prev, ...incoming]);
      setLastSummary(null);
    }
  };

  const removeItem = (id: string) => {
    setQueue((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const handleDropReorder = (targetIdx: number) => {
    if (dragIndex === null || dragIndex === targetIdx) return;
    setQueue((prev) => {
      const next = [...prev];
      const [moved] = next.splice(dragIndex, 1);
      next.splice(targetIdx, 0, moved);
      return next;
    });
    setDragIndex(null);
  };

  const runBatch = async (isDraftOnly: boolean) => {
    const readyItems = queue.filter((i) => i.status !== "done");
    if (readyItems.length === 0) return;

    setLastSummary(null);
    setProgress({ done: 0, total: readyItems.length, label: readyItems[0].file.name });

    const res = await onCommitBatch(
      readyItems,
      isDraftOnly,
      (index, total, filename) => {
        setProgress({ done: index, total, label: filename });
        setQueue((prev) =>
          prev.map((q) =>
            q.file.name === filename && q.status !== "done"
              ? { ...q, status: "uploading" }
              : q
          )
        );
      }
    );

    const failedSet = new Set(res.failedIds);
    setQueue((prev) => {
      const next: StagedMediaItem[] = [];
      for (const item of prev) {
        if (failedSet.has(item.id)) {
          next.push({
            ...item,
            status: "error",
            error: res.errors[item.id] || t("Upload failed", "فشل الرفع"),
          });
        } else {
          URL.revokeObjectURL(item.previewUrl);
        }
      }
      return next;
    });

    setProgress(null);
    if (res.failedIds.length > 0) {
      setLastSummary(
        t(
          `Uploaded ${res.succeeded} file(s). ${res.failedIds.length} failed and remain in the queue for retry.`,
          `تم رفع ${res.succeeded} ملف. فشل ${res.failedIds.length} ملف وبقيت في القائمة لإعادة المحاولة.`
        )
      );
    } else {
      setLastSummary(
        isDraftOnly
          ? t(
              `Saved ${res.succeeded} file(s) as Draft (no live site rebuild).`,
              `تم حفظ ${res.succeeded} ملف كمسودة (بدون إعادة بناء الموقع).`
            )
          : t(
              `Published ${res.succeeded} file(s)! Site build triggered (~2–4 min).`,
              `تم نشر ${res.succeeded} ملف! بدأ بناء الموقع (حوالي ٢–٤ دقائق).`
            )
      );
    }
  };

  return (
    <div className="space-y-4 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-brand-sky">
            {t(
              `Bulk Upload Queue (${queue.length} staged)`,
              `قائمة الرفع الجماعي (${queue.length} صورة جاهزة)`
            )}
          </h2>
          <FieldHelp
            en="Select or drop multiple images, logos, or covers. Preview, drag to reorder, and remove locally — then Save Draft or Publish ONCE."
            ar="اختر أو اسحب أي عدد من الصور أو اللوجوهات أو الأغلفة. عاينها ورتبها بالسحب أو احذف منها محلياً، ثم اضغط حفظ كمسودة أو نشر مرة واحدة."
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-brand-electric px-4 py-2 text-xs font-semibold text-brand-white hover:bg-brand-orange">
            <Upload className="h-3.5 w-3.5" />
            <span>{t("Select Multiple Images", "اختر عدة صور")}</span>
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.length) {
                  addFiles(e.target.files);
                  e.target.value = "";
                }
              }}
            />
          </label>
        </div>
      </div>

      {/* Drop Zone */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files);
        }}
        className="rounded-xl border border-dashed border-brand-white/25 bg-brand-charcoal/50 px-4 py-6 text-center text-xs text-brand-white/65"
      >
        {t(
          "Drag & drop images here (any number). Large files over 5 MB are compressed automatically to WebP.",
          "اسحب وأفلت الصور هنا (أي عدد). الصور الكبيرة فوق ٥ ميجا يتم ضغطها تلقائياً إلى WebP."
        )}
      </div>

      {progress && (
        <div className="space-y-1.5 rounded-xl border border-brand-electric/50 bg-brand-indigo/40 p-3">
          <div className="flex items-center justify-between text-xs font-semibold text-brand-sky">
            <span>
              {t(
                `Compressing & uploading ${progress.done} / ${progress.total}: ${progress.label}`,
                `جاري الضغط والرفع ${progress.done} / ${progress.total}: ${progress.label}`
              )}
            </span>
            <span>
              {Math.round((progress.done / Math.max(1, progress.total)) * 100)}%
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-brand-charcoal">
            <div
              className="h-full bg-brand-orange transition-all duration-200"
              style={{
                width: `${Math.round(
                  (progress.done / Math.max(1, progress.total)) * 100
                )}%`,
              }}
            />
          </div>
        </div>
      )}

      {lastSummary && (
        <p className="rounded-xl border border-brand-white/15 bg-brand-charcoal/80 px-4 py-2.5 text-xs text-brand-white">
          {lastSummary}
        </p>
      )}

      {queue.length > 0 && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {queue.map((item, idx) => {
              const isHuge = item.file.size > HUGE_FILE_WARN_BYTES;
              const sizeMb = (item.file.size / (1024 * 1024)).toFixed(1);
              return (
                <div
                  key={item.id}
                  draggable
                  onDragStart={() => setDragIndex(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropReorder(idx)}
                  className={cn(
                    "space-y-2 rounded-xl border p-3 text-xs",
                    item.status === "error"
                      ? "border-brand-orange bg-brand-orange/10"
                      : "border-brand-white/12 bg-brand-charcoal/70"
                  )}
                >
                  <div className="flex items-center justify-between text-brand-white/65">
                    <span className="inline-flex cursor-grab items-center gap-1 font-semibold">
                      <GripVertical className="h-3.5 w-3.5 text-brand-sky" />
                      <span>#{idx + 1}</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      {item.status === "done" && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-brand-sky" />
                      )}
                      {item.status === "error" && (
                        <XCircle className="h-3.5 w-3.5 text-brand-orange" />
                      )}
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        aria-label={t("Remove image", "إزالة الصورة")}
                        className="rounded-full p-1 text-brand-white/65 hover:text-brand-orange"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <img
                    src={item.previewUrl}
                    alt={item.title}
                    className="aspect-[16/10] w-full rounded-lg object-cover"
                  />

                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) =>
                      setQueue((prev) =>
                        prev.map((q) =>
                          q.id === item.id ? { ...q, title: e.target.value } : q
                        )
                      )
                    }
                    className="w-full rounded-lg border border-brand-white/15 bg-brand-charcoal px-2.5 py-1 text-[11px] text-brand-white"
                  />

                  <div className="flex items-center justify-between gap-2">
                    <select
                      value={item.category}
                      onChange={(e) =>
                        setQueue((prev) =>
                          prev.map((q) =>
                            q.id === item.id
                              ? {
                                  ...q,
                                  category: e.target.value as CmsMediaCategory,
                                }
                              : q
                          )
                        )
                      }
                      className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-2 py-1 text-[10px] text-brand-white"
                    >
                      <option value="general">{t("Design / General", "تصميم / عام")}</option>
                      <option value="project">{t("Project Cover", "غلاف مشروع")}</option>
                      <option value="logo">{t("Logo / Icon", "لوجو / أيقونة")}</option>
                      <option value="hero">{t("Hero", "الهيرو")}</option>
                    </select>
                    <span className="text-[10px] text-brand-white/55">
                      {sizeMb} MB
                    </span>
                  </div>

                  {isHuge && (
                    <div className="flex items-center gap-1.5 text-[10px] font-semibold text-brand-orange">
                      <AlertTriangle className="h-3 w-3 shrink-0" />
                      <span>
                        {t(
                          "Huge file — will be compressed automatically",
                          "حجم كبير — سيتم ضغطها تلقائياً"
                        )}
                      </span>
                    </div>
                  )}

                  {item.error && (
                    <p className="text-[10px] text-brand-orange">{item.error}</p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={busy || Boolean(progress)}
              onClick={() => runBatch(true)}
              className="inline-flex items-center gap-2 rounded-full border border-brand-white/25 px-5 py-2.5 text-xs font-semibold text-brand-white hover:border-brand-sky disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              <span>
                {t(
                  `Save All as Draft (${queue.length}) — no rebuild`,
                  `حفظ الكل كمسودة (${queue.length}) — بدون نشر`
                )}
              </span>
            </button>
            <button
              type="button"
              disabled={busy || Boolean(progress)}
              onClick={() => runBatch(false)}
              className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-5 py-2.5 text-xs font-semibold text-brand-white hover:bg-brand-electric disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>
                {t(
                  `Upload & Publish Once (${queue.length}) — ~2–4 min`,
                  `رفع ونشر مرة واحدة (${queue.length}) — حوالي ٢–٤ دقائق`
                )}
              </span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
