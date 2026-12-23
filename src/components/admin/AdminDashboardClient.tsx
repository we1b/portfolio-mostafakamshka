"use client";

import { useMemo, useState, type ChangeEvent, type DragEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Database,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  FolderKanban,
  GripVertical,
  Layers,
  LayoutDashboard,
  LogOut,
  Plus,
  Save,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { ProjectCaseStudyEditor } from "./ProjectCaseStudyEditor";
import { WebsitePagesEditor } from "./WebsitePagesEditor";
import { InteractiveProjectShowcase } from "@/components/showcase/InteractiveProjectShowcase";
import { cn } from "@/lib/utils";
import type {
  CmsMediaCategory,
  CmsProject,
  CmsStoreData,
  ProjectPublishStatus,
  SystemIntegrationStatus,
} from "@/types/cms";
import type {
  HeroExperienceConfig,
  HeroPoseCategory,
  HeroTransitionMode,
} from "@/types/hero";

type AdminSection =
  | "overview"
  | "projects"
  | "showcase"
  | "pages"
  | "hero-media";

interface AdminDashboardClientProps {
  adminEmail: string;
  initialStore: CmsStoreData;
  integrationStatus: SystemIntegrationStatus;
}

export function AdminDashboardClient({
  adminEmail,
  initialStore,
  integrationStatus,
}: AdminDashboardClientProps) {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<AdminSection>("overview");
  const [store, setStore] = useState<CmsStoreData>(initialStore);
  const [heroForm, setHeroForm] = useState<HeroExperienceConfig>(
    initialStore.heroConfig
  );

  // Projects List & Editor State
  const [editorOpen, setEditorOpen] = useState(false);
  const [activeEditProject, setActiveEditProject] =
    useState<CmsProject | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | ProjectPublishStatus>(
    "ALL"
  );
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [dragProjIdx, setDragProjIdx] = useState<number | null>(null);

  // Interactive Showcase Preview Locale Toggle
  const [showcasePreviewLocale, setShowcasePreviewLocale] = useState<
    "en" | "ar"
  >("en");

  // Media Alt Text & Delete Confirmation
  const [mediaAltEdits, setMediaAltEdits] = useState<
    Record<string, { altEn: string; altAr: string }>
  >({});
  const [confirmMediaDeleteId, setConfirmMediaDeleteId] = useState<
    string | null
  >(null);

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const showNotice = (type: "success" | "error", message: string) => {
    setNotice({ type, message });
  };

  const syncStore = (next: CmsStoreData) => {
    setStore(next);
    setHeroForm(next.heroConfig);
  };

  const handleLogout = async () => {
    setBusy(true);
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  };

  // --- MEDIA UPLOAD HELPERS ---
  const uploadMultipleFiles = async (
    files: FileList | File[],
    category: CmsMediaCategory
  ): Promise<string[]> => {
    const list = Array.from(files);
    if (list.length === 0) return [];
    setBusy(true);
    setNotice(null);
    const urls: string[] = [];

    try {
      for (const file of list) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("category", category);
        fd.append("altEn", file.name);
        fd.append("altAr", file.name);

        const res = await fetch("/api/admin/media", {
          method: "POST",
          body: fd,
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
          media?: { url: string };
          store?: CmsStoreData;
        };

        if (!res.ok || !data.ok || !data.media || !data.store) {
          showNotice("error", data.error || `Failed uploading ${file.name}`);
        } else {
          urls.push(data.media.url);
          syncStore(data.store);
        }
      }

      if (urls.length > 0) {
        showNotice(
          "success",
          `Uploaded ${urls.length} media file(s) successfully.`
        );
      }
      return urls;
    } catch {
      showNotice("error", "Network error during media upload.");
      return urls;
    } finally {
      setBusy(false);
    }
  };

  const uploadSingleFile = async (
    file: File,
    category: CmsMediaCategory
  ): Promise<string | null> => {
    const urls = await uploadMultipleFiles([file], category);
    return urls[0] || null;
  };

  // --- CMS SECTION PATCH ---
  const saveCmsSection = async (
    section:
      | "globalSettings"
      | "pageHome"
      | "pageWork"
      | "pageAbout"
      | "pageMethodology"
      | "pageContact"
      | "heroConfig"
      | "categories",
    payload: unknown,
    label: string
  ) => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/cms", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section, payload }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        store?: CmsStoreData;
      };
      if (!res.ok || !data.ok || !data.store) {
        showNotice("error", data.error || `Could not save ${label}.`);
        return;
      }
      syncStore(data.store);
      showNotice("success", `${label} saved and live on public website.`);
    } catch {
      showNotice("error", `Network error while saving ${label}.`);
    } finally {
      setBusy(false);
    }
  };

  // --- PROJECT ACTIONS ---
  const handleSaveProjectFromEditor = async (
    payload: Omit<CmsProject, "id" | "createdAt" | "updatedAt">,
    targetStatus?: ProjectPublishStatus
  ): Promise<CmsProject | null> => {
    setBusy(true);
    setNotice(null);
    const body = targetStatus ? { ...payload, status: targetStatus } : payload;

    try {
      const endpoint = activeEditProject
        ? `/api/admin/projects/${activeEditProject.id}`
        : "/api/admin/projects";
      const method = activeEditProject ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        project?: CmsProject;
        store?: CmsStoreData;
      };

      if (!res.ok || !data.ok || !data.project || !data.store) {
        showNotice("error", data.error || "Failed to save project.");
        return null;
      }

      syncStore(data.store);
      setActiveEditProject(data.project);
      showNotice(
        "success",
        data.project.status === "PUBLISHED"
          ? `Project "${data.project.titleEn}" published live at /work/${data.project.slug}.`
          : `Draft "${data.project.titleEn}" saved.`
      );
      return data.project;
    } catch {
      showNotice("error", "Network error while saving project.");
      return null;
    } finally {
      setBusy(false);
    }
  };

  const handlePatchProjectQuick = async (
    id: string,
    patch: Partial<CmsProject>,
    msg: string
  ) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/projects/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        store?: CmsStoreData;
      };
      if (res.ok && data.store) {
        syncStore(data.store);
        showNotice("success", msg);
      } else {
        showNotice("error", data.error || "Update failed.");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDuplicateProject = async (id: string) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/projects/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "duplicate" }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        store?: CmsStoreData;
      };
      if (res.ok && data.store) {
        syncStore(data.store);
        showNotice("success", "Project duplicated as a new Draft.");
      } else {
        showNotice("error", data.error || "Could not duplicate project.");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteProject = async (id: string) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/projects/${id}`, {
        method: "DELETE",
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        store?: CmsStoreData;
      };
      if (res.ok && data.store) {
        syncStore(data.store);
        setConfirmDeleteId(null);
        showNotice("success", "Project deleted.");
      } else {
        showNotice("error", data.error || "Could not delete project.");
      }
    } finally {
      setBusy(false);
    }
  };

  const persistProjectOrder = async (
    orderedIds: string[],
    mode: "portfolio" | "showcase"
  ) => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/projects", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds, mode }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        store?: CmsStoreData;
      };
      if (res.ok && data.store) {
        syncStore(data.store);
      }
    } finally {
      setBusy(false);
    }
  };

  // --- HERO UPLOAD ---
  const handleUploadHeroPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;
    const urls = await uploadMultipleFiles(files, "hero");
    e.target.value = "";
    if (urls.length === 0) return;

    const added = urls.map((url, idx) => ({
      id: `hero-scene-${Date.now()}-${idx}`,
      title: `Portrait Scene ${heroForm.scenes.length + idx + 1}`,
      poseType: "MEDIUM_PORTRAIT" as HeroPoseCategory,
      imageUrl: url,
      altEn: "Mustafa Kamshka studio portrait",
      altAr: "صورة شخصية لمصطفى كمشكاة",
      enabled: true,
      isInitial: false,
      sortOrder: heroForm.scenes.length + idx,
      scrollStart: 0,
      scrollEnd: 1,
      zoomFrom: 1.04,
      zoomTo: 2.0,
      transitionDuration: 0.24,
      compositionEn: {
        focalX: 50,
        focalY: 20,
        panXPercent: 15,
        panYPercent: 2,
        mobileFocalY: 20,
        textSide: "start" as const,
      },
      compositionAr: {
        focalX: 50,
        focalY: 20,
        panXPercent: -15,
        panYPercent: 2,
        mobileFocalY: 20,
        textSide: "start" as const,
      },
    }));

    const nextHero: HeroExperienceConfig = {
      ...heroForm,
      showTelemetryHud: false,
      scenes: [...heroForm.scenes, ...added],
    };
    setHeroForm(nextHero);
    await saveCmsSection("heroConfig", nextHero, "Hero Photography Sequence");
  };

  // --- FILTERED PROJECTS ---
  const orderedProjects = useMemo(
    () => [...store.projects].sort((a, b) => a.sortOrder - b.sortOrder),
    [store.projects]
  );

  const filteredProjects = useMemo(() => {
    return orderedProjects.filter((p) => {
      if (statusFilter !== "ALL" && p.status !== statusFilter) return false;
      if (categoryFilter !== "ALL" && p.categorySlug !== categoryFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          p.titleEn.toLowerCase().includes(q) ||
          p.titleAr.toLowerCase().includes(q) ||
          p.clientEn.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orderedProjects, statusFilter, categoryFilter, searchQuery]);

  const showcaseSortedProjects = useMemo(
    () => [...store.projects].sort((a, b) => a.showcaseOrder - b.showcaseOrder),
    [store.projects]
  );

  const totalProjects = store.projects.length;
  const publishedProjects = store.projects.filter(
    (p) => p.status === "PUBLISHED"
  ).length;
  const draftProjects = store.projects.filter(
    (p) => p.status === "DRAFT"
  ).length;

  const navItems: Array<{
    id: AdminSection;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    {
      id: "projects",
      label: "Projects (Behance CMS)",
      icon: FolderKanban,
      badge: totalProjects,
    },
    {
      id: "showcase",
      label: "Interactive Showcase",
      icon: Layers,
      badge: store.projects.filter((p) => p.inShowcase).length,
    },
    { id: "pages", label: "Website Pages", icon: FileText },
    {
      id: "hero-media",
      label: "Hero Photos & Media",
      icon: Camera,
      badge: store.media.length,
    },
  ];

  const handlePortfolioDrop = async (targetIdx: number, e: DragEvent) => {
    e.preventDefault();
    if (dragProjIdx === null || dragProjIdx === targetIdx) {
      setDragProjIdx(null);
      return;
    }
    const list = [...orderedProjects];
    const [moved] = list.splice(dragProjIdx, 1);
    list.splice(targetIdx, 0, moved);
    setDragProjIdx(null);
    await persistProjectOrder(
      list.map((p) => p.id),
      "portfolio"
    );
  };

  return (
    <div className="min-h-screen bg-brand-charcoal text-brand-white">
      {/* Top Studio Header */}
      <header className="sticky top-0 z-30 border-b border-brand-white/12 bg-brand-charcoal/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-brand-electric/50 bg-brand-indigo text-xs font-bold text-brand-white">
              MK
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-brand-white">
                  {store.globalSettings.studioNameEn}
                </span>
                <span className="rounded-full bg-brand-orange px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-brand-white uppercase">
                  Studio CMS
                </span>
              </div>
              <p className="text-xs text-brand-white/60">{adminEmail}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href="/?preview=1"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-brand-electric/45 bg-brand-indigo/40 px-3.5 py-2 text-xs font-semibold text-brand-sky hover:bg-brand-electric hover:text-brand-white"
            >
              <span>Preview Drafts on Site</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-brand-white/20 px-3.5 py-2 text-xs font-semibold text-brand-white/85 hover:border-brand-sky"
            >
              <span>Public Site (EN)</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            <a
              href="/ar"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-brand-white/20 px-3.5 py-2 text-xs font-semibold text-brand-white/85 hover:border-brand-sky"
            >
              <span>الموقع (AR)</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            <button
              type="button"
              onClick={handleLogout}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-full border border-brand-orange/45 bg-brand-orange/15 px-3.5 py-2 text-xs font-semibold text-brand-orange hover:bg-brand-orange hover:text-brand-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1440px] gap-8 px-6 py-8 lg:grid-cols-12">
        {/* Sidebar */}
        <aside className="lg:col-span-3">
          <nav
            aria-label="CMS Navigation"
            className="space-y-1.5 rounded-2xl border border-brand-white/12 bg-brand-indigo/25 p-3"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setEditorOpen(false);
                    setNotice(null);
                  }}
                  className={cn(
                    "flex w-full items-center justify-between rounded-xl px-3.5 py-3 text-left text-xs font-semibold transition-colors",
                    active
                      ? "bg-brand-indigo text-brand-white shadow-md ring-1 ring-brand-electric/50"
                      : "text-brand-white/75 hover:bg-brand-white/5 hover:text-brand-white"
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={cn(
                        "h-4 w-4",
                        active ? "text-brand-orange" : "text-brand-sky"
                      )}
                    />
                    <span>{item.label}</span>
                  </span>
                  {typeof item.badge === "number" && (
                    <span className="rounded-full bg-brand-charcoal/80 px-2 py-0.5 text-[10px] font-bold text-brand-sky">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="mt-4 rounded-2xl border border-brand-electric/30 bg-brand-indigo/20 p-4 text-xs">
            <div className="flex items-center gap-2 font-bold text-brand-sky">
              <Database className="h-3.5 w-3.5 text-brand-electric" />
              <span>Live CMS Binding Active</span>
            </div>
            <p className="mt-2 leading-relaxed text-brand-white/75">
              All public pages (<code className="text-brand-sky">/</code>,{" "}
              <code className="text-brand-sky">/ar</code>,{" "}
              <code className="text-brand-sky">/work</code>,{" "}
              <code className="text-brand-sky">/about</code>,{" "}
              <code className="text-brand-sky">/methodology</code>,{" "}
              <code className="text-brand-sky">/contact</code>) read live from
              this CMS. Drafts never appear publicly.
            </p>
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="space-y-6 lg:col-span-9">
          {notice && (
            <div
              role="status"
              className={cn(
                "flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium",
                notice.type === "success"
                  ? "border-brand-electric bg-brand-indigo/60 text-brand-white"
                  : "border-brand-orange bg-brand-orange/20 text-brand-white"
              )}
            >
              <span className="flex items-center gap-2">
                {notice.type === "success" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-sky" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 text-brand-orange" />
                )}
                <span>{notice.message}</span>
              </span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                aria-label="Dismiss"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* ================================================================
              SECTION 1: OVERVIEW
              ================================================================ */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
                    Studio Command Center
                  </p>
                  <h1 className="mt-1 text-2xl font-bold text-brand-white sm:text-3xl">
                    CMS Overview
                  </h1>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setActiveEditProject(null);
                    setEditorOpen(true);
                    setActiveTab("projects");
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-5 py-2.5 text-xs font-semibold text-brand-white hover:bg-brand-electric"
                >
                  <Plus className="h-4 w-4" />
                  <span>New Case Study Project</span>
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-brand-white/12 bg-brand-indigo/25 p-5">
                  <p className="text-xs text-brand-white/70">Total Projects</p>
                  <p className="mt-2 text-3xl font-bold text-brand-white">
                    {totalProjects}
                  </p>
                </div>
                <div className="rounded-2xl border border-brand-white/12 bg-brand-indigo/25 p-5">
                  <p className="text-xs text-brand-white/70">Published Live</p>
                  <p className="mt-2 text-3xl font-bold text-brand-electric">
                    {publishedProjects}
                  </p>
                </div>
                <div className="rounded-2xl border border-brand-white/12 bg-brand-indigo/25 p-5">
                  <p className="text-xs text-brand-white/70">Private Drafts</p>
                  <p className="mt-2 text-3xl font-bold text-brand-orange">
                    {draftProjects}
                  </p>
                </div>
                <div className="rounded-2xl border border-brand-white/12 bg-brand-indigo/25 p-5">
                  <p className="text-xs text-brand-white/70">Media Assets</p>
                  <p className="mt-2 text-3xl font-bold text-brand-sky">
                    {store.media.length}
                  </p>
                </div>
              </div>

              {/* System Integration Matrix */}
              <div className="rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-6">
                <h2 className="text-base font-bold text-brand-white">
                  System & Architecture Status
                </h2>
                <div className="mt-4 divide-y divide-brand-white/10 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <span>Public Pages Connected to Live CMS Data</span>
                    <span className="rounded-full bg-brand-electric/20 px-3 py-0.5 font-semibold text-brand-sky">
                      Connected (EN & AR)
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <span>Behance Case Study Builder & Draft Preview</span>
                    <span className="rounded-full bg-brand-electric/20 px-3 py-0.5 font-semibold text-brand-sky">
                      Active
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <span>Interactive Layered-Card Showcase Engine</span>
                    <span className="rounded-full bg-brand-electric/20 px-3 py-0.5 font-semibold text-brand-sky">
                      Active
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <span>Local Atomic Persistence & Sharp WebP Uploads</span>
                    <span className="rounded-full bg-brand-electric/20 px-3 py-0.5 font-semibold text-brand-sky">
                      Active ({integrationStatus.localStorePath})
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <span>Cloud PostgreSQL / Cloudflare R2 (Production)</span>
                    <span className="rounded-full bg-brand-orange/20 px-3 py-0.5 font-semibold text-brand-orange">
                      {integrationStatus.postgresConfigured
                        ? "DATABASE_URL Ready"
                        : "Optional for Production Deployment"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Recent Activity */}
              <div className="rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-6">
                <h2 className="text-base font-bold text-brand-white">
                  Recent CMS Activity
                </h2>
                <div className="mt-4 space-y-2">
                  {store.activity.slice(0, 10).map((act) => (
                    <div
                      key={act.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-white/10 bg-brand-charcoal/70 px-4 py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-bold text-brand-sky">
                          {act.action}
                        </span>
                        <span className="mx-2 text-brand-white/30">·</span>
                        <span className="text-brand-white/80">{act.detail}</span>
                      </div>
                      <time className="text-[11px] text-brand-white/50">
                        {new Date(act.createdAt).toLocaleString()}
                      </time>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
              SECTION 2: PROJECTS MANAGER & BEHANCE CASE STUDY BUILDER
              ================================================================ */}
          {activeTab === "projects" && (
            <>
              {editorOpen ? (
                <ProjectCaseStudyEditor
                  initialProject={activeEditProject}
                  categories={store.categories}
                  mediaLibrary={store.media}
                  busy={busy}
                  onUploadFiles={uploadMultipleFiles}
                  onSaveProject={handleSaveProjectFromEditor}
                  onClose={() => {
                    setEditorOpen(false);
                    setActiveEditProject(null);
                  }}
                />
              ) : (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
                        Behance-Style Portfolio Management
                      </p>
                      <h1 className="mt-1 text-2xl font-bold text-brand-white">
                        Projects & Case Studies
                      </h1>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveEditProject(null);
                        setEditorOpen(true);
                      }}
                      className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-5 py-2.5 text-xs font-semibold text-brand-white hover:bg-brand-electric"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Create Project</span>
                    </button>
                  </div>

                  {/* Search & Filter Bar */}
                  <div className="grid gap-3 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-4 sm:grid-cols-12">
                    <div className="relative sm:col-span-6">
                      <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-brand-white/45" />
                      <input
                        type="text"
                        placeholder="Search by title, client, or slug..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full rounded-xl border border-brand-white/15 bg-brand-charcoal py-2 pr-3 pl-9 text-xs text-brand-white"
                      />
                    </div>
                    <select
                      value={statusFilter}
                      onChange={(e) =>
                        setStatusFilter(
                          e.target.value as "ALL" | ProjectPublishStatus
                        )
                      }
                      className="rounded-xl border border-brand-white/15 bg-brand-charcoal px-3 py-2 text-xs text-brand-white sm:col-span-3"
                    >
                      <option value="ALL">All Statuses</option>
                      <option value="PUBLISHED">Published Only</option>
                      <option value="DRAFT">Drafts Only</option>
                    </select>
                    <select
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      className="rounded-xl border border-brand-white/15 bg-brand-charcoal px-3 py-2 text-xs text-brand-white sm:col-span-3"
                    >
                      <option value="ALL">All Categories</option>
                      {store.categories.map((c) => (
                        <option key={c.id} value={c.slug}>
                          {c.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Projects List */}
                  {filteredProjects.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-brand-white/20 p-12 text-center">
                      <p className="text-base font-bold text-brand-white">
                        {store.projects.length === 0
                          ? "No Projects Created Yet"
                          : "No Matching Projects"}
                      </p>
                      <p className="mx-auto mt-2 max-w-md text-xs text-brand-white/65">
                        Click <strong>Create Project</strong> to upload your
                        real graphic design artwork and build a custom case
                        study.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredProjects.map((proj, idx) => (
                        <div
                          key={proj.id}
                          draggable
                          onDragStart={() => setDragProjIdx(idx)}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={(e) => handlePortfolioDrop(idx, e)}
                          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-4"
                        >
                          <div className="flex items-center gap-3.5">
                            <GripVertical className="h-4 w-4 cursor-grab text-brand-white/40" />
                            {proj.coverImageUrl ? (
                              <img
                                src={proj.coverImageUrl}
                                alt={proj.titleEn}
                                className="h-16 w-24 rounded-xl object-cover"
                              />
                            ) : (
                              <div className="flex h-16 w-24 items-center justify-center rounded-xl border border-brand-white/15 bg-brand-indigo/35 text-[10px] text-brand-sky">
                                No Cover
                              </div>
                            )}

                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-sm font-bold text-brand-white">
                                  {proj.titleEn}
                                </h3>
                                <span
                                  dir="rtl"
                                  className="text-xs font-semibold text-brand-sky"
                                >
                                  ({proj.titleAr})
                                </span>
                                <span
                                  className={cn(
                                    "rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase",
                                    proj.status === "PUBLISHED"
                                      ? "bg-brand-electric/25 text-brand-sky"
                                      : "bg-brand-orange/25 text-brand-orange"
                                  )}
                                >
                                  {proj.status}
                                </span>
                                {proj.featured && (
                                  <span className="rounded-full bg-brand-indigo px-2 py-0.5 text-[10px] font-semibold text-brand-sky">
                                    Featured
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 text-xs text-brand-white/60">
                                {proj.categoryEn} · {proj.year} ·{" "}
                                {proj.blocks.length} case-study block(s) ·
                                /work/{proj.slug}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {/* Reorder Buttons */}
                            <button
                              type="button"
                              disabled={idx === 0 || busy}
                              onClick={() => {
                                const list = [...orderedProjects];
                                const realIdx = list.findIndex(
                                  (x) => x.id === proj.id
                                );
                                if (realIdx > 0) {
                                  [list[realIdx - 1], list[realIdx]] = [
                                    list[realIdx],
                                    list[realIdx - 1],
                                  ];
                                  persistProjectOrder(
                                    list.map((x) => x.id),
                                    "portfolio"
                                  );
                                }
                              }}
                              title="Move Up"
                              className="rounded-lg border border-brand-white/15 p-1.5 disabled:opacity-30"
                            >
                              <ChevronUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={
                                idx === filteredProjects.length - 1 || busy
                              }
                              onClick={() => {
                                const list = [...orderedProjects];
                                const realIdx = list.findIndex(
                                  (x) => x.id === proj.id
                                );
                                if (realIdx !== -1 && realIdx < list.length - 1) {
                                  [list[realIdx + 1], list[realIdx]] = [
                                    list[realIdx],
                                    list[realIdx + 1],
                                  ];
                                  persistProjectOrder(
                                    list.map((x) => x.id),
                                    "portfolio"
                                  );
                                }
                              }}
                              title="Move Down"
                              className="rounded-lg border border-brand-white/15 p-1.5 disabled:opacity-30"
                            >
                              <ChevronDown className="h-3.5 w-3.5" />
                            </button>

                            {/* Feature Toggle */}
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                handlePatchProjectQuick(
                                  proj.id,
                                  { featured: !proj.featured },
                                  proj.featured
                                    ? "Removed from Homepage Featured."
                                    : "Featured on Homepage."
                                )
                              }
                              title="Toggle Featured on Home"
                              className={cn(
                                "rounded-lg border p-1.5",
                                proj.featured
                                  ? "border-brand-orange bg-brand-orange/20 text-brand-orange"
                                  : "border-brand-white/15 text-brand-white/60"
                              )}
                            >
                              <Star className="h-3.5 w-3.5" />
                            </button>

                            {/* Preview Before Publishing */}
                            <a
                              href={`/work/${proj.slug}?preview=1`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-brand-white/20 px-2.5 py-1.5 text-xs font-semibold text-brand-white/85 hover:border-brand-sky"
                            >
                              <span>Preview</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>

                            {/* Publish / Unpublish */}
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                handlePatchProjectQuick(
                                  proj.id,
                                  {
                                    status:
                                      proj.status === "PUBLISHED"
                                        ? "DRAFT"
                                        : "PUBLISHED",
                                  },
                                  proj.status === "PUBLISHED"
                                    ? `"${proj.titleEn}" moved to Draft.`
                                    : `"${proj.titleEn}" published live.`
                                )
                              }
                              className="rounded-lg border border-brand-white/20 px-2.5 py-1.5 text-xs font-semibold text-brand-white hover:border-brand-electric"
                            >
                              {proj.status === "PUBLISHED"
                                ? "Unpublish"
                                : "Publish"}
                            </button>

                            {/* Duplicate */}
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleDuplicateProject(proj.id)}
                              title="Duplicate Project"
                              className="inline-flex items-center gap-1 rounded-lg border border-brand-white/20 px-2.5 py-1.5 text-xs text-brand-white/80 hover:border-brand-sky"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>

                            {/* Edit */}
                            <button
                              type="button"
                              onClick={() => {
                                setActiveEditProject(proj);
                                setEditorOpen(true);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-brand-indigo px-3 py-1.5 text-xs font-semibold text-brand-sky ring-1 ring-brand-electric/45 hover:bg-brand-electric hover:text-brand-white"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              <span>Edit</span>
                            </button>

                            {/* Delete with Confirmation */}
                            {confirmDeleteId === proj.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleDeleteProject(proj.id)}
                                  className="rounded-lg bg-brand-orange px-2.5 py-1.5 text-xs font-bold text-brand-white"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-1 text-xs text-brand-white/60"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(proj.id)}
                                aria-label={`Delete ${proj.titleEn}`}
                                className="rounded-lg border border-brand-orange/35 p-1.5 text-brand-orange hover:bg-brand-orange hover:text-brand-white"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* ================================================================
              SECTION 3: INTERACTIVE PROJECT SHOWCASE CMS & LIVE PREVIEW
              ================================================================ */}
          {activeTab === "showcase" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
                    Layered-Card Artwork Presentation
                  </p>
                  <h1 className="mt-1 text-2xl font-bold text-brand-white">
                    Interactive Project Showcase Manager
                  </h1>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowcasePreviewLocale("en")}
                    className={cn(
                      "rounded-full px-3.5 py-1.5 text-xs font-semibold",
                      showcasePreviewLocale === "en"
                        ? "bg-brand-electric text-brand-white"
                        : "border border-brand-white/20 text-brand-white/75"
                    )}
                  >
                    Preview EN (LTR)
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowcasePreviewLocale("ar")}
                    className={cn(
                      "rounded-full px-3.5 py-1.5 text-xs font-semibold",
                      showcasePreviewLocale === "ar"
                        ? "bg-brand-electric text-brand-white"
                        : "border border-brand-white/20 text-brand-white/75"
                    )}
                  >
                    معاينة AR (RTL)
                  </button>
                </div>
              </div>

              {/* Live Interactive GSAP Showcase Preview Right Inside /admin */}
              <div
                dir={showcasePreviewLocale === "ar" ? "rtl" : "ltr"}
                className="overflow-hidden"
              >
                <InteractiveProjectShowcase
                  projects={showcaseSortedProjects}
                  locale={showcasePreviewLocale}
                  eyebrow={
                    showcasePreviewLocale === "ar"
                      ? store.pages.home.showcase.label.ar
                      : store.pages.home.showcase.label.en
                  }
                  heading={
                    showcasePreviewLocale === "ar"
                      ? store.pages.home.showcase.heading.ar
                      : store.pages.home.showcase.heading.en
                  }
                  subheading={
                    showcasePreviewLocale === "ar"
                      ? store.pages.home.showcase.subheading.ar
                      : store.pages.home.showcase.subheading.en
                  }
                  isAdminInlinePreview
                />
              </div>

              {/* Showcase Projects Order, Toggle, Cover & Extra Preview Boards */}
              <div className="space-y-3 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-6">
                <h2 className="text-sm font-bold text-brand-sky">
                  Showcase Sequence & Artwork Assignment (
                  {showcaseSortedProjects.length})
                </h2>

                {showcaseSortedProjects.length === 0 ? (
                  <p className="text-xs text-brand-white/65">
                    Create projects in the <strong>Projects</strong> tab first
                    to arrange them in the showcase.
                  </p>
                ) : (
                  showcaseSortedProjects.map((proj, idx) => (
                    <div
                      key={proj.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-brand-white/12 bg-brand-charcoal/75 p-4"
                    >
                      <div className="flex items-center gap-3">
                        {proj.coverImageUrl ? (
                          <img
                            src={proj.coverImageUrl}
                            alt={proj.titleEn}
                            className="h-14 w-14 rounded-lg object-cover"
                          />
                        ) : (
                          <div className="flex h-14 w-14 items-center justify-center rounded-lg border border-brand-white/15 text-[10px] text-brand-white/50">
                            No Img
                          </div>
                        )}
                        <div>
                          <p className="text-xs font-bold text-brand-white">
                            {idx + 1}. {proj.titleEn}{" "}
                            <span className="text-brand-white/45">
                              ({proj.status})
                            </span>
                          </p>
                          <p className="text-[11px] text-brand-sky">
                            {1 + proj.showcaseImages.length} showcase board(s)
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-brand-electric/45 px-2.5 py-1.5 text-[11px] font-semibold text-brand-sky hover:bg-brand-electric hover:text-brand-white">
                          <Upload className="h-3 w-3" />
                          <span>+ Extra Board</span>
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            className="hidden"
                            onChange={async (e) => {
                              const files = e.target.files;
                              if (!files?.length) return;
                              const urls = await uploadMultipleFiles(
                                files,
                                "project"
                              );
                              e.target.value = "";
                              if (urls.length > 0) {
                                await handlePatchProjectQuick(
                                  proj.id,
                                  {
                                    showcaseImages: [
                                      ...proj.showcaseImages,
                                      ...urls,
                                    ],
                                  },
                                  "Added showcase preview artwork."
                                );
                              }
                            }}
                          />
                        </label>

                        <button
                          type="button"
                          disabled={idx === 0 || busy}
                          onClick={() => {
                            const arr = [...showcaseSortedProjects];
                            [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
                            persistProjectOrder(
                              arr.map((x) => x.id),
                              "showcase"
                            );
                          }}
                          className="rounded-lg border border-brand-white/15 p-1.5 disabled:opacity-30"
                        >
                          <ChevronUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={
                            idx === showcaseSortedProjects.length - 1 || busy
                          }
                          onClick={() => {
                            const arr = [...showcaseSortedProjects];
                            [arr[idx + 1], arr[idx]] = [arr[idx], arr[idx + 1]];
                            persistProjectOrder(
                              arr.map((x) => x.id),
                              "showcase"
                            );
                          }}
                          className="rounded-lg border border-brand-white/15 p-1.5 disabled:opacity-30"
                        >
                          <ChevronDown className="h-3.5 w-3.5" />
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            handlePatchProjectQuick(
                              proj.id,
                              { inShowcase: !proj.inShowcase },
                              proj.inShowcase
                                ? "Hidden from showcase."
                                : "Enabled in showcase."
                            )
                          }
                          className={cn(
                            "inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold",
                            proj.inShowcase
                              ? "border-brand-electric bg-brand-electric/20 text-brand-sky"
                              : "border-brand-white/15 text-brand-white/55"
                          )}
                        >
                          {proj.inShowcase ? (
                            <>
                              <Eye className="h-3.5 w-3.5" />
                              <span>In Showcase</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3.5 w-3.5" />
                              <span>Disabled</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ================================================================
              SECTION 4: COMPLETE WEBSITE PAGES CMS
              ================================================================ */}
          {activeTab === "pages" && (
            <WebsitePagesEditor
              pages={store.pages}
              globalSettings={store.globalSettings}
              categories={store.categories}
              busy={busy}
              onUploadSingle={uploadSingleFile}
              onSaveSection={saveCmsSection}
              onOpenHeroPhotosTab={() => setActiveTab("hero-media")}
            />
          )}

          {/* ================================================================
              SECTION 5: HERO PHOTOS SEQUENCE & MEDIA LIBRARY
              ================================================================ */}
          {activeTab === "hero-media" && (
            <div className="space-y-8">
              {/* Hero Scenes Manager */}
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
                      Fullscreen Scroll Camera Choreography
                    </p>
                    <h1 className="mt-1 text-2xl font-bold text-brand-white">
                      Personal Hero Photos & Media Library
                    </h1>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-brand-electric bg-brand-indigo/65 px-4 py-2.5 text-xs font-semibold text-brand-white hover:bg-brand-electric">
                      <Upload className="h-3.5 w-3.5" />
                      <span>Upload Hero Portrait(s)</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleUploadHeroPhoto}
                        className="hidden"
                      />
                    </label>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        saveCmsSection(
                          "heroConfig",
                          {
                            scrollDistanceVh: heroForm.scrollDistanceVh,
                            scrubSmoothness: heroForm.scrubSmoothness,
                            transitionMode: heroForm.transitionMode,
                            showTelemetryHud: false,
                            scenes: heroForm.scenes,
                          },
                          "Hero Photography Sequence"
                        )
                      }
                      className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-6 py-2.5 text-xs font-semibold text-brand-white hover:bg-brand-electric disabled:opacity-50"
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>Save Hero Sequence</span>
                    </button>
                  </div>
                </div>

                <div className="grid gap-4 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold text-brand-sky">
                      Transition Mode
                    </label>
                    <select
                      value={heroForm.transitionMode}
                      onChange={(e) =>
                        setHeroForm((p) => ({
                          ...p,
                          transitionMode: e.target.value as HeroTransitionMode,
                        }))
                      }
                      className="mt-2 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3 py-2 text-xs text-brand-white"
                    >
                      <option value="CROSSFADE_ZOOM">
                        Optical Crossfade + Camera Zoom
                      </option>
                      <option value="EDITORIAL_WIPE">
                        Directional Editorial Wipe
                      </option>
                      <option value="CAMERA_ZOOM">Depth Zoom Cut</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-brand-sky">
                      Scroll Distance ({heroForm.scrollDistanceVh}vh)
                    </label>
                    <input
                      type="range"
                      min={180}
                      max={520}
                      step={20}
                      value={heroForm.scrollDistanceVh}
                      onChange={(e) =>
                        setHeroForm((p) => ({
                          ...p,
                          scrollDistanceVh: Number(e.target.value),
                        }))
                      }
                      className="mt-3 w-full accent-brand-orange"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-brand-sky">
                      Scrub Smoothness ({heroForm.scrubSmoothness}s)
                    </label>
                    <input
                      type="range"
                      min={0.2}
                      max={2.0}
                      step={0.05}
                      value={heroForm.scrubSmoothness}
                      onChange={(e) =>
                        setHeroForm((p) => ({
                          ...p,
                          scrubSmoothness: Number(e.target.value),
                        }))
                      }
                      className="mt-3 w-full accent-brand-electric"
                    />
                  </div>
                </div>

                {[...heroForm.scenes]
                  .sort((a, b) => a.sortOrder - b.sortOrder)
                  .map((scene, idx, arr) => (
                    <div
                      key={scene.id}
                      className="rounded-2xl border border-brand-white/15 bg-brand-white/[0.03] p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-brand-white/10 pb-4">
                        <div className="flex items-center gap-4">
                          <img
                            src={scene.imageUrl}
                            alt={scene.altEn}
                            className="h-16 w-24 rounded-xl object-cover object-top"
                          />
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="rounded-full bg-brand-indigo px-2.5 py-0.5 text-[10px] font-bold text-brand-sky">
                                Scene {idx + 1}
                              </span>
                              <input
                                type="text"
                                value={scene.title}
                                onChange={(e) =>
                                  setHeroForm((p) => ({
                                    ...p,
                                    scenes: p.scenes.map((s) =>
                                      s.id === scene.id
                                        ? { ...s, title: e.target.value }
                                        : s
                                    ),
                                  }))
                                }
                                className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-2.5 py-1 text-xs font-bold text-brand-white"
                              />
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => {
                              const sorted = [...arr];
                              [sorted[idx - 1], sorted[idx]] = [
                                sorted[idx],
                                sorted[idx - 1],
                              ];
                              setHeroForm((p) => ({
                                ...p,
                                scenes: sorted.map((s, i) => ({
                                  ...s,
                                  sortOrder: i,
                                })),
                              }));
                            }}
                            className="rounded-lg border border-brand-white/15 p-1.5 disabled:opacity-30"
                          >
                            <ChevronUp className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === arr.length - 1}
                            onClick={() => {
                              const sorted = [...arr];
                              [sorted[idx + 1], sorted[idx]] = [
                                sorted[idx],
                                sorted[idx + 1],
                              ];
                              setHeroForm((p) => ({
                                ...p,
                                scenes: sorted.map((s, i) => ({
                                  ...s,
                                  sortOrder: i,
                                })),
                              }));
                            }}
                            className="rounded-lg border border-brand-white/15 p-1.5 disabled:opacity-30"
                          >
                            <ChevronDown className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setHeroForm((p) => ({
                                ...p,
                                scenes: p.scenes.map((s) =>
                                  s.id === scene.id
                                    ? { ...s, enabled: !s.enabled }
                                    : s
                                ),
                              }))
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-brand-white/15 px-3 py-1.5 text-xs font-semibold"
                          >
                            {scene.enabled ? (
                              <>
                                <Eye className="h-3.5 w-3.5 text-brand-electric" />
                                <span>Enabled</span>
                              </>
                            ) : (
                              <>
                                <EyeOff className="h-3.5 w-3.5 text-brand-orange" />
                                <span>Disabled</span>
                              </>
                            )}
                          </button>
                          {arr.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setHeroForm((p) => ({
                                  ...p,
                                  scenes: p.scenes
                                    .filter((s) => s.id !== scene.id)
                                    .map((s, i) => ({ ...s, sortOrder: i })),
                                }))
                              }
                              className="rounded-lg border border-brand-orange/35 p-1.5 text-brand-orange"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="mt-4 grid gap-4 sm:grid-cols-4">
                        <div>
                          <label className="block text-[11px] text-brand-white/70">
                            Target Zoom ({scene.zoomTo.toFixed(2)}×)
                          </label>
                          <input
                            type="range"
                            min={1.05}
                            max={3.5}
                            step={0.05}
                            value={scene.zoomTo}
                            onChange={(e) =>
                              setHeroForm((p) => ({
                                ...p,
                                scenes: p.scenes.map((s) =>
                                  s.id === scene.id
                                    ? { ...s, zoomTo: Number(e.target.value) }
                                    : s
                                ),
                              }))
                            }
                            className="mt-1.5 w-full accent-brand-orange"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-brand-white/70">
                            Focal Y ({scene.compositionEn.focalY}%)
                          </label>
                          <input
                            type="range"
                            min={5}
                            max={75}
                            step={0.5}
                            value={scene.compositionEn.focalY}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setHeroForm((p) => ({
                                ...p,
                                scenes: p.scenes.map((s) =>
                                  s.id === scene.id
                                    ? {
                                        ...s,
                                        compositionEn: {
                                          ...s.compositionEn,
                                          focalY: val,
                                        },
                                        compositionAr: {
                                          ...s.compositionAr,
                                          focalY: val,
                                        },
                                      }
                                    : s
                                ),
                              }));
                            }}
                            className="mt-1.5 w-full accent-brand-electric"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-brand-white/70">
                            English LTR Pan X ({scene.compositionEn.panXPercent}
                            %)
                          </label>
                          <input
                            type="range"
                            min={-35}
                            max={35}
                            step={1}
                            value={scene.compositionEn.panXPercent}
                            onChange={(e) =>
                              setHeroForm((p) => ({
                                ...p,
                                scenes: p.scenes.map((s) =>
                                  s.id === scene.id
                                    ? {
                                        ...s,
                                        compositionEn: {
                                          ...s.compositionEn,
                                          panXPercent: Number(e.target.value),
                                        },
                                      }
                                    : s
                                ),
                              }))
                            }
                            className="mt-1.5 w-full accent-brand-electric"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-brand-white/70">
                            Arabic RTL Pan X ({scene.compositionAr.panXPercent}
                            %)
                          </label>
                          <input
                            type="range"
                            min={-35}
                            max={35}
                            step={1}
                            value={scene.compositionAr.panXPercent}
                            onChange={(e) =>
                              setHeroForm((p) => ({
                                ...p,
                                scenes: p.scenes.map((s) =>
                                  s.id === scene.id
                                    ? {
                                        ...s,
                                        compositionAr: {
                                          ...s.compositionAr,
                                          panXPercent: Number(e.target.value),
                                        },
                                      }
                                    : s
                                ),
                              }))
                            }
                            className="mt-1.5 w-full accent-brand-orange"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
              </div>

              {/* Complete Media Library */}
              <div className="space-y-4 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-brand-white">
                      Media Library ({store.media.length})
                    </h2>
                    <p className="text-xs text-brand-white/65">
                      Upload multiple images (optimized to WebP via Sharp) or
                      MP4/WebM motion clips.
                    </p>
                  </div>

                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-brand-electric px-4 py-2 text-xs font-semibold text-brand-white hover:bg-brand-orange">
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload Media Files</span>
                    <input
                      type="file"
                      accept="image/*,video/mp4,video/webm"
                      multiple
                      className="hidden"
                      onChange={async (e) => {
                        if (e.target.files?.length) {
                          await uploadMultipleFiles(e.target.files, "general");
                          e.target.value = "";
                        }
                      }}
                    />
                  </label>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  {store.media.map((item) => {
                    const draftAlt = mediaAltEdits[item.id] ?? {
                      altEn: item.altEn,
                      altAr: item.altAr,
                    };
                    return (
                      <div
                        key={item.id}
                        className="space-y-3 rounded-xl border border-brand-white/12 bg-brand-charcoal/75 p-4"
                      >
                        <div className="flex items-start gap-3">
                          {item.mimeType.startsWith("video/") ? (
                            <video
                              src={item.url}
                              className="h-16 w-20 shrink-0 rounded-lg bg-brand-indigo/30 object-cover"
                            />
                          ) : (
                            <img
                              src={item.url}
                              alt={item.altEn}
                              className="h-16 w-20 shrink-0 rounded-lg object-cover object-top"
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold text-brand-white">
                              {item.filename}
                            </p>
                            <p className="mt-0.5 text-[11px] text-brand-sky">
                              {item.width}×{item.height} ·{" "}
                              {Math.round(item.bytes / 1024)} KB ·{" "}
                              {item.category}
                            </p>
                            <p className="mt-1 truncate text-[10px] text-brand-white/50">
                              {item.url}
                            </p>
                          </div>

                          {!item.isSystemAsset && (
                            <>
                              {confirmMediaDeleteId === item.id ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={async () => {
                                      setBusy(true);
                                      const res = await fetch(
                                        `/api/admin/media/${item.id}`,
                                        { method: "DELETE" }
                                      );
                                      const data = await res
                                        .json()
                                        .catch(() => ({}));
                                      if (res.ok && data.store) {
                                        syncStore(data.store);
                                        setConfirmMediaDeleteId(null);
                                        showNotice(
                                          "success",
                                          "Media asset deleted."
                                        );
                                      }
                                      setBusy(false);
                                    }}
                                    className="rounded bg-brand-orange px-2 py-1 text-[10px] font-bold text-brand-white"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setConfirmMediaDeleteId(null)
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
                                    setConfirmMediaDeleteId(item.id)
                                  }
                                  className="rounded-lg border border-brand-orange/35 p-1.5 text-brand-orange hover:bg-brand-orange hover:text-brand-white"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </>
                          )}
                        </div>

                        <div className="grid gap-2 sm:grid-cols-2">
                          <input
                            type="text"
                            placeholder="Alt Text (EN)"
                            value={draftAlt.altEn}
                            onChange={(e) =>
                              setMediaAltEdits((p) => ({
                                ...p,
                                [item.id]: {
                                  ...draftAlt,
                                  altEn: e.target.value,
                                },
                              }))
                            }
                            className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-2.5 py-1.5 text-[11px] text-brand-white"
                          />
                          <input
                            type="text"
                            dir="rtl"
                            placeholder="النص البديل (AR)"
                            value={draftAlt.altAr}
                            onChange={(e) =>
                              setMediaAltEdits((p) => ({
                                ...p,
                                [item.id]: {
                                  ...draftAlt,
                                  altAr: e.target.value,
                                },
                              }))
                            }
                            className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-2.5 py-1.5 text-[11px] text-brand-white"
                          />
                        </div>

                        {mediaAltEdits[item.id] && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={async () => {
                              setBusy(true);
                              const res = await fetch(
                                `/api/admin/media/${item.id}`,
                                {
                                  method: "PATCH",
                                  headers: {
                                    "Content-Type": "application/json",
                                  },
                                  body: JSON.stringify(draftAlt),
                                }
                              );
                              const data = await res.json().catch(() => ({}));
                              if (res.ok && data.store) {
                                syncStore(data.store);
                                showNotice("success", "Alt text saved.");
                              }
                              setBusy(false);
                            }}
                            className="rounded-lg bg-brand-indigo px-3 py-1 text-[11px] font-semibold text-brand-sky hover:bg-brand-electric hover:text-brand-white"
                          >
                            Save Alt Text
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
