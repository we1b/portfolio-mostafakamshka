"use client";

import { useRef, useState, type DragEvent } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Eye,
  GripVertical,
  Image as ImageIcon,
  PanelRight,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Upload,
  Video,
  Type,
  LayoutGrid,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { FieldHelp, useAdminLang } from "./AdminLangContext";
import { ProjectLivePreviewPane } from "./ProjectLivePreviewPane";
import type {
  BlockSpacingMode,
  BlockSurfaceTheme,
  CaseStudyBlockImage,
  CaseStudyBlockType,
  CmsCategory,
  CmsMediaCategory,
  CmsMediaItem,
  CmsProject,
  CmsProjectBlock,
  ProjectPublishStatus,
} from "@/types/cms";

interface ProjectCaseStudyEditorProps {
  initialProject: CmsProject | null;
  categories: CmsCategory[];
  mediaLibrary: CmsMediaItem[];
  busy: boolean;
  onUploadFiles: (
    files: FileList | File[],
    category: CmsMediaCategory
  ) => Promise<string[]>;
  onSaveProject: (
    payload: Omit<CmsProject, "id" | "createdAt" | "updatedAt">,
    targetStatus?: ProjectPublishStatus
  ) => Promise<CmsProject | null>;
  onClose: () => void;
}

const BLOCK_TYPE_CATALOG: Array<{
  type: CaseStudyBlockType;
  label: string;
  hint: string;
}> = [
  {
    type: "LARGE_IMAGE",
    label: "Large Image",
    hint: "Framed high-resolution artwork with optional caption",
  },
  {
    type: "FULL_WIDTH_IMAGE",
    label: "Full-Width Bleed",
    hint: "Edge-to-edge Behance presentation board",
  },
  {
    type: "SIDE_BY_SIDE_IMAGES",
    label: "Side-by-Side (2-Up)",
    hint: "Two balanced visuals side by side",
  },
  {
    type: "MULTI_IMAGE_ARRANGEMENT",
    label: "Editorial 3-Up Bento",
    hint: "1 dominant visual + 2 stacked supporting frames",
  },
  {
    type: "IMAGE_GALLERY",
    label: "Image Gallery Grid",
    hint: "Multi-image 2 or 3 column responsive gallery",
  },
  {
    type: "IMAGE_AND_TEXT",
    label: "Image + Narrative",
    hint: "Visual paired alongside editorial commentary",
  },
  {
    type: "HEADING_SUBHEADING",
    label: "Chapter Heading",
    hint: "Section eyebrow, display headline & lead",
  },
  {
    type: "TEXT_SECTION",
    label: "Text Section",
    hint: "Focused narrative storytelling block",
  },
  {
    type: "VIDEO_EMBED",
    label: "Video / Motion Reel",
    hint: "Uploaded MP4/WebM or YouTube/Vimeo embed",
  },
  {
    type: "BACKGROUND_SECTION",
    label: "Themed Surface Callout",
    hint: "Contrast Indigo / White / Charcoal feature section",
  },
];

function createEmptyProjectDraft(categories: CmsCategory[]): Omit<
  CmsProject,
  "id" | "createdAt" | "updatedAt"
> {
  const firstCat = categories[0] || {
    slug: "brand-identity",
    nameEn: "Brand Identity",
    nameAr: "الهوية البصرية",
  };
  return {
    slug: "",
    status: "DRAFT",
    sortOrder: 0,
    featured: false,
    inShowcase: true,
    showcaseOrder: 0,
    showcaseImages: [],
    year: new Date().getFullYear().toString(),
    categorySlug: firstCat.slug,
    categoryEn: firstCat.nameEn,
    categoryAr: firstCat.nameAr,
    clientEn: "",
    clientAr: "",
    industryEn: "",
    industryAr: "",
    titleEn: "",
    titleAr: "",
    summaryEn: "",
    summaryAr: "",
    descriptionEn: "",
    descriptionAr: "",
    challengeEn: "",
    challengeAr: "",
    researchEn: "",
    researchAr: "",
    conceptEn: "",
    conceptAr: "",
    creativeDirectionEn: "",
    creativeDirectionAr: "",
    artDirectionEn: "",
    artDirectionAr: "",
    executionEn: "",
    executionAr: "",
    resultsEn: "",
    resultsAr: "",
    servicesEn: [],
    servicesAr: [],
    coverImageUrl: "",
    coverFocalX: 50,
    coverFocalY: 50,
    behanceUrl: "",
    blocks: [],
    seoTitleEn: "",
    seoTitleAr: "",
    seoDescEn: "",
    seoDescAr: "",
    ogImageUrl: "",
  };
}

export function ProjectCaseStudyEditor({
  initialProject,
  categories,
  mediaLibrary,
  busy,
  onUploadFiles,
  onSaveProject,
  onClose,
}: ProjectCaseStudyEditorProps) {
  const { isAr, t } = useAdminLang();
  const [editorTab, setEditorTab] = useState<
    "essentials" | "strategy" | "builder" | "seo" | "preview"
  >("essentials");
  const [splitPreview, setSplitPreview] = useState(true);
  const [bulkTargetMode, setBulkTargetMode] = useState<
    "FULL_WIDTH_IMAGE" | "IMAGE_GALLERY_2" | "IMAGE_GALLERY_3" | "LARGE_IMAGE"
  >("FULL_WIDTH_IMAGE");
  const [stagingMessage, setStagingMessage] = useState<string | null>(null);
  const pendingFilesRef = useRef<Map<string, File>>(new Map());
  const [dragShowcaseIdx, setDragShowcaseIdx] = useState<number | null>(null);

  const [draft, setDraft] = useState<
    Omit<CmsProject, "id" | "createdAt" | "updatedAt">
  >(() =>
    initialProject
      ? {
          slug: initialProject.slug,
          status: initialProject.status,
          sortOrder: initialProject.sortOrder,
          featured: initialProject.featured,
          inShowcase: initialProject.inShowcase,
          showcaseOrder: initialProject.showcaseOrder,
          showcaseImages: [...initialProject.showcaseImages],
          year: initialProject.year,
          categorySlug: initialProject.categorySlug,
          categoryEn: initialProject.categoryEn,
          categoryAr: initialProject.categoryAr,
          clientEn: initialProject.clientEn,
          clientAr: initialProject.clientAr,
          industryEn: initialProject.industryEn,
          industryAr: initialProject.industryAr,
          titleEn: initialProject.titleEn,
          titleAr: initialProject.titleAr,
          summaryEn: initialProject.summaryEn,
          summaryAr: initialProject.summaryAr,
          descriptionEn: initialProject.descriptionEn,
          descriptionAr: initialProject.descriptionAr,
          challengeEn: initialProject.challengeEn,
          challengeAr: initialProject.challengeAr,
          researchEn: initialProject.researchEn,
          researchAr: initialProject.researchAr,
          conceptEn: initialProject.conceptEn,
          conceptAr: initialProject.conceptAr,
          creativeDirectionEn: initialProject.creativeDirectionEn,
          creativeDirectionAr: initialProject.creativeDirectionAr,
          artDirectionEn: initialProject.artDirectionEn,
          artDirectionAr: initialProject.artDirectionAr,
          executionEn: initialProject.executionEn,
          executionAr: initialProject.executionAr,
          resultsEn: initialProject.resultsEn,
          resultsAr: initialProject.resultsAr,
          servicesEn: [...initialProject.servicesEn],
          servicesAr: [...initialProject.servicesAr],
          coverImageUrl: initialProject.coverImageUrl,
          coverFocalX: initialProject.coverFocalX ?? 50,
          coverFocalY: initialProject.coverFocalY ?? 50,
          behanceUrl: initialProject.behanceUrl || "",
          blocks: structuredClone(initialProject.blocks || []),
          seoTitleEn: initialProject.seoTitleEn,
          seoTitleAr: initialProject.seoTitleAr,
          seoDescEn: initialProject.seoDescEn,
          seoDescAr: initialProject.seoDescAr,
          ogImageUrl: initialProject.ogImageUrl || "",
        }
      : createEmptyProjectDraft(categories)
  );

  const [servicesEnInput, setServicesEnInput] = useState(
    draft.servicesEn.join(", ")
  );
  const [servicesArInput, setServicesArInput] = useState(
    draft.servicesAr.join("، ")
  );
  const [savedSlug, setSavedSlug] = useState(initialProject?.slug || "");

  // Drag-and-drop tracking for Blocks & Block Images
  const [dragBlockIdx, setDragBlockIdx] = useState<number | null>(null);
  const [dragImgState, setDragImgState] = useState<{
    blockId: string;
    imgIdx: number;
  } | null>(null);
  const [confirmRemoveKey, setConfirmRemoveKey] = useState<string | null>(null);

  const buildNormalizedPayload = (
    overrideStatus?: ProjectPublishStatus
  ): Omit<CmsProject, "id" | "createdAt" | "updatedAt"> => {
    const autoSlug =
      draft.slug.trim() ||
      draft.titleEn
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-+|-+$/g, "") ||
      `project-${Date.now()}`;

    return {
      ...draft,
      slug: autoSlug,
      status: overrideStatus || draft.status,
      servicesEn: servicesEnInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      servicesAr: servicesArInput
        .split(/[,،]/)
        .map((s) => s.trim())
        .filter(Boolean),
      blocks: draft.blocks.map((b, idx) => ({ ...b, sortOrder: idx })),
    };
  };

  const stageLocalFiles = (files: FileList | File[]): string[] => {
    const urls: string[] = [];
    const warnings: string[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith("image/")) continue;
      if (file.size > 15 * 1024 * 1024) {
        warnings.push(
          t(
            `Skipped "${file.name}" (> 15 MB).`,
            `تم تخطي "${file.name}" (أكبر من ١٥ ميجا).`
          )
        );
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        warnings.push(
          t(
            `"${file.name}" is large — will auto-compress to WebP on save.`,
            `"${file.name}" حجمها كبير — سيتم ضغطها تلقائياً عند الحفظ.`
          )
        );
      }
      const blobUrl = URL.createObjectURL(file);
      pendingFilesRef.current.set(blobUrl, file);
      urls.push(blobUrl);
    }
    if (warnings.length > 0) {
      setStagingMessage(warnings.join(" "));
    } else if (urls.length > 0) {
      setStagingMessage(
        t(
          `Added ${urls.length} image(s) to unsaved preview. Press Save Draft or Publish once when ready.`,
          `تمت إضافة ${urls.length} صورة للمعاينة فوراً. اضغط حفظ كمسودة أو نشر مرة واحدة عند الانتهاء.`
        )
      );
    }
    return urls;
  };

  const resolvePendingUploads = async (
    payload: Omit<CmsProject, "id" | "createdAt" | "updatedAt">
  ): Promise<Omit<CmsProject, "id" | "createdAt" | "updatedAt"> | null> => {
    const orderedEntries: Array<{ blobUrl: string; file: File }> = [];
    const seen = new Set<string>();

    const collect = (url?: string) => {
      if (!url || seen.has(url)) return;
      const file = pendingFilesRef.current.get(url);
      if (file) {
        seen.add(url);
        orderedEntries.push({ blobUrl: url, file });
      }
    };

    collect(payload.coverImageUrl);
    payload.showcaseImages.forEach(collect);
    payload.blocks.forEach((b) => b.images.forEach((im) => collect(im.url)));

    if (orderedEntries.length === 0) return payload;

    const uploadedUrls = await onUploadFiles(
      orderedEntries.map((e) => e.file),
      "project"
    );

    if (uploadedUrls.length < orderedEntries.length) {
      setStagingMessage(
        t(
          `Uploaded ${uploadedUrls.length} of ${orderedEntries.length} staged images. Remaining images stay in your draft so nothing is lost — try saving again.`,
          `تم رفع ${uploadedUrls.length} من ${orderedEntries.length} صورة. باقي الصور محفوظة في المسودة ولن تضيع — حاول الحفظ مرة أخرى.`
        )
      );
      return null;
    }

    const urlMap = new Map<string, string>();
    orderedEntries.forEach((entry, idx) => {
      urlMap.set(entry.blobUrl, uploadedUrls[idx]);
      URL.revokeObjectURL(entry.blobUrl);
      pendingFilesRef.current.delete(entry.blobUrl);
    });

    const swap = (u: string) => urlMap.get(u) || u;
    const resolved: Omit<CmsProject, "id" | "createdAt" | "updatedAt"> = {
      ...payload,
      coverImageUrl: swap(payload.coverImageUrl),
      showcaseImages: payload.showcaseImages.map(swap),
      blocks: payload.blocks.map((b) => ({
        ...b,
        images: b.images.map((im) => ({ ...im, url: swap(im.url) })),
      })),
    };

    setDraft(resolved);
    setStagingMessage(null);
    return resolved;
  };

  const handlePersist = async (targetStatus?: ProjectPublishStatus) => {
    const rawPayload = buildNormalizedPayload(targetStatus);
    const resolvedPayload = await resolvePendingUploads(rawPayload);
    if (!resolvedPayload) return null;

    const saved = await onSaveProject(resolvedPayload, targetStatus);
    if (saved) {
      setDraft((prev) => ({
        ...prev,
        slug: saved.slug,
        status: saved.status,
      }));
      setSavedSlug(saved.slug);
    }
    return saved;
  };

  const handlePreviewBeforePublish = async (previewLocale: "en" | "ar") => {
    const saved = await handlePersist();
    const targetSlug = saved?.slug || savedSlug;
    if (!targetSlug) return;
    const url =
      previewLocale === "ar"
        ? `/ar/work/${targetSlug}?preview=1`
        : `/work/${targetSlug}?preview=1`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  // --- BLOCK BUILDER HELPERS ---
  const addCaseStudyBlock = (type: CaseStudyBlockType) => {
    const newBlock: CmsProjectBlock = {
      id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type,
      sortOrder: draft.blocks.length,
      surfaceTheme: "charcoal",
      spacing: type === "FULL_WIDTH_IMAGE" ? "seamless" : "normal",
      mediaSide: "start",
      columns: 2,
      eyebrowEn: "",
      eyebrowAr: "",
      headingEn: "",
      headingAr: "",
      subheadingEn: "",
      subheadingAr: "",
      bodyEn: "",
      bodyAr: "",
      videoUrl: "",
      videoPosterUrl: "",
      autoplayLoop: true,
      images: [],
    };
    setDraft((prev) => ({
      ...prev,
      blocks: [...prev.blocks, newBlock],
    }));
  };

  const updateBlock = (blockId: string, patch: Partial<CmsProjectBlock>) => {
    setDraft((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) =>
        b.id === blockId ? { ...b, ...patch } : b
      ),
    }));
  };

  const moveBlock = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= draft.blocks.length) return;
    const next = [...draft.blocks];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setDraft((prev) => ({
      ...prev,
      blocks: next.map((b, i) => ({ ...b, sortOrder: i })),
    }));
  };

  const handleBlockDrop = (targetIdx: number, e: DragEvent) => {
    e.preventDefault();
    if (dragBlockIdx === null || dragBlockIdx === targetIdx) {
      setDragBlockIdx(null);
      return;
    }
    const next = [...draft.blocks];
    const [moved] = next.splice(dragBlockIdx, 1);
    next.splice(targetIdx, 0, moved);
    setDraft((prev) => ({
      ...prev,
      blocks: next.map((b, i) => ({ ...b, sortOrder: i })),
    }));
    setDragBlockIdx(null);
  };

  const uploadImagesIntoBlock = (blockId: string, files: FileList | File[]) => {
    const urls = stageLocalFiles(files);
    if (urls.length === 0) return;

    const added: CaseStudyBlockImage[] = urls.map((url, idx) => ({
      id: `bimg-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
      url,
      altEn: draft.titleEn || "Project visual",
      altAr: draft.titleAr || "تصميم المشروع",
      captionEn: "",
      captionAr: "",
    }));

    setDraft((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) =>
        b.id === blockId ? { ...b, images: [...b.images, ...added] } : b
      ),
    }));
  };

  const bulkAddImagesToProject = (files: FileList | File[]) => {
    const urls = stageLocalFiles(files);
    if (urls.length === 0) return;

    const toBlockImages = (list: string[]): CaseStudyBlockImage[] =>
      list.map((url, idx) => ({
        id: `bimg-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        url,
        altEn: draft.titleEn || "Project visual",
        altAr: draft.titleAr || "تصميم المشروع",
        captionEn: "",
        captionAr: "",
      }));

    setDraft((prev) => {
      const startOrder = prev.blocks.length;
      if (
        bulkTargetMode === "IMAGE_GALLERY_2" ||
        bulkTargetMode === "IMAGE_GALLERY_3"
      ) {
        const galleryBlock: CmsProjectBlock = {
          id: `blk-${Date.now()}`,
          type: "IMAGE_GALLERY",
          sortOrder: startOrder,
          surfaceTheme: "charcoal",
          spacing: "normal",
          columns: bulkTargetMode === "IMAGE_GALLERY_3" ? 3 : 2,
          images: toBlockImages(urls),
        };
        return { ...prev, blocks: [...prev.blocks, galleryBlock] };
      }

      const blockType: CaseStudyBlockType =
        bulkTargetMode === "LARGE_IMAGE" ? "LARGE_IMAGE" : "FULL_WIDTH_IMAGE";
      const newBlocks: CmsProjectBlock[] = urls.map((url, idx) => ({
        id: `blk-${Date.now()}-${idx}`,
        type: blockType,
        sortOrder: startOrder + idx,
        surfaceTheme: "charcoal",
        spacing: blockType === "FULL_WIDTH_IMAGE" ? "seamless" : "normal",
        images: toBlockImages([url]),
      }));
      return { ...prev, blocks: [...prev.blocks, ...newBlocks] };
    });
  };

  const replaceBlockImage = (
    blockId: string,
    imgId: string,
    file: File
  ) => {
    const urls = stageLocalFiles([file]);
    if (!urls[0]) return;
    setDraft((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) =>
        b.id === blockId
          ? {
              ...b,
              images: b.images.map((im) =>
                im.id === imgId ? { ...im, url: urls[0] } : im
              ),
            }
          : b
      ),
    }));
  };

  const handleBlockImageDrop = (
    blockId: string,
    targetImgIdx: number,
    e: DragEvent
  ) => {
    e.preventDefault();
    e.stopPropagation();
    if (
      !dragImgState ||
      dragImgState.blockId !== blockId ||
      dragImgState.imgIdx === targetImgIdx
    ) {
      setDragImgState(null);
      return;
    }

    setDraft((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) => {
        if (b.id !== blockId) return b;
        const imgs = [...b.images];
        const [moved] = imgs.splice(dragImgState.imgIdx, 1);
        imgs.splice(targetImgIdx, 0, moved);
        return { ...b, images: imgs };
      }),
    }));
    setDragImgState(null);
  };

  return (
    <div className="space-y-6">
      {/* Top Studio Sticky Action Header */}
      <div className="sticky top-[73px] z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-electric/40 bg-brand-charcoal/95 p-4 shadow-xl backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-full border border-brand-white/20 px-3.5 py-1.5 text-xs font-semibold text-brand-white/85 hover:border-brand-sky"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t("Back to Projects", "العودة للمشاريع")}</span>
          </button>
          <div>
            <p className="text-xs font-bold text-brand-white">
              {(isAr ? draft.titleAr || draft.titleEn : draft.titleEn) ||
                t("New Portfolio Case Study", "مشروع جديد")}
            </p>
            <span
              className={cn(
                "text-[10px] font-bold uppercase",
                draft.status === "PUBLISHED"
                  ? "text-brand-sky"
                  : "text-brand-orange"
              )}
            >
              {t("Status:", "الحالة:")}{" "}
              {draft.status === "PUBLISHED"
                ? t("PUBLISHED", "منشور")
                : t("DRAFT", "مسودة")}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSplitPreview((v) => !v)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors",
              splitPreview
                ? "border-brand-electric bg-brand-electric/20 text-brand-sky"
                : "border-brand-white/20 text-brand-white/80 hover:border-brand-sky"
            )}
          >
            <PanelRight className="h-3.5 w-3.5" />
            <span>
              {splitPreview
                ? t("Live Preview: ON", "المعاينة الحية: مفعلة")
                : t("Split Live Preview", "فتح المعاينة الجانبية")}
            </span>
          </button>

          <button
            type="button"
            disabled={busy || !draft.titleEn || !draft.titleAr}
            onClick={() => handlePreviewBeforePublish("en")}
            className="inline-flex items-center gap-1.5 rounded-full border border-brand-white/20 px-3.5 py-2 text-xs font-semibold text-brand-sky hover:border-brand-electric disabled:opacity-40"
          >
            <span>{t("Save & Open EN", "حفظ وفتح EN")}</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            disabled={busy || !draft.titleEn || !draft.titleAr}
            onClick={() => handlePreviewBeforePublish("ar")}
            className="inline-flex items-center gap-1.5 rounded-full border border-brand-white/20 px-3.5 py-2 text-xs font-semibold text-brand-sky hover:border-brand-electric disabled:opacity-40"
          >
            <span>{t("Save & Open AR", "حفظ وفتح AR")}</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            disabled={busy || !draft.titleEn || !draft.titleAr}
            onClick={() => handlePersist("DRAFT")}
            className="inline-flex items-center gap-1.5 rounded-full border border-brand-orange/55 bg-brand-orange/15 px-4 py-2 text-xs font-semibold text-brand-orange hover:bg-brand-orange hover:text-brand-white disabled:opacity-40"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{t("Save Draft", "حفظ كمسودة")}</span>
          </button>

          <button
            type="button"
            disabled={busy || !draft.titleEn || !draft.titleAr}
            onClick={() => handlePersist("PUBLISHED")}
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-electric px-5 py-2 text-xs font-semibold text-brand-white hover:bg-brand-orange disabled:opacity-40"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{t("Publish Project", "نشر المشروع")}</span>
          </button>
        </div>
      </div>

      {stagingMessage && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-brand-sky/40 bg-brand-indigo/40 px-4 py-2.5 text-xs text-brand-sky">
          <span className="flex items-center gap-2">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-brand-orange" />
            <span>{stagingMessage}</span>
          </span>
          <button
            type="button"
            onClick={() => setStagingMessage(null)}
            className="text-[11px] underline"
          >
            {t("Dismiss", "إخفاء")}
          </button>
        </div>
      )}

      {/* Sub-Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-brand-white/12 pb-3">
        {(
          [
            ["essentials", t("1. Essentials & Cover", "١. البيانات والغلاف")],
            ["strategy", t("2. Brand Strategy", "٢. القصة والاستراتيجية")],
            [
              "builder",
              t(
                `3. Visual Blocks & Gallery (${draft.blocks.length})`,
                `٣. الكتل البصرية والمعرض (${draft.blocks.length})`
              ),
            ],
            ["seo", t("4. Project SEO", "٤. السيو (SEO)")],
            ["preview", t("5. Full Live Preview", "٥. معاينة كاملة")],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setEditorTab(id)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors",
              editorTab === id
                ? "bg-brand-indigo text-brand-white ring-1 ring-brand-electric"
                : "bg-brand-white/[0.04] text-brand-white/70 hover:text-brand-white"
            )}
          >
            {id === "preview" && <Eye className="h-3.5 w-3.5 text-brand-orange" />}
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Editor Grid + Optional Live Split Preview */}
      <div
        className={cn(
          "grid gap-6 items-start",
          splitPreview && editorTab !== "preview" ? "xl:grid-cols-12" : "grid-cols-1"
        )}
      >
        <div
          className={cn(
            "space-y-6",
            splitPreview && editorTab !== "preview" ? "xl:col-span-6" : ""
          )}
        >

      {/* ====================================================================
          TAB 1: ESSENTIALS, COVER, & LAYERED SHOWCASE IMAGES
          ==================================================================== */}
      {editorTab === "essentials" && (
        <div className="space-y-6 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-brand-sky">
                Project Title (English — LTR) *
              </label>
              <input
                type="text"
                required
                value={draft.titleEn}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, titleEn: e.target.value }))
                }
                placeholder="e.g. Lamsat Shifaa Visual Identity"
                className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2.5 text-sm text-brand-white focus:border-brand-electric focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-sky">
                عنوان المشروع (العربية — RTL) *
              </label>
              <input
                type="text"
                dir="rtl"
                required
                value={draft.titleAr}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, titleAr: e.target.value }))
                }
                placeholder="مثال: الهوية البصرية لعلامة لمسة شفاء"
                className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2.5 text-sm text-brand-white focus:border-brand-electric focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-sky">
                Client Name (EN)
              </label>
              <input
                type="text"
                value={draft.clientEn}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, clientEn: e.target.value }))
                }
                className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2.5 text-sm text-brand-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-sky">
                اسم العميل (AR)
              </label>
              <input
                type="text"
                dir="rtl"
                value={draft.clientAr}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, clientAr: e.target.value }))
                }
                className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2.5 text-sm text-brand-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-sky">
                Industry (EN)
              </label>
              <input
                type="text"
                placeholder="Healthcare, Retail, F&B, Cultural..."
                value={draft.industryEn}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, industryEn: e.target.value }))
                }
                className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2.5 text-sm text-brand-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-sky">
                القطاع / المجال (AR)
              </label>
              <input
                type="text"
                dir="rtl"
                placeholder="الرعاية الصحية، التجزئة، الضيافة..."
                value={draft.industryAr}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, industryAr: e.target.value }))
                }
                className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2.5 text-sm text-brand-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-sky">
                Project Category
              </label>
              <select
                value={draft.categorySlug}
                onChange={(e) => {
                  const found = categories.find(
                    (c) => c.slug === e.target.value
                  );
                  if (found) {
                    setDraft((p) => ({
                      ...p,
                      categorySlug: found.slug,
                      categoryEn: found.nameEn,
                      categoryAr: found.nameAr,
                    }));
                  }
                }}
                className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2.5 text-sm text-brand-white"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.slug}>
                    {cat.nameEn} — {cat.nameAr}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-brand-sky">
                  Year
                </label>
                <input
                  type="text"
                  value={draft.year}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, year: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3 py-2.5 text-sm text-brand-white"
                />
              </div>

              <div className="col-span-2">
                <label className="block text-xs font-semibold text-brand-sky">
                  Clean URL Slug (/work/...)
                </label>
                <input
                  type="text"
                  placeholder="auto-generated-from-title"
                  value={draft.slug}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, slug: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3 py-2.5 text-sm text-brand-white"
                />
                <FieldHelp
                  en="This becomes the project's page link (e.g. /work/my-project)."
                  ar="ده الجزء اللي بيظهر في رابط المشروع على الموقع (مثلاً /work/my-project)."
                />
              </div>

              <div className="col-span-2">
                <label className="block text-xs font-semibold text-brand-sky">
                  Behance Project URL (Optional)
                </label>
                <input
                  type="url"
                  dir="ltr"
                  placeholder="https://www.behance.net/gallery/..."
                  value={draft.behanceUrl || ""}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, behanceUrl: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3 py-2.5 text-sm text-brand-white"
                />
                <FieldHelp
                  en="Paste the Behance URL to show a 'View on Behance' button on the card and project page. Leave empty to hide."
                  ar="انت هنا بتحط رابط المشروع على Behance عشان يظهر زرار 'شوف المشروع على Behance' للزوار؛ ولو سبته فاضي الزرار مش هيظهر."
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-sky">
                Services Provided (EN, comma-separated)
              </label>
              <input
                type="text"
                placeholder="Brand Strategy, Visual Identity, Art Direction"
                value={servicesEnInput}
                onChange={(e) => setServicesEnInput(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2.5 text-sm text-brand-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-sky">
                الخدمات المقدمة (AR، مفصولة بفاصلة)
              </label>
              <input
                type="text"
                dir="rtl"
                placeholder="استراتيجية العلامة، الهوية البصرية، الإخراج الفني"
                value={servicesArInput}
                onChange={(e) => setServicesArInput(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2.5 text-sm text-brand-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-sky">
                Short Summary (EN — shown on cards & showcase)
              </label>
              <textarea
                rows={3}
                value={draft.summaryEn}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, summaryEn: e.target.value }))
                }
                className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2.5 text-sm text-brand-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-sky">
                وصف مختصر (AR — يظهر في البطاقات والعرض التفاعلي)
              </label>
              <textarea
                rows={3}
                dir="rtl"
                value={draft.summaryAr}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, summaryAr: e.target.value }))
                }
                className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2.5 text-sm text-brand-white"
              />
            </div>
          </div>

          {/* Placement Flags */}
          <div className="flex flex-wrap gap-6 rounded-xl border border-brand-white/12 bg-brand-charcoal/70 p-4 text-xs">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={draft.featured}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, featured: e.target.checked }))
                }
                className="accent-brand-orange"
              />
              <span className="font-semibold text-brand-white">
                Feature on Homepage
              </span>
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={draft.inShowcase}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, inShowcase: e.target.checked }))
                }
                className="accent-brand-electric"
              />
              <span className="font-semibold text-brand-white">
                Include in Layered-Card Interactive Showcase
              </span>
            </label>
          </div>

          {/* Main Cover Artwork */}
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-3 rounded-xl border border-brand-white/12 bg-brand-charcoal/70 p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-brand-sky">
                  Main Cover Artwork *
                </p>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-brand-electric px-3 py-1.5 text-xs font-semibold text-brand-white hover:bg-brand-orange">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload Cover</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const files = e.target.files;
                      if (!files?.length) return;
                      const urls = stageLocalFiles(files);
                      e.target.value = "";
                      if (urls[0]) {
                        setDraft((p) => ({ ...p, coverImageUrl: urls[0] }));
                      }
                    }}
                  />
                </label>
              </div>

              {draft.coverImageUrl ? (
                <div className="space-y-3">
                  {/* Live Crop Preview (Card 16:11 + Showcase 4:5) */}
                  <div className="grid grid-cols-12 gap-2.5">
                    <div
                      onClick={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        const x = Math.round(
                          Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100))
                        );
                        const y = Math.round(
                          Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100))
                        );
                        setDraft((p) => ({ ...p, coverFocalX: x, coverFocalY: y }));
                      }}
                      title={t(
                        "Click anywhere to set cover crop focal point",
                        "اضغط في أي مكان لتحديد نقطة قص الغلاف"
                      )}
                      className="relative col-span-8 aspect-[16/11] cursor-crosshair overflow-hidden rounded-xl border border-brand-electric/40 bg-brand-indigo/30"
                    >
                      <img
                        src={draft.coverImageUrl}
                        alt="Card crop live preview"
                        style={{
                          objectPosition: `${draft.coverFocalX ?? 50}% ${draft.coverFocalY ?? 50}%`,
                        }}
                        className="h-full w-full object-cover"
                      />
                      <span
                        style={{
                          left: `${draft.coverFocalX ?? 50}%`,
                          top: `${draft.coverFocalY ?? 50}%`,
                        }}
                        className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-brand-white bg-brand-orange shadow-[0_0_0_2px_rgba(0,0,0,0.65)]"
                      />
                      <span className="pointer-events-none absolute bottom-1.5 left-1.5 rounded bg-brand-charcoal/80 px-1.5 py-0.5 text-[10px] font-semibold text-brand-sky">
                        {t("Card 16:11", "كارت ١٦:١١")}
                      </span>
                    </div>
                    <div className="relative col-span-4 aspect-[4/5] overflow-hidden rounded-xl border border-brand-white/15 bg-brand-indigo/30">
                      <img
                        src={draft.coverImageUrl}
                        alt="Showcase crop live preview"
                        style={{
                          objectPosition: `${draft.coverFocalX ?? 50}% ${draft.coverFocalY ?? 50}%`,
                        }}
                        className="h-full w-full object-cover"
                      />
                      <span className="pointer-events-none absolute bottom-1.5 left-1.5 rounded bg-brand-charcoal/80 px-1.5 py-0.5 text-[10px] font-semibold text-brand-sky">
                        {t("4:5", "٤:٥")}
                      </span>
                    </div>
                  </div>

                  {/* Crop Position Controls */}
                  <div className="space-y-2 rounded-xl border border-brand-white/10 bg-brand-white/[0.03] p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-brand-sky">
                        {t("Crop Position (Live Preview)", "موضع القص (معاينة مباشرة)")}
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {[
                          { label: t("Top", "أعلى"), x: 50, y: 15 },
                          { label: t("Center", "وسط"), x: 50, y: 50 },
                          { label: t("Bottom", "أسفل"), x: 50, y: 85 },
                        ].map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() =>
                              setDraft((p) => ({
                                ...p,
                                coverFocalX: preset.x,
                                coverFocalY: preset.y,
                              }))
                            }
                            className="rounded-md border border-brand-white/15 px-2 py-0.5 text-[10px] font-semibold text-brand-white/80 hover:border-brand-sky hover:text-brand-sky"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <label className="space-y-1 text-[10px] text-brand-white/75">
                        <div className="flex justify-between">
                          <span>{t("Horizontal X", "أفقي X")}</span>
                          <span className="font-mono text-brand-sky">
                            {draft.coverFocalX ?? 50}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={draft.coverFocalX ?? 50}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              coverFocalX: Number(e.target.value),
                            }))
                          }
                          className="w-full accent-brand-orange"
                        />
                      </label>

                      <label className="space-y-1 text-[10px] text-brand-white/75">
                        <div className="flex justify-between">
                          <span>{t("Vertical Y", "رأسي Y")}</span>
                          <span className="font-mono text-brand-sky">
                            {draft.coverFocalY ?? 50}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={draft.coverFocalY ?? 50}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              coverFocalY: Number(e.target.value),
                            }))
                          }
                          className="w-full accent-brand-orange"
                        />
                      </label>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setDraft((p) => ({
                        ...p,
                        coverImageUrl: "",
                        coverFocalX: 50,
                        coverFocalY: 50,
                      }))
                    }
                    className="text-[11px] font-semibold text-brand-white/65 hover:text-brand-orange"
                  >
                    Remove Cover Image
                  </button>
                </div>
              ) : (
                <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-brand-white/20 text-xs text-brand-white/45">
                  Upload or choose main project artwork
                </div>
              )}
              <FieldHelp
                en="You upload the cover image here so visitors see it on the project card before opening the case study."
                ar="انت هنا بتحط صورة الغلاف اللي بتظهر على كارت المشروع بره قبل ما الزائر يدخل جواه."
              />

              <select
                value={draft.coverImageUrl}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, coverImageUrl: e.target.value }))
                }
                className="w-full rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-2 text-xs text-brand-white"
              >
                <option value="">— Select existing uploaded media —</option>
                {mediaLibrary
                  .filter((m) => m.mimeType.startsWith("image/"))
                  .map((m) => (
                    <option key={m.id} value={m.url}>
                      {m.filename} ({m.width}×{m.height})
                    </option>
                  ))}
              </select>
            </div>

            {/* Additional Showcase Layered Preview Images */}
            <div className="space-y-3 rounded-xl border border-brand-white/12 bg-brand-charcoal/70 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-brand-sky">
                    Additional Showcase Preview Boards (
                    {draft.showcaseImages.length})
                  </p>
                  <p className="text-[11px] text-brand-white/60">
                    Extra artwork frames displayed in the layered showcase.
                  </p>
                </div>

                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-brand-indigo px-3 py-1.5 text-xs font-semibold text-brand-sky ring-1 ring-brand-electric/40 hover:bg-brand-electric hover:text-brand-white">
                  <Plus className="h-3.5 w-3.5" />
                  <span>Upload Previews</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      const files = e.target.files;
                      if (!files?.length) return;
                      const urls = stageLocalFiles(files);
                      e.target.value = "";
                      if (urls.length > 0) {
                        setDraft((p) => ({
                          ...p,
                          showcaseImages: [...p.showcaseImages, ...urls],
                        }));
                      }
                    }}
                  />
                </label>
              </div>

              {draft.showcaseImages.length === 0 ? (
                <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-brand-white/20 text-center text-xs text-brand-white/45">
                  Optional: upload multiple boards to layer around this project
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2.5">
                  {draft.showcaseImages.map((imgUrl, idx) => (
                    <div
                      key={`${imgUrl}-${idx}`}
                      draggable
                      onDragStart={() => setDragShowcaseIdx(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (
                          dragShowcaseIdx === null ||
                          dragShowcaseIdx === idx
                        ) {
                          setDragShowcaseIdx(null);
                          return;
                        }
                        const arr = [...draft.showcaseImages];
                        const [moved] = arr.splice(dragShowcaseIdx, 1);
                        arr.splice(idx, 0, moved);
                        setDraft((p) => ({ ...p, showcaseImages: arr }));
                        setDragShowcaseIdx(null);
                      }}
                      className="group relative cursor-grab overflow-hidden rounded-lg border border-brand-white/15"
                    >
                      <span className="absolute top-1.5 left-1.5 z-10 rounded-full bg-brand-charcoal/90 px-2 py-0.5 text-[10px] font-bold text-brand-sky ring-1 ring-brand-electric/40">
                        #{idx + 1}
                      </span>
                      <img
                        src={imgUrl}
                        alt=""
                        className="aspect-square w-full object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-brand-charcoal/85 px-1.5 py-1">
                        <div className="flex gap-1">
                          {idx > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                const arr = [...draft.showcaseImages];
                                [arr[idx - 1], arr[idx]] = [
                                  arr[idx],
                                  arr[idx - 1],
                                ];
                                setDraft((p) => ({
                                  ...p,
                                  showcaseImages: arr,
                                }));
                              }}
                              className="text-[10px] text-brand-sky"
                            >
                              ←
                            </button>
                          )}
                          {idx < draft.showcaseImages.length - 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                const arr = [...draft.showcaseImages];
                                [arr[idx + 1], arr[idx]] = [
                                  arr[idx],
                                  arr[idx + 1],
                                ];
                                setDraft((p) => ({
                                  ...p,
                                  showcaseImages: arr,
                                }));
                              }}
                              className="text-[10px] text-brand-sky"
                            >
                              →
                            </button>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((p) => ({
                              ...p,
                              showcaseImages: p.showcaseImages.filter(
                                (_, i) => i !== idx
                              ),
                            }))
                          }
                          className="text-[10px] font-bold text-brand-orange"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          TAB 2: STRATEGIC STORYTELLING & BRAND UNDERSTANDING
          ==================================================================== */}
      {editorTab === "strategy" && (
        <div className="space-y-5 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-6">
          <p className="text-xs text-brand-white/70">
            Fill in only the sections relevant to this project. Empty fields are
            automatically omitted on the public case study page so every project
            can follow its own narrative structure.
          </p>

          {(
            [
              ["descriptionEn", "descriptionAr", "Extended Overview"],
              ["challengeEn", "challengeAr", "01. Project Challenge"],
              [
                "researchEn",
                "researchAr",
                "02. Brand Understanding & Research",
              ],
              ["conceptEn", "conceptAr", "03. Creative Concept"],
              [
                "creativeDirectionEn",
                "creativeDirectionAr",
                "04. Creative Direction",
              ],
              ["artDirectionEn", "artDirectionAr", "05. Art Direction"],
              ["executionEn", "executionAr", "06. Design Execution"],
              ["resultsEn", "resultsAr", "07. Results (When Available)"],
            ] as const
          ).map(([enKey, arKey, title]) => (
            <div
              key={enKey}
              className="grid gap-4 border-t border-brand-white/10 pt-4 sm:grid-cols-2"
            >
              <div>
                <label className="block text-xs font-semibold text-brand-sky">
                  {title} (EN)
                </label>
                <textarea
                  rows={3}
                  value={draft[enKey]}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, [enKey]: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2 text-xs text-brand-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-brand-sky">
                  {title} (AR — RTL)
                </label>
                <textarea
                  rows={3}
                  dir="rtl"
                  value={draft[arKey]}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, [arKey]: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2 text-xs text-brand-white"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ====================================================================
          TAB 3: BEHANCE-STYLE VISUAL CASE STUDY BLOCK BUILDER
          ==================================================================== */}
      {editorTab === "builder" && (
        <div className="space-y-6">
          {/* Bulk Add Images Directly Into Project */}
          <div className="rounded-2xl border border-brand-electric/35 bg-brand-indigo/25 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold tracking-wider text-brand-sky uppercase">
                  {t(
                    "Bulk Add Images into Project (Instant Preview)",
                    "إضافة صور متعددة للمشروع دفعة واحدة (معاينة فورية)"
                  )}
                </p>
                <FieldHelp
                  en="Select multiple images at once. They appear immediately in numbered order and in the Live Preview — reorder, replace, or remove before saving once."
                  ar="اختر عدة صور دفعة واحدة. ستظهر فوراً بأرقام الترتيب وفي المعاينة الحية — رتّب أو بدّل أو احذف قبل الحفظ مرة واحدة."
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={bulkTargetMode}
                  onChange={(e) =>
                    setBulkTargetMode(
                      e.target.value as
                        | "FULL_WIDTH_IMAGE"
                        | "IMAGE_GALLERY_2"
                        | "IMAGE_GALLERY_3"
                        | "LARGE_IMAGE"
                    )
                  }
                  className="rounded-xl border border-brand-white/20 bg-brand-charcoal px-3 py-2 text-xs text-brand-white"
                >
                  <option value="FULL_WIDTH_IMAGE">
                    {t("Full-Width Presentation Boards", "لوحات بعرض الشاشة الكامل")}
                  </option>
                  <option value="IMAGE_GALLERY_2">
                    {t("2-Column Image Gallery Grid", "معرض صور من عمودين")}
                  </option>
                  <option value="IMAGE_GALLERY_3">
                    {t("3-Column Image Gallery Grid", "معرض صور من ٣ أعمدة")}
                  </option>
                  <option value="LARGE_IMAGE">
                    {t("Large Framed Images", "صور كبيرة بإطار")}
                  </option>
                </select>

                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-brand-orange px-4 py-2 text-xs font-semibold text-brand-white hover:bg-brand-electric">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{t("Bulk Select Images", "اختيار صور متعددة")}</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.length) {
                        bulkAddImagesToProject(e.target.files);
                        e.target.value = "";
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Add Block Palette */}
          <div className="rounded-2xl border border-brand-white/12 bg-brand-indigo/25 p-5">
            <p className="text-xs font-bold tracking-wider text-brand-sky uppercase">
              {t("Add Case Study Visual Block", "إضافة قسم بصري أو نصي")}
            </p>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
              {BLOCK_TYPE_CATALOG.map((cat) => (
                <button
                  key={cat.type}
                  type="button"
                  onClick={() => addCaseStudyBlock(cat.type)}
                  className="flex flex-col items-start rounded-xl border border-brand-white/15 bg-brand-charcoal/80 p-3 text-left transition-colors hover:border-brand-orange"
                >
                  <span className="flex items-center gap-1.5 text-xs font-bold text-brand-white">
                    {cat.type.includes("VIDEO") ? (
                      <Video className="h-3.5 w-3.5 text-brand-orange" />
                    ) : cat.type.includes("TEXT") ||
                      cat.type.includes("HEADING") ? (
                      <Type className="h-3.5 w-3.5 text-brand-sky" />
                    ) : cat.type.includes("GALLERY") ||
                      cat.type.includes("MULTI") ? (
                      <LayoutGrid className="h-3.5 w-3.5 text-brand-electric" />
                    ) : (
                      <ImageIcon className="h-3.5 w-3.5 text-brand-electric" />
                    )}
                    <span>{cat.label}</span>
                  </span>
                  <span className="mt-1 text-[10px] leading-snug text-brand-white/60">
                    {cat.hint}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Active Blocks Stack (Drag-and-Drop Reorderable) */}
          {draft.blocks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-brand-white/20 p-12 text-center text-xs text-brand-white/65">
              Click any block type above to build a custom Behance-style case
              study layout. Drag blocks or images to reorder them freely.
            </div>
          ) : (
            <div className="space-y-4">
              {draft.blocks.map((block, bIdx) => {
                const needsText = [
                  "TEXT_SECTION",
                  "HEADING_SUBHEADING",
                  "IMAGE_AND_TEXT",
                  "BACKGROUND_SECTION",
                  "IMAGE_GALLERY",
                  "VIDEO_EMBED",
                ].includes(block.type);

                const needsImages = block.type !== "TEXT_SECTION" &&
                  block.type !== "HEADING_SUBHEADING" &&
                  block.type !== "VIDEO_EMBED";

                return (
                  <div
                    key={block.id}
                    draggable
                    onDragStart={() => setDragBlockIdx(bIdx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => handleBlockDrop(bIdx, e)}
                    className={cn(
                      "rounded-2xl border bg-brand-white/[0.03] p-5 transition-colors",
                      dragBlockIdx === bIdx
                        ? "border-brand-orange opacity-65"
                        : "border-brand-white/15"
                    )}
                  >
                    {/* Block Toolbar */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-white/10 pb-3.5">
                      <div className="flex items-center gap-2.5">
                        <GripVertical className="h-4 w-4 cursor-grab text-brand-white/45" />
                        <span className="rounded-full bg-brand-indigo px-2.5 py-0.5 text-[10px] font-bold text-brand-sky">
                          #{bIdx + 1} · {block.type.replace(/_/g, " ")}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={block.surfaceTheme}
                          onChange={(e) =>
                            updateBlock(block.id, {
                              surfaceTheme: e.target
                                .value as BlockSurfaceTheme,
                            })
                          }
                          className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-2.5 py-1 text-[11px] text-brand-white"
                        >
                          <option value="charcoal">Surface: Charcoal</option>
                          <option value="indigo">Surface: Indigo</option>
                          <option value="white">Surface: White</option>
                        </select>

                        <select
                          value={block.spacing}
                          onChange={(e) =>
                            updateBlock(block.id, {
                              spacing: e.target.value as BlockSpacingMode,
                            })
                          }
                          className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-2.5 py-1 text-[11px] text-brand-white"
                        >
                          <option value="seamless">
                            Seamless (Behance 0-Gap)
                          </option>
                          <option value="compact">Compact Padding</option>
                          <option value="normal">Editorial Padding</option>
                        </select>

                        {block.type === "IMAGE_AND_TEXT" && (
                          <select
                            value={block.mediaSide || "start"}
                            onChange={(e) =>
                              updateBlock(block.id, {
                                mediaSide: e.target.value as "start" | "end",
                              })
                            }
                            className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-2.5 py-1 text-[11px] text-brand-white"
                          >
                            <option value="start">Image First</option>
                            <option value="end">Text First</option>
                          </select>
                        )}

                        {block.type === "IMAGE_GALLERY" && (
                          <select
                            value={block.columns || 2}
                            onChange={(e) =>
                              updateBlock(block.id, {
                                columns: Number(e.target.value) as 2 | 3,
                              })
                            }
                            className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-2.5 py-1 text-[11px] text-brand-white"
                          >
                            <option value={2}>2 Columns</option>
                            <option value={3}>3 Columns</option>
                          </select>
                        )}

                        <button
                          type="button"
                          disabled={bIdx === 0}
                          onClick={() => moveBlock(bIdx, -1)}
                          className="rounded-lg border border-brand-white/15 p-1.5 disabled:opacity-30"
                        >
                          <ChevronUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={bIdx === draft.blocks.length - 1}
                          onClick={() => moveBlock(bIdx, 1)}
                          className="rounded-lg border border-brand-white/15 p-1.5 disabled:opacity-30"
                        >
                          <ChevronDown className="h-3.5 w-3.5" />
                        </button>

                        {confirmRemoveKey === block.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setDraft((p) => ({
                                  ...p,
                                  blocks: p.blocks.filter(
                                    (b) => b.id !== block.id
                                  ),
                                }));
                                setConfirmRemoveKey(null);
                              }}
                              className="rounded-lg bg-brand-orange px-2.5 py-1 text-[11px] font-bold text-brand-white"
                            >
                              Confirm Remove
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmRemoveKey(null)}
                              className="text-[11px] text-brand-white/60"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveKey(block.id)}
                            className="rounded-lg border border-brand-orange/35 p-1.5 text-brand-orange hover:bg-brand-orange hover:text-brand-white"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Text Fields for Text-Capable Blocks */}
                    {needsText && (
                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="block text-[11px] text-brand-sky">
                            Heading (EN)
                          </label>
                          <input
                            type="text"
                            value={block.headingEn || ""}
                            onChange={(e) =>
                              updateBlock(block.id, {
                                headingEn: e.target.value,
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-brand-sky">
                            العنوان (AR — RTL)
                          </label>
                          <input
                            type="text"
                            dir="rtl"
                            value={block.headingAr || ""}
                            onChange={(e) =>
                              updateBlock(block.id, {
                                headingAr: e.target.value,
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                          />
                        </div>

                        {block.type === "HEADING_SUBHEADING" ? (
                          <>
                            <div>
                              <label className="block text-[11px] text-brand-white/70">
                                Subheading (EN)
                              </label>
                              <textarea
                                rows={2}
                                value={block.subheadingEn || ""}
                                onChange={(e) =>
                                  updateBlock(block.id, {
                                    subheadingEn: e.target.value,
                                  })
                                }
                                className="mt-1 w-full rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] text-brand-white/70">
                                العنوان الفرعي (AR)
                              </label>
                              <textarea
                                rows={2}
                                dir="rtl"
                                value={block.subheadingAr || ""}
                                onChange={(e) =>
                                  updateBlock(block.id, {
                                    subheadingAr: e.target.value,
                                  })
                                }
                                className="mt-1 w-full rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                              />
                            </div>
                          </>
                        ) : (
                          block.type !== "IMAGE_GALLERY" &&
                          block.type !== "VIDEO_EMBED" && (
                            <>
                              <div>
                                <label className="block text-[11px] text-brand-white/70">
                                  Body Copy (EN)
                                </label>
                                <textarea
                                  rows={3}
                                  value={block.bodyEn || ""}
                                  onChange={(e) =>
                                    updateBlock(block.id, {
                                      bodyEn: e.target.value,
                                    })
                                  }
                                  className="mt-1 w-full rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] text-brand-white/70">
                                  النص التفصيلي (AR — RTL)
                                </label>
                                <textarea
                                  rows={3}
                                  dir="rtl"
                                  value={block.bodyAr || ""}
                                  onChange={(e) =>
                                    updateBlock(block.id, {
                                      bodyAr: e.target.value,
                                    })
                                  }
                                  className="mt-1 w-full rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white"
                                />
                              </div>
                            </>
                          )
                        )}
                      </div>
                    )}

                    {/* Video Block Controls */}
                    {block.type === "VIDEO_EMBED" && (
                      <div className="mt-4 space-y-3 rounded-xl border border-brand-white/12 bg-brand-charcoal/70 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <label className="text-xs font-semibold text-brand-sky">
                            Video URL (YouTube, Vimeo, or Uploaded MP4/WebM)
                          </label>
                          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-brand-electric px-3 py-1.5 text-xs font-semibold text-brand-white hover:bg-brand-orange">
                            <Upload className="h-3.5 w-3.5" />
                            <span>Upload MP4/WebM</span>
                            <input
                              type="file"
                              accept="video/mp4,video/webm"
                              className="hidden"
                              onChange={async (e) => {
                                const files = e.target.files;
                                if (!files?.length) return;
                                const urls = await onUploadFiles(
                                  files,
                                  "project"
                                );
                                e.target.value = "";
                                if (urls[0]) {
                                  updateBlock(block.id, { videoUrl: urls[0] });
                                }
                              }}
                            />
                          </label>
                        </div>
                        <input
                          type="text"
                          placeholder="https://www.youtube.com/watch?v=... or /media/uploads/reel.mp4"
                          value={block.videoUrl || ""}
                          onChange={(e) =>
                            updateBlock(block.id, { videoUrl: e.target.value })
                          }
                          className="w-full rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-2 text-xs text-brand-white"
                        />
                        <label className="inline-flex items-center gap-2 text-xs text-brand-white/80">
                          <input
                            type="checkbox"
                            checked={Boolean(block.autoplayLoop)}
                            onChange={(e) =>
                              updateBlock(block.id, {
                                autoplayLoop: e.target.checked,
                              })
                            }
                            className="accent-brand-orange"
                          />
                          <span>
                            Autoplay muted loop (ideal for motion design reels)
                          </span>
                        </label>
                      </div>
                    )}

                    {/* Images Upload, Drag-Reorder, Replace, & Remove With Confirmation */}
                    {(needsImages || block.type === "BACKGROUND_SECTION") && (
                      <div className="mt-4 space-y-3 rounded-xl border border-brand-white/12 bg-brand-charcoal/70 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-brand-sky">
                            Block Images ({block.images.length}) — Drag thumbnails
                            to reorder
                          </span>
                          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-brand-electric px-3 py-1.5 text-xs font-semibold text-brand-white hover:bg-brand-orange">
                            <Upload className="h-3.5 w-3.5" />
                            <span>Upload Image(s)</span>
                            <input
                              type="file"
                              accept="image/*"
                              multiple
                              className="hidden"
                              onChange={(e) => {
                                if (e.target.files?.length) {
                                  uploadImagesIntoBlock(
                                    block.id,
                                    e.target.files
                                  );
                                  e.target.value = "";
                                }
                              }}
                            />
                          </label>
                        </div>

                        {block.images.length > 0 && (
                          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {block.images.map((im, imIdx) => {
                              const confirmKey = `${block.id}:${im.id}`;
                              return (
                                <div
                                  key={im.id}
                                  draggable
                                  onDragStart={(e) => {
                                    e.stopPropagation();
                                    setDragImgState({
                                      blockId: block.id,
                                      imgIdx: imIdx,
                                    });
                                  }}
                                  onDragOver={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                  }}
                                  onDrop={(e) =>
                                    handleBlockImageDrop(block.id, imIdx, e)
                                  }
                                  className="space-y-2 rounded-xl border border-brand-white/15 bg-brand-charcoal p-2.5"
                                >
                                  <div className="relative aspect-[16/10] overflow-hidden rounded-lg">
                                    <span className="absolute top-1.5 left-1.5 z-10 rounded-full bg-brand-charcoal/90 px-2 py-0.5 text-[10px] font-bold text-brand-sky ring-1 ring-brand-electric/40">
                                      #{imIdx + 1}
                                    </span>
                                    <img
                                      src={im.url}
                                      alt={im.altEn}
                                      className="h-full w-full object-cover"
                                    />
                                  </div>

                                  <input
                                    type="text"
                                    placeholder="Caption EN (optional)"
                                    value={im.captionEn || ""}
                                    onChange={(e) =>
                                      updateBlock(block.id, {
                                        images: block.images.map((x) =>
                                          x.id === im.id
                                            ? {
                                                ...x,
                                                captionEn: e.target.value,
                                              }
                                            : x
                                        ),
                                      })
                                    }
                                    className="w-full rounded border border-brand-white/12 bg-brand-charcoal px-2 py-1 text-[11px] text-brand-white"
                                  />
                                  <input
                                    type="text"
                                    dir="rtl"
                                    placeholder="وصف الصورة بالعربية (اختياري)"
                                    value={im.captionAr || ""}
                                    onChange={(e) =>
                                      updateBlock(block.id, {
                                        images: block.images.map((x) =>
                                          x.id === im.id
                                            ? {
                                                ...x,
                                                captionAr: e.target.value,
                                              }
                                            : x
                                        ),
                                      })
                                    }
                                    className="w-full rounded border border-brand-white/12 bg-brand-charcoal px-2 py-1 text-[11px] text-brand-white"
                                  />

                                  <div className="flex items-center justify-between pt-1">
                                    <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-brand-sky hover:text-brand-white">
                                      <RefreshCw className="h-3 w-3" />
                                      <span>Replace</span>
                                      <input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={(e) => {
                                          const f = e.target.files?.[0];
                                          e.target.value = "";
                                          if (f) {
                                            replaceBlockImage(
                                              block.id,
                                              im.id,
                                              f
                                            );
                                          }
                                        }}
                                      />
                                    </label>

                                    {confirmRemoveKey === confirmKey ? (
                                      <div className="flex items-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            updateBlock(block.id, {
                                              images: block.images.filter(
                                                (x) => x.id !== im.id
                                              ),
                                            });
                                            setConfirmRemoveKey(null);
                                          }}
                                          className="rounded bg-brand-orange px-2 py-0.5 text-[10px] font-bold text-brand-white"
                                        >
                                          Confirm
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setConfirmRemoveKey(null)
                                          }
                                          className="text-[10px] text-brand-white/60"
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setConfirmRemoveKey(confirmKey)
                                        }
                                        className="text-[11px] font-semibold text-brand-orange hover:underline"
                                      >
                                        Remove
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ====================================================================
          TAB 4: INDEPENDENT PROJECT SEO
          ==================================================================== */}
      {editorTab === "seo" && (
        <div className="space-y-4 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-brand-sky">
                SEO Title (EN)
              </label>
              <input
                type="text"
                placeholder={draft.titleEn}
                value={draft.seoTitleEn}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, seoTitleEn: e.target.value }))
                }
                className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2.5 text-xs text-brand-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-sky">
                عنوان SEO (AR — RTL)
              </label>
              <input
                type="text"
                dir="rtl"
                placeholder={draft.titleAr}
                value={draft.seoTitleAr}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, seoTitleAr: e.target.value }))
                }
                className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2.5 text-xs text-brand-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-sky">
                Meta Description (EN)
              </label>
              <textarea
                rows={3}
                placeholder={draft.summaryEn}
                value={draft.seoDescEn}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, seoDescEn: e.target.value }))
                }
                className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2.5 text-xs text-brand-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-sky">
                وصف محركات البحث (AR — RTL)
              </label>
              <textarea
                rows={3}
                dir="rtl"
                placeholder={draft.summaryAr}
                value={draft.seoDescAr}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, seoDescAr: e.target.value }))
                }
                className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2.5 text-xs text-brand-white"
              />
            </div>
          </div>
        </div>
      )}

      {editorTab === "preview" && (
        <ProjectLivePreviewPane project={draft} />
      )}
        </div>

        {splitPreview && editorTab !== "preview" && (
          <div className="xl:col-span-6 xl:sticky xl:top-[148px]">
            <ProjectLivePreviewPane project={draft} />
          </div>
        )}
      </div>
    </div>
  );
}
