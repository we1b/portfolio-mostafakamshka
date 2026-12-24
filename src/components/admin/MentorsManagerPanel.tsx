"use client";

import { useState } from "react";
import { Eye, EyeOff, GripVertical, Plus, Save, Trash2, Upload } from "lucide-react";
import type { CmsMentorItem } from "@/types/cms";

export function MentorsManagerPanel({
  initialMentors,
  busy,
  onUploadSingle,
  onSaveMentors,
}: {
  initialMentors?: CmsMentorItem[];
  busy: boolean;
  onUploadSingle: (
    file: File,
    category: "hero" | "logo" | "project" | "general"
  ) => Promise<string | null>;
  onSaveMentors: (mentors: CmsMentorItem[]) => Promise<void>;
}) {
  const [items, setItems] = useState<CmsMentorItem[]>(
    [...(initialMentors || [])].sort((a, b) => a.sortOrder - b.sortOrder)
  );
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const addMentor = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `mentor-${Date.now()}`,
        imageUrl: "",
        nameEn: "",
        nameAr: "",
        lessonEn: "",
        lessonAr: "",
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
      return next.map((m, idx) => ({ ...m, sortOrder: idx }));
    });
    setDragIndex(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
            About Page Section
          </p>
          <h1 className="mt-1 text-2xl font-bold">
            People I Learned From ({items.length})
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={addMentor}
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-electric px-4 py-2 text-xs font-semibold text-brand-white hover:bg-brand-orange"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Mentor</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onSaveMentors(items)}
            className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-5 py-2 text-xs font-semibold text-brand-white hover:bg-brand-electric disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save & Publish Mentors</span>
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-10 text-center text-sm text-brand-white/65">
          No mentors added yet. The &ldquo;People I Learned From&rdquo; section
          stays hidden on the public About page until you add at least one
          visible mentor.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((mentor, idx) => (
            <div
              key={mentor.id}
              draggable
              onDragStart={() => setDragIndex(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(idx)}
              className="space-y-3 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5"
            >
              <div className="flex items-center justify-between text-xs text-brand-white/60">
                <span className="inline-flex cursor-grab items-center gap-1.5 font-semibold">
                  <GripVertical className="h-4 w-4 text-brand-sky" />
                  <span>Mentor #{idx + 1} (Drag to reorder)</span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setItems((prev) =>
                        prev.map((m) =>
                          m.id === mentor.id ? { ...m, visible: !m.visible } : m
                        )
                      )
                    }
                    className="rounded-full border border-brand-white/15 px-2.5 py-1 text-[11px] font-semibold"
                  >
                    {mentor.visible ? (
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
                          .filter((m) => m.id !== mentor.id)
                          .map((m, i) => ({ ...m, sortOrder: i }))
                      )
                    }
                    className="rounded-full border border-brand-orange/40 p-1.5 text-brand-orange hover:bg-brand-orange/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {mentor.imageUrl && (
                  <img
                    src={mentor.imageUrl}
                    alt={mentor.nameEn || "Mentor"}
                    className="h-20 w-20 shrink-0 rounded-xl object-cover"
                  />
                )}
                <div className="flex-1 space-y-2">
                  <input
                    type="text"
                    value={mentor.imageUrl}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((m) =>
                          m.id === mentor.id
                            ? { ...m, imageUrl: e.target.value }
                            : m
                        )
                      )
                    }
                    placeholder="Photo URL (/media/...)"
                    className="w-full rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-brand-white/20 px-3 py-1 text-[11px] font-semibold text-brand-white hover:border-brand-sky">
                    <Upload className="h-3 w-3" />
                    <span>Upload Photo</span>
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
                              prev.map((m) =>
                                m.id === mentor.id ? { ...m, imageUrl: url } : m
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
                  value={mentor.nameEn}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((m) =>
                        m.id === mentor.id ? { ...m, nameEn: e.target.value } : m
                      )
                    )
                  }
                  placeholder="Mentor Name (EN)"
                  className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                />
                <input
                  type="text"
                  dir="rtl"
                  value={mentor.nameAr}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((m) =>
                        m.id === mentor.id ? { ...m, nameAr: e.target.value } : m
                      )
                    )
                  }
                  placeholder="اسم المعلّم (عربي)"
                  className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                />
              </div>

              <textarea
                rows={2}
                value={mentor.lessonEn}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((m) =>
                      m.id === mentor.id
                        ? { ...m, lessonEn: e.target.value }
                        : m
                    )
                  )
                }
                placeholder="What I learned from them (EN)"
                className="w-full rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
              />
              <textarea
                rows={2}
                dir="rtl"
                value={mentor.lessonAr}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((m) =>
                      m.id === mentor.id
                        ? { ...m, lessonAr: e.target.value }
                        : m
                    )
                  )
                }
                placeholder="ماذا تعلمت منه (عربي)"
                className="w-full rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
