"use client";

import { useState } from "react";
import { Eye, EyeOff, GripVertical, Plus, Save, Trash2, Upload } from "lucide-react";
import type { CmsCaseStudyEntry } from "@/types/cms";

export function CaseStudiesManagerPanel({
  initialCaseStudies,
  busy,
  onUploadSingle,
  onSaveCaseStudies,
}: {
  initialCaseStudies?: CmsCaseStudyEntry[];
  busy: boolean;
  onUploadSingle: (
    file: File,
    category: "hero" | "logo" | "project" | "general"
  ) => Promise<string | null>;
  onSaveCaseStudies: (items: CmsCaseStudyEntry[]) => Promise<void>;
}) {
  const [items, setItems] = useState<CmsCaseStudyEntry[]>(
    [...(initialCaseStudies || [])].sort((a, b) => a.sortOrder - b.sortOrder)
  );
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const addEntry = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `cs-${Date.now()}`,
        titleEn: "New Case Study",
        titleAr: "دراسة حالة جديدة",
        categoryEn: "Brand Identity",
        categoryAr: "هوية بصرية",
        coverImageUrl: "",
        problemEn: "",
        problemAr: "",
        thinkingEn: "",
        thinkingAr: "",
        solutionEn: "",
        solutionAr: "",
        resultEn: "",
        resultAr: "",
        projectSlug: "",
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
            Case Study Page (دراسة حالة)
          </p>
          <h1 className="mt-1 text-2xl font-bold">
            Case Studies ({items.length})
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={addEntry}
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-electric px-4 py-2 text-xs font-semibold text-brand-white hover:bg-brand-orange"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Case Study</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onSaveCaseStudies(items)}
            className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-5 py-2 text-xs font-semibold text-brand-white hover:bg-brand-electric disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save & Publish Case Studies</span>
          </button>
        </div>
      </div>

      {/* Live Preview Before Saving */}
      {items.some((c) => c.visible) && (
        <div className="space-y-3 rounded-2xl border border-brand-electric/35 bg-brand-charcoal p-5">
          <p className="text-xs font-bold tracking-wider text-brand-sky uppercase">
            Live Case Study Page Preview (Before Saving)
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            {items
              .filter((c) => c.visible)
              .map((cs) => (
                <div
                  key={`prev-${cs.id}`}
                  className="overflow-hidden rounded-2xl border border-brand-white/15 bg-brand-white/[0.03] p-4 space-y-2"
                >
                  {cs.coverImageUrl && (
                    <img
                      src={cs.coverImageUrl}
                      alt={cs.titleEn}
                      className="aspect-[16/9] w-full rounded-xl object-cover"
                    />
                  )}
                  <p className="text-[10px] font-bold text-brand-sky uppercase">
                    {cs.categoryEn}
                  </p>
                  <p className="text-base font-bold text-brand-white">
                    {cs.titleEn}
                  </p>
                  <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] text-brand-white/70">
                    <div>
                      <strong className="text-brand-orange">Problem:</strong>{" "}
                      {cs.problemEn || "—"}
                    </div>
                    <div>
                      <strong className="text-brand-sky">Thinking:</strong>{" "}
                      {cs.thinkingEn || "—"}
                    </div>
                    <div>
                      <strong className="text-brand-sky">Solution:</strong>{" "}
                      {cs.solutionEn || "—"}
                    </div>
                    <div>
                      <strong className="text-brand-orange">Result:</strong>{" "}
                      {cs.resultEn || "—"}
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-10 text-center text-sm text-brand-white/65">
          No custom case studies yet. Click &ldquo;Add Case Study&rdquo; to
          create Problem / Thinking / Solution / Result cards.
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((cs, idx) => (
            <div
              key={cs.id}
              draggable
              onDragStart={() => setDragIndex(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(idx)}
              className="space-y-3 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5"
            >
              <div className="flex items-center justify-between text-xs text-brand-white/60">
                <span className="inline-flex cursor-grab items-center gap-1.5 font-semibold">
                  <GripVertical className="h-4 w-4 text-brand-sky" />
                  <span>Case Study #{idx + 1} (Drag to reorder)</span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setItems((prev) =>
                        prev.map((c) =>
                          c.id === cs.id ? { ...c, visible: !c.visible } : c
                        )
                      )
                    }
                    className="rounded-full border border-brand-white/15 px-2.5 py-1 text-[11px] font-semibold"
                  >
                    {cs.visible ? (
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
                          .filter((c) => c.id !== cs.id)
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
                {cs.coverImageUrl && (
                  <img
                    src={cs.coverImageUrl}
                    alt={cs.titleEn}
                    className="h-20 w-28 shrink-0 rounded-xl object-cover"
                  />
                )}
                <div className="flex-1 space-y-2">
                  <input
                    type="text"
                    value={cs.coverImageUrl}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((c) =>
                          c.id === cs.id
                            ? { ...c, coverImageUrl: e.target.value }
                            : c
                        )
                      )
                    }
                    placeholder="Cover Image URL"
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
                          const url = await onUploadSingle(f, "project");
                          if (url) {
                            setItems((prev) =>
                              prev.map((c) =>
                                c.id === cs.id
                                  ? { ...c, coverImageUrl: url }
                                  : c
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

              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={cs.titleEn}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((c) =>
                        c.id === cs.id ? { ...c, titleEn: e.target.value } : c
                      )
                    )
                  }
                  placeholder="Title (EN)"
                  className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                />
                <input
                  type="text"
                  dir="rtl"
                  value={cs.titleAr}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((c) =>
                        c.id === cs.id ? { ...c, titleAr: e.target.value } : c
                      )
                    )
                  }
                  placeholder="العنوان (عربي)"
                  className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                />
                <textarea
                  rows={2}
                  value={cs.problemEn}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((c) =>
                        c.id === cs.id ? { ...c, problemEn: e.target.value } : c
                      )
                    )
                  }
                  placeholder="1. Problem (EN)"
                  className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                />
                <textarea
                  rows={2}
                  dir="rtl"
                  value={cs.problemAr}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((c) =>
                        c.id === cs.id ? { ...c, problemAr: e.target.value } : c
                      )
                    )
                  }
                  placeholder="١. المشكلة (عربي)"
                  className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                />
                <textarea
                  rows={2}
                  value={cs.thinkingEn}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((c) =>
                        c.id === cs.id
                          ? { ...c, thinkingEn: e.target.value }
                          : c
                      )
                    )
                  }
                  placeholder="2. Thinking (EN)"
                  className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                />
                <textarea
                  rows={2}
                  dir="rtl"
                  value={cs.thinkingAr}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((c) =>
                        c.id === cs.id
                          ? { ...c, thinkingAr: e.target.value }
                          : c
                      )
                    )
                  }
                  placeholder="٢. التفكير (عربي)"
                  className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                />
                <textarea
                  rows={2}
                  value={cs.solutionEn}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((c) =>
                        c.id === cs.id
                          ? { ...c, solutionEn: e.target.value }
                          : c
                      )
                    )
                  }
                  placeholder="3. Solution (EN)"
                  className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                />
                <textarea
                  rows={2}
                  dir="rtl"
                  value={cs.solutionAr}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((c) =>
                        c.id === cs.id
                          ? { ...c, solutionAr: e.target.value }
                          : c
                      )
                    )
                  }
                  placeholder="٣. الحل (عربي)"
                  className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                />
                <textarea
                  rows={2}
                  value={cs.resultEn}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((c) =>
                        c.id === cs.id ? { ...c, resultEn: e.target.value } : c
                      )
                    )
                  }
                  placeholder="4. Result (EN)"
                  className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                />
                <textarea
                  rows={2}
                  dir="rtl"
                  value={cs.resultAr}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((c) =>
                        c.id === cs.id ? { ...c, resultAr: e.target.value } : c
                      )
                    )
                  }
                  placeholder="٤. النتيجة (عربي)"
                  className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                />
              </div>

              <input
                type="text"
                dir="ltr"
                value={cs.projectSlug || ""}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((c) =>
                      c.id === cs.id ? { ...c, projectSlug: e.target.value } : c
                    )
                  )
                }
                placeholder="Optional linked project slug (e.g. dr-social-media-campaign)"
                className="w-full rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white/80"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
