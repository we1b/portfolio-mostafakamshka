"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Edit3,
  ExternalLink,
  FolderKanban,
  GitCommit,
  KeyRound,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  Upload,
  FileText,
  X,
} from "lucide-react";
import { ProjectCaseStudyEditor } from "./ProjectCaseStudyEditor";
import { WebsitePagesEditor } from "./WebsitePagesEditor";
import {
  DEFAULT_AVAILABILITY_CONFIG,
  MeetingAvailabilityPanel,
} from "./MeetingAvailabilityPanel";
import { AdminLangProvider, useAdminLang } from "./AdminLangContext";
import { BookingConfigPanel } from "./BookingConfigPanel";
import { AutoReplyTemplatesPanel } from "./AutoReplyTemplatesPanel";
import { LogoBrandingPanel } from "./LogoBrandingPanel";
import { DesignsManagerPanel } from "./DesignsManagerPanel";
import { ServicesCardsManagerPanel } from "./ServicesCardsManagerPanel";
import { CaseStudiesManagerPanel } from "./CaseStudiesManagerPanel";
import { StackedCardsManagerPanel } from "./StackedCardsManagerPanel";
import { HeroFloatingManagerPanel } from "./HeroFloatingManagerPanel";
import { MentorsManagerPanel } from "./MentorsManagerPanel";
import { SeoManagerPanel } from "./SeoManagerPanel";
import { InquiriesCrmPanel } from "./InquiriesCrmPanel";
import {
  BulkMediaQueue,
  type BulkCommitResult,
  type StagedMediaItem,
} from "./BulkMediaQueue";
import { InteractiveProjectShowcase } from "@/components/showcase/InteractiveProjectShowcase";
import {
  clearStoredGitHubToken,
  commitCmsToGitHub,
  fetchLatestWorkflowRuns,
  getStoredGitHubToken,
  GITHUB_OWNER,
  GITHUB_REPO,
  optimizeImageInBrowser,
  readCmsFromGitHub,
  setStoredGitHubToken,
  uploadImageToGitHub,
  verifyGitHubToken,
  type GitHubWorkflowRun,
} from "@/lib/github/github-cms";
import { cn } from "@/lib/utils";
import type {
  CmsMediaCategory,
  CmsProject,
  CmsStoreData,
  ProjectPublishStatus,
} from "@/types/cms";

type AdminTab =
  | "overview"
  | "hero"
  | "projects"
  | "drafts"
  | "published"
  | "designs"
  | "servicesCards"
  | "caseStudies"
  | "stackedCards"
  | "mentors"
  | "showcase"
  | "availability"
  | "autoReply"
  | "branding"
  | "crm"
  | "seo"
  | "pages"
  | "media";

export function AdminStaticShell({
  initialStore,
}: {
  initialStore: CmsStoreData;
}) {
  return (
    <AdminLangProvider>
      <AdminStaticShellInner initialStore={initialStore} />
    </AdminLangProvider>
  );
}

function AdminStaticShellInner({
  initialStore,
}: {
  initialStore: CmsStoreData;
}) {
  const { isAr, toggleLang, t } = useAdminLang();
  const [adminProjectsLimit, setAdminProjectsLimit] = useState(24);
  const [token, setToken] = useState<string | null>(null);
  const [tokenInput, setTokenInput] = useState("");
  const [authLoginName, setAuthLoginName] = useState<string>("");
  const [authChecking, setAuthChecking] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const [store, setStore] = useState<CmsStoreData>(initialStore);
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [workflowRuns, setWorkflowRuns] = useState<GitHubWorkflowRun[]>([]);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<CmsProject | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const refreshWorkflowStatus = useCallback(async (activeToken: string) => {
    const runs = await fetchLatestWorkflowRuns(activeToken);
    setWorkflowRuns(runs);
  }, []);

  // Restore session token if present in sessionStorage
  useEffect(() => {
    const saved = getStoredGitHubToken();
    if (!saved) {
      setAuthChecking(false);
      return;
    }

    (async () => {
      const check = await verifyGitHubToken(saved);
      if (check.ok) {
        setToken(saved);
        setAuthLoginName(check.login || GITHUB_OWNER);
        try {
          const remote = await readCmsFromGitHub(saved);
          setStore(remote.store);
        } catch {
          // Keep initialStore if offline/rate-limited
        }
        await refreshWorkflowStatus(saved);
      } else {
        clearStoredGitHubToken();
      }
      setAuthChecking(false);
    })();
  }, [refreshWorkflowStatus]);

  // Poll GitHub Actions status while a build is queued or in_progress
  useEffect(() => {
    if (!token) return;
    const latest = workflowRuns[0];
    if (!latest || latest.status === "completed") return;

    const timer = window.setInterval(() => {
      refreshWorkflowStatus(token);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [token, workflowRuns, refreshWorkflowStatus]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setBusy(true);

    const check = await verifyGitHubToken(tokenInput.trim());
    if (!check.ok) {
      setAuthError(check.error || "Authentication failed.");
      setBusy(false);
      return;
    }

    const cleanToken = tokenInput.trim();
    setStoredGitHubToken(cleanToken);
    setToken(cleanToken);
    setAuthLoginName(check.login || GITHUB_OWNER);
    setTokenInput("");

    try {
      const remote = await readCmsFromGitHub(cleanToken);
      setStore(remote.store);
    } catch {
      // Fallback to bundled store
    }
    await refreshWorkflowStatus(cleanToken);
    setBusy(false);
  };

  const handleLogout = () => {
    clearStoredGitHubToken();
    setToken(null);
    setAuthLoginName("");
    setWorkflowRuns([]);
  };

  const persistStoreToGitHub = async (
    nextStore: CmsStoreData,
    commitMessage: string,
    isDraftOnly: boolean
  ): Promise<boolean> => {
    if (!token) return false;
    setBusy(true);
    setNotice(null);

    try {
      const withActivity: CmsStoreData = {
        ...nextStore,
        updatedAt: new Date().toISOString(),
        activity: [
          {
            id: crypto.randomUUID(),
            action: isDraftOnly ? "Saved Draft to GitHub" : "Published to GitHub",
            detail: commitMessage,
            createdAt: new Date().toISOString(),
          },
          ...nextStore.activity,
        ].slice(0, 30),
      };

      const res = await commitCmsToGitHub(
        token,
        withActivity,
        commitMessage,
        isDraftOnly
      );
      setStore(withActivity);

      if (isDraftOnly) {
        setNotice({
          type: "success",
          message: t(
            `Draft saved to GitHub (${res.commitSha.slice(0, 7)}) — no rebuild triggered.${
              res.retried ? " (Auto-retried after SHA refresh.)" : ""
            }`,
            `تم حفظ المسودة على GitHub (${res.commitSha.slice(0, 7)}) — بدون إعادة بناء الموقع.${
              res.retried ? " (تمت إعادة المحاولة تلقائياً بعد تحديث SHA.)" : ""
            }`
          ),
        });
      } else {
        setNotice({
          type: "success",
          message: t(
            `Published to GitHub (${res.commitSha.slice(0, 7)}). Build triggered — live site updates in ~2–4 minutes.${
              res.retried ? " (Auto-retried after SHA refresh.)" : ""
            }`,
            `تم النشر على GitHub (${res.commitSha.slice(0, 7)}). بدأ البناء — سيظهر التعديل على الموقع خلال ~٢–٤ دقائق.${
              res.retried ? " (تمت إعادة المحاولة تلقائياً بعد تحديث SHA.)" : ""
            }`
          ),
        });
        window.setTimeout(() => refreshWorkflowStatus(token), 2500);
      }
      return true;
    } catch (err) {
      setNotice({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "Failed to commit changes to GitHub.",
      });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleCommitBulkBatch = async (
    items: StagedMediaItem[],
    isDraftOnly: boolean,
    onProgress: (index: number, total: number, filename: string) => void
  ): Promise<BulkCommitResult> => {
    if (!token || items.length === 0) {
      return { succeeded: 0, failedIds: [], errors: {} };
    }

    setBusy(true);
    setNotice(null);

    const newMediaItems = [...store.media];
    const failedIds: string[] = [];
    const errors: Record<string, string> = {};
    let succeeded = 0;

    try {
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const file = item.file;
        onProgress(i + 1, items.length, file.name);

        if (file.size > 25 * 1024 * 1024) {
          failedIds.push(item.id);
          errors[item.id] = t(
            "File exceeds 25 MB limit.",
            "حجم الملف يتجاوز ٢٥ ميجا."
          );
          continue;
        }

        try {
          const opt = await optimizeImageInBrowser(file);
          const cleanName =
            file.name
              .replace(/\.[^.]+$/, "")
              .toLowerCase()
              .replace(/[^a-z0-9-_]+/g, "-")
              .slice(0, 40) || "artwork";
          const uniqueName = `${cleanName}-${Date.now().toString().slice(-5)}-${i}.webp`;
          const folder =
            item.category === "project"
              ? "public/uploads/projects"
              : "public/uploads/site";
          const repoPath = `${folder}/${uniqueName}`;

          const uploaded = await uploadImageToGitHub(
            token,
            repoPath,
            opt.base64,
            `cms: upload ${uniqueName}`
          );

          newMediaItems.unshift({
            id: crypto.randomUUID(),
            filename: uniqueName,
            url: uploaded.url,
            mimeType: opt.mimeType,
            width: opt.width,
            height: opt.height,
            bytes: opt.bytes,
            altEn: item.title || file.name,
            altAr: item.title || file.name,
            category: item.category,
            createdAt: new Date().toISOString(),
          });
          succeeded += 1;
        } catch (err) {
          failedIds.push(item.id);
          errors[item.id] =
            err instanceof Error ? err.message : t("Upload failed", "فشل الرفع");
        }
      }

      if (succeeded > 0) {
        const nextStore: CmsStoreData = {
          ...store,
          media: newMediaItems,
        };
        await persistStoreToGitHub(
          nextStore,
          `cms: bulk ${isDraftOnly ? "save draft" : "publish"} ${succeeded} image(s)`,
          isDraftOnly
        );
      }

      return { succeeded, failedIds, errors };
    } finally {
      setBusy(false);
    }
  };

  const handleUploadFiles = async (
    files: FileList | File[],
    category: CmsMediaCategory
  ): Promise<string[]> => {
    if (!token) return [];
    const list = Array.from(files);
    if (list.length === 0) return [];

    setBusy(true);
    setNotice(null);
    const urls: string[] = [];
    const newMediaItems = [...store.media];

    try {
      for (let i = 0; i < list.length; i++) {
        const file = list[i];
        if (!file.type.startsWith("image/")) {
          setNotice({
            type: "error",
            message: `Skipped "${file.name}": only image files are supported.`,
          });
          continue;
        }
        if (file.size > 15 * 1024 * 1024) {
          setNotice({
            type: "error",
            message: t(
              `Skipped "${file.name}": exceeds 15 MB limit.`,
              `تم تخطي "${file.name}": حجم الملف أكبر من الحد الأقصى (15 ميجا).`
            ),
          });
          continue;
        }
        if (file.size > 5 * 1024 * 1024) {
          setNotice({
            type: "success",
            message: t(
              `Large image "${file.name}" (${Math.round(file.size / (1024 * 1024))} MB) — compressing automatically for fast loading...`,
              `صورة "${file.name}" حجمها كبير (${Math.round(file.size / (1024 * 1024))} ميجا) — جاري ضغطها تلقائياً عشان الموقع يفضل سريع...`
            ),
          });
        }

        setUploadProgress(
          `Optimizing & uploading ${i + 1} of ${list.length}: ${file.name}...`
        );

        const opt = await optimizeImageInBrowser(file);
        const cleanName =
          file.name
            .replace(/\.[^.]+$/, "")
            .toLowerCase()
            .replace(/[^a-z0-9-_]+/g, "-")
            .slice(0, 40) || "artwork";
        const uniqueName = `${cleanName}-${Date.now().toString().slice(-5)}.webp`;
        const folder =
          category === "project" ? "public/uploads/projects" : "public/uploads/site";
        const repoPath = `${folder}/${uniqueName}`;

        const uploaded = await uploadImageToGitHub(
          token,
          repoPath,
          opt.base64,
          `cms: upload ${uniqueName}`
        );

        urls.push(uploaded.url);
        newMediaItems.unshift({
          id: crypto.randomUUID(),
          filename: uniqueName,
          url: uploaded.url,
          mimeType: opt.mimeType,
          width: opt.width,
          height: opt.height,
          bytes: opt.bytes,
          altEn: file.name,
          altAr: file.name,
          category,
          createdAt: new Date().toISOString(),
        });
      }

      if (urls.length > 0) {
        const nextStore: CmsStoreData = {
          ...store,
          media: newMediaItems,
        };
        await persistStoreToGitHub(
          nextStore,
          `cms: register ${urls.length} uploaded image(s)`,
          true
        );
      }
      return urls;
    } catch (err) {
      setNotice({
        type: "error",
        message:
          err instanceof Error ? err.message : "Image upload to GitHub failed.",
      });
      return urls;
    } finally {
      setUploadProgress(null);
      setBusy(false);
    }
  };

  const handleUploadSingle = async (
    file: File,
    category: CmsMediaCategory
  ): Promise<string | null> => {
    const urls = await handleUploadFiles([file], category);
    return urls[0] || null;
  };

  const handleSaveProject = async (
    payload: Omit<CmsProject, "id" | "createdAt" | "updatedAt">,
    targetStatus?: ProjectPublishStatus
  ): Promise<CmsProject | null> => {
    const now = new Date().toISOString();
    const finalStatus = targetStatus || payload.status;
    let savedProject: CmsProject;
    let nextProjects: CmsProject[];

    if (editingProject) {
      savedProject = {
        ...editingProject,
        ...payload,
        status: finalStatus,
        updatedAt: now,
      };
      nextProjects = store.projects.map((p) =>
        p.id === editingProject.id ? savedProject : p
      );
    } else {
      savedProject = {
        ...payload,
        id: crypto.randomUUID(),
        status: finalStatus,
        sortOrder: store.projects.length,
        showcaseOrder: store.projects.length,
        createdAt: now,
        updatedAt: now,
      };
      nextProjects = [savedProject, ...store.projects];
    }

    const isDraftOnly = finalStatus === "DRAFT";
    const ok = await persistStoreToGitHub(
      { ...store, projects: nextProjects },
      `cms: ${isDraftOnly ? "save draft" : "publish"} project "${savedProject.titleEn}"`,
      isDraftOnly
    );

    if (ok) {
      setEditingProject(savedProject);
      return savedProject;
    }
    return null;
  };

  const handleSaveSection = async (
    section:
      | "globalSettings"
      | "pageHome"
      | "pageWork"
      | "pageAbout"
      | "pageMethodology"
      | "pageContact"
      | "categories",
    payload: unknown,
    label: string
  ) => {
    let nextStore = { ...store };
    if (section === "globalSettings") {
      nextStore = { ...store, globalSettings: payload as CmsStoreData["globalSettings"] };
    } else if (section === "pageHome") {
      nextStore = { ...store, pages: { ...store.pages, home: payload as CmsStoreData["pages"]["home"] } };
    } else if (section === "pageWork") {
      nextStore = { ...store, pages: { ...store.pages, work: payload as CmsStoreData["pages"]["work"] } };
    } else if (section === "pageAbout") {
      nextStore = { ...store, pages: { ...store.pages, about: payload as CmsStoreData["pages"]["about"] } };
    } else if (section === "pageMethodology") {
      nextStore = { ...store, pages: { ...store.pages, methodology: payload as CmsStoreData["pages"]["methodology"] } };
    } else if (section === "pageContact") {
      nextStore = { ...store, pages: { ...store.pages, contact: payload as CmsStoreData["pages"]["contact"] } };
    } else if (section === "categories") {
      nextStore = { ...store, categories: payload as CmsStoreData["categories"] };
    }

    await persistStoreToGitHub(nextStore, `cms: update ${label}`, false);
  };

  const filteredProjects = useMemo(() => {
    return store.projects.filter((p) => {
      if (activeTab === "drafts" && p.status !== "DRAFT") return false;
      if (activeTab === "published" && p.status !== "PUBLISHED") return false;
      if (categoryFilter !== "ALL" && p.categorySlug !== categoryFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          p.titleEn.toLowerCase().includes(q) ||
          p.titleAr.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [store.projects, activeTab, categoryFilter, searchQuery]);

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-brand-charcoal text-xs text-brand-sky">
        Verifying GitHub session...
      </div>
    );
  }

  // --- LOGIN SCREEN ---
  if (!token) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-brand-charcoal px-6 py-16 text-brand-white">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-brand-electric/50 bg-brand-indigo text-sm font-bold">
              MK
            </div>
            <p className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
              Mustafa Kamshka Studio
            </p>
            <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
              GitHub Studio CMS
            </h1>
            <p className="mt-2 text-xs text-brand-white/70">
              Sign in with your Fine-Grained GitHub Personal Access Token scoped
              to <code className="text-brand-sky">{GITHUB_OWNER}/{GITHUB_REPO}</code>.
            </p>
          </div>

          <div className="rounded-2xl border border-brand-white/15 bg-brand-indigo/30 p-7 backdrop-blur-xl">
            {authError && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-brand-orange bg-brand-orange/15 p-3 text-xs text-brand-white">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand-orange" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="gh-pat"
                  className="block text-xs font-semibold tracking-wider text-brand-sky uppercase"
                >
                  GitHub Personal Access Token
                </label>
                <div className="relative mt-2">
                  <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-brand-white/45" />
                  <input
                    id="gh-pat"
                    type="password"
                    required
                    value={tokenInput}
                    onChange={(e) => setTokenInput(e.target.value)}
                    placeholder="github_pat_..."
                    className="w-full rounded-xl border border-brand-white/20 bg-brand-charcoal py-3 pr-4 pl-10 text-sm text-brand-white placeholder:text-brand-white/35 focus:border-brand-electric focus:outline-none"
                  />
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-brand-white/60">
                  Stored only in your browser session (<code className="text-brand-sky">sessionStorage</code>) — never embedded in site code or public files.
                </p>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-brand-orange py-3.5 text-sm font-semibold text-brand-white transition-colors hover:bg-brand-electric disabled:opacity-50"
              >
                {busy ? "Verifying Repository Access..." : "Unlock Studio CMS"}
              </button>
            </form>
          </div>

          <div className="text-center">
            <a href="/en/" className="text-xs text-brand-sky hover:text-brand-orange">
              ← Return to Public Portfolio
            </a>
          </div>
        </div>
      </main>
    );
  }

  const latestRun = workflowRuns[0];
  const totalProjects = store.projects.length;
  const publishedCount = store.projects.filter((p) => p.status === "PUBLISHED").length;
  const draftCount = store.projects.filter((p) => p.status === "DRAFT").length;

  return (
    <div className="min-h-screen bg-brand-charcoal text-brand-white">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-brand-white/12 bg-brand-charcoal/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-brand-electric/50 bg-brand-indigo text-xs font-bold">
              MK
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold">Mustafa Kamshka Studio</span>
                <span className="rounded-full bg-brand-orange px-2.5 py-0.5 text-[10px] font-bold uppercase">
                  GitHub CMS
                </span>
              </div>
              <p className="text-xs text-brand-white/60">
                Connected as @{authLoginName} → {GITHUB_OWNER}/{GITHUB_REPO}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {latestRun && (
              <a
                href={latestRun.html_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-brand-electric/40 bg-brand-indigo/40 px-3.5 py-1.5 text-xs font-semibold text-brand-sky"
              >
                <GitCommit className="h-3.5 w-3.5 text-brand-orange" />
                <span>
                  {t("Deploy: ", "النشر: ")}
                  {latestRun.status === "completed"
                    ? latestRun.conclusion === "success"
                      ? t("Live", "مباشر")
                      : t("Failed", "فشل")
                    : t("Building (~2–4 min)...", "جاري البناء (~٢–٤ دقائق)...")}
                </span>
              </a>
            )}

            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-1.5 rounded-full border border-brand-sky/45 bg-brand-indigo/40 px-3.5 py-2 text-xs font-semibold text-brand-sky hover:border-brand-orange hover:text-brand-white"
            >
              <span>{isAr ? "English" : "العربية"}</span>
            </button>

            <a
              href={isAr ? "/ar/" : "/en/"}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-brand-white/20 px-3.5 py-2 text-xs font-semibold hover:border-brand-sky"
            >
              <span>{t("Public Site", "شوف الموقع")}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-brand-orange/45 bg-brand-orange/15 px-3.5 py-2 text-xs font-semibold text-brand-orange hover:bg-brand-orange hover:text-brand-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{t("Sign Out", "تسجيل الخروج")}</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1440px] gap-8 px-6 py-8 lg:grid-cols-12">
        {/* Sidebar */}
        <aside className="lg:col-span-3">
          <nav className="space-y-1.5 rounded-2xl border border-brand-white/12 bg-brand-indigo/25 p-3">
            {(
              [
                ["overview", t("Overview", "نظرة عامة"), LayoutDashboard],
                ["hero", t("Work Header & 3 Cards", "واجهة الأعمال والبطاقات الـ ٣"), Layers, Math.min(3, (store.pages.work.headerVisual?.floatingCards || []).length)],
                ["projects", t("All Projects", "كل المشاريع"), FolderKanban, totalProjects],
                ["drafts", t("Drafts", "المسودات"), Edit3, draftCount],
                ["published", t("Published", "المنشورة"), CheckCircle2, publishedCount],
                ["designs", t("Visual Reflections", "خواطر بصرية"), Layers, (store.designs || []).length],
                ["servicesCards", t("Home Folders", "ملفات الرئيسية"), Layers, store.categories.length],
                ["caseStudies", t("Case Studies", "دراسات الحالة"), FileText, (store.caseStudies || []).length],
                ["stackedCards", t("Stacked Cards", "الكروت المتحركة"), Layers, (store.stackedCards || []).length],
                ["mentors", t("People I Learned From", "من تعلمت منهم"), FileText, (store.mentors || []).length],
                ["showcase", t("Interactive Showcase", "العرض التفاعلي"), Layers],
                ["branding", t("Logo & Favicon", "اللوجو وأيقونة الموقع"), FileText],
                ["availability", t("Meeting Availability", "مواعيد الحجز"), LayoutDashboard],
                ["autoReply", t("Auto-Reply Emails", "قوالب الرد التلقائي"), Mail, (store.autoReplyConfig?.templates || []).length],
                ["crm", t("Inquiries & CRM", "رسائل العملاء"), FileText],
                ["seo", t("SEO Manager", "السيو (SEO)"), Search],
                ["pages", t("Global & Pages Manager", "صفحات الموقع والروابط"), FileText],
                ["media", t("Media Library", "مكتبة الصور"), Upload, store.media.length],
              ] as const
            ).map(([id, label, Icon, badge]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  setEditorOpen(false);
                }}
                className={cn(
                  "flex w-full items-center justify-between rounded-xl px-3.5 py-3 text-left text-xs font-semibold transition-colors",
                  activeTab === id
                    ? "bg-brand-indigo text-brand-white ring-1 ring-brand-electric/50"
                    : "text-brand-white/75 hover:bg-brand-white/5"
                )}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 text-brand-sky" />
                  <span>{label}</span>
                </span>
                {typeof badge === "number" && (
                  <span className="rounded-full bg-brand-charcoal/80 px-2 py-0.5 text-[10px] font-bold text-brand-sky">
                    {badge}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Panel */}
        <main className="space-y-6 lg:col-span-9">
          <div className="rounded-xl border border-brand-white/10 bg-brand-white/[0.02] px-4 py-2.5 text-xs text-brand-white/70">
            {activeTab === "hero" &&
              t(
                "Upload the Work page personal-branding photo with live preview, and choose the 3 flipping cards and their order.",
                "ارفع صورتك الشخصية لواجهة صفحة الأعمال مع معاينة حية، واختر البطاقات الثلاث المتقلبة وترتيبها."
              )}
            {activeTab === "overview" &&
              t(
                "You see a quick summary of your projects, images, and latest publish status here.",
                "انت هنا بتشوف ملخص سريع لعدد مشاريعك وصورك وحالة آخر نشر للموقع."
              )}
            {(activeTab === "projects" ||
              activeTab === "drafts" ||
              activeTab === "published") &&
              t(
                "Add, edit, reorder (drag & drop), feature, or delete projects. Each project has a cover image and optional Behance link.",
                "انت هنا بتضيف أو تعدّل المشاريع وترتبها بالسحب، وكل مشروع تقدر تحط له صورة غلاف ورابط Behance."
              )}
            {activeTab === "designs" &&
              t(
                "Upload your standalone handmade artworks here to appear in the Pinterest masonry gallery on the Work page.",
                "انت هنا بترفع تصاميمك المنفردة عشان تظهر في معرض الصور المتنوع على صفحة الأعمال."
              )}
            {activeTab === "stackedCards" &&
              t(
                "Manage the 3D animated stacked cards shown in the Hero, Work, and About pages.",
                "انت هنا بتتحكم في الكروت ثلاثية الأبعاد المتحركة اللي بتظهر في الرئيسية وصفحة الأعمال وعن مصطفى."
              )}
            {activeTab === "mentors" &&
              t(
                "Add photos, names, and what you learned from your mentors to show on the About page.",
                "انت هنا بتحط صور وأسماء الناس اللي اتعلمت منهم وإيه اللي اتعلمته عشان يظهروا في صفحة عن مصطفى."
              )}
            {activeTab === "branding" &&
              t(
                "Upload your light/dark studio logo, adjust header size, and set the site favicon and social preview image.",
                "انت هنا بترفع لوجو الاستوديو الفاتح والغامق وتحدد مقاسه وأيقونة الموقع في المتصفح وجوجل."
              )}
            {activeTab === "availability" &&
              t(
                "Set the studio recipient email and block/unblock specific days or times on the Contact booking calendar.",
                "انت هنا بتحط إيميل الاستوديو اللي بتوصل عليه الحجوزات وتقفل أو تفتح أيام وأوقات معينة في التقويم."
              )}
            {activeTab === "autoReply" &&
              t(
                "Edit bilingual auto-reply email templates for each service, upload a background design, and preview before saving.",
                "انت هنا بتعدّل قوالب الرد التلقائي بالعربي والإنجليزي لكل خدمة، وترفع تصميم الخلفية، وتعاين الإيميل قبل الحفظ."
              )}
            {activeTab === "pages" &&
              t(
                "Edit texts for Home, Work, About, Methodology, Contact, and your social media links.",
                "انت هنا بتعدّل كلام كل صفحات الموقع (الرئيسية، الأعمال، عن مصطفى، المنهجية، تواصل) وروابط السوشيال ميديا."
              )}
            {activeTab === "seo" &&
              t(
                "Review search titles and descriptions for Google and social sharing.",
                "انت هنا بتراجع وتظبط عناوين ووصف صفحاتك عشان تظهر بشكل مظبوط في جوجل."
              )}
            {activeTab === "media" &&
              t(
                "Browse or upload compressed images used across your portfolio.",
                "انت هنا بتشوف وترفع الصور المضغوطة اللي بتستخدمها في الموقع كله."
              )}
            {activeTab === "showcase" &&
              t(
                "Preview how your featured projects look in the interactive showcase.",
                "انت هنا بتعاين شكل المشاريع المختارة في العرض التفاعلي."
              )}
            {activeTab === "crm" &&
              t(
                "View client inquiries when connected to a backend API.",
                "انت هنا بتتابع رسائل العملاء لو ربطت الموقع بسيرفر مستقبلاً."
              )}
          </div>

          {uploadProgress && (
            <div className="rounded-xl border border-brand-electric bg-brand-indigo/50 px-4 py-3 text-xs font-semibold text-brand-sky">
              {uploadProgress}
            </div>
          )}

          {notice && (
            <div
              className={cn(
                "flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium",
                notice.type === "success"
                  ? "border-brand-electric bg-brand-indigo/60"
                  : "border-brand-orange bg-brand-orange/20"
              )}
            >
              <span>{notice.message}</span>
              <button type="button" onClick={() => setNotice(null)}>
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {activeTab === "overview" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="text-2xl font-bold">Studio Overview</h1>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProject(null);
                    setEditorOpen(true);
                    setActiveTab("projects");
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-5 py-2.5 text-xs font-semibold hover:bg-brand-electric"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create Project</span>
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <div className="rounded-2xl border border-brand-white/12 bg-brand-indigo/25 p-5">
                  <p className="text-xs text-brand-white/70">Total Projects</p>
                  <p className="mt-2 text-3xl font-bold">{totalProjects}</p>
                </div>
                <div className="rounded-2xl border border-brand-white/12 bg-brand-indigo/25 p-5">
                  <p className="text-xs text-brand-white/70">Published</p>
                  <p className="mt-2 text-3xl font-bold text-brand-electric">
                    {publishedCount}
                  </p>
                </div>
                <div className="rounded-2xl border border-brand-white/12 bg-brand-indigo/25 p-5">
                  <p className="text-xs text-brand-white/70">Drafts</p>
                  <p className="mt-2 text-3xl font-bold text-brand-orange">
                    {draftCount}
                  </p>
                </div>
                <div className="rounded-2xl border border-brand-white/12 bg-brand-indigo/25 p-5">
                  <p className="text-xs text-brand-white/70">Total Images</p>
                  <p className="mt-2 text-3xl font-bold text-brand-sky">
                    {store.media.length}
                  </p>
                </div>
              </div>

              {/* GitHub Actions Deployments */}
              <div className="rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold">
                    GitHub Pages Deployments
                  </h2>
                  <button
                    type="button"
                    onClick={() => refreshWorkflowStatus(token)}
                    className="inline-flex items-center gap-1.5 text-xs text-brand-sky hover:text-brand-orange"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Refresh</span>
                  </button>
                </div>
                <div className="mt-4 space-y-2">
                  {workflowRuns.length === 0 ? (
                    <p className="text-xs text-brand-white/60">
                      No workflow runs recorded yet.
                    </p>
                  ) : (
                    workflowRuns.map((run) => (
                      <a
                        key={run.id}
                        href={run.html_url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between rounded-xl border border-brand-white/10 bg-brand-charcoal/70 px-4 py-2.5 text-xs hover:border-brand-electric"
                      >
                        <span>{run.head_commit?.message || run.name}</span>
                        <span className="font-bold text-brand-sky uppercase">
                          {run.status === "completed"
                            ? run.conclusion || "completed"
                            : run.status}
                        </span>
                      </a>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {(activeTab === "projects" ||
            activeTab === "drafts" ||
            activeTab === "published") && (
            <>
              {editorOpen ? (
                <ProjectCaseStudyEditor
                  initialProject={editingProject}
                  categories={store.categories}
                  mediaLibrary={store.media}
                  busy={busy}
                  onUploadFiles={handleUploadFiles}
                  onSaveProject={handleSaveProject}
                  onClose={() => {
                    setEditorOpen(false);
                    setEditingProject(null);
                  }}
                />
              ) : (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <h1 className="text-2xl font-bold capitalize">
                      {activeTab} ({filteredProjects.length})
                    </h1>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProject(null);
                        setEditorOpen(true);
                      }}
                      className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-5 py-2.5 text-xs font-semibold hover:bg-brand-electric"
                    >
                      <Plus className="h-4 w-4" />
                      <span>New Project</span>
                    </button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="relative">
                      <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-brand-white/45" />
                      <input
                        type="text"
                        placeholder="Search projects..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full rounded-xl border border-brand-white/15 bg-brand-charcoal py-2 pr-3 pl-9 text-xs"
                      />
                    </div>
                    <select
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      className="rounded-xl border border-brand-white/15 bg-brand-charcoal px-3 py-2 text-xs"
                    >
                      <option value="ALL">All Categories</option>
                      {store.categories.map((c) => (
                        <option key={c.id} value={c.slug}>
                          {c.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>

                  {filteredProjects.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-brand-white/20 p-12 text-center text-xs text-brand-white/65">
                      No projects in this view yet.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* Live Category Order Preview Strip */}
                      <div className="rounded-2xl border border-brand-electric/30 bg-brand-charcoal/80 p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-[11px] font-bold tracking-wider text-brand-sky uppercase">
                            {t(
                              `Live Display Order Preview (${categoryFilter === "ALL" ? "All Categories" : categoryFilter})`,
                              `معاينة الترتيب الفعلي للعرض (${categoryFilter === "ALL" ? "كل التصنيفات" : categoryFilter})`
                            )}
                          </p>
                          <span className="text-[11px] text-brand-white/55">
                            {t(
                              "Drag cards below or use ↑ / ↓ to arrange #1, #2, #3...",
                              "اسحب الكروت تحت أو استخدم ↑ / ↓ لترتيب الأول والتاني والتالت..."
                            )}
                          </span>
                        </div>
                        <div className="flex gap-3 overflow-x-auto pb-1">
                          {filteredProjects.slice(0, 8).map((p, idx) => (
                            <div
                              key={`ord-prev-${p.id}`}
                              className="w-36 shrink-0 overflow-hidden rounded-xl border border-brand-white/15 bg-brand-white/[0.03]"
                            >
                              <div className="relative aspect-[16/11] w-full bg-brand-indigo/40">
                                {p.coverImageUrl && (
                                  <img
                                    src={p.coverImageUrl}
                                    alt={p.titleEn}
                                    className="h-full w-full object-cover"
                                  />
                                )}
                                <span className="absolute top-1.5 left-1.5 rounded-full bg-brand-orange px-2 py-0.5 font-mono text-[10px] font-bold text-brand-white">
                                  #{idx + 1}
                                </span>
                              </div>
                              <p className="truncate p-2 text-[11px] font-bold text-brand-white">
                                {isAr ? p.titleAr : p.titleEn}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {filteredProjects
                        .slice(0, adminProjectsLimit)
                        .map((proj, listIdx) => (
                        <div
                          key={proj.id}
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData("text/plain", proj.id);
                          }}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={async (e) => {
                            e.preventDefault();
                            const sourceId = e.dataTransfer.getData("text/plain");
                            if (!sourceId || sourceId === proj.id) return;
                            const ordered = [...store.projects].sort(
                              (a, b) => a.sortOrder - b.sortOrder
                            );
                            const fromIdx = ordered.findIndex(
                              (p) => p.id === sourceId
                            );
                            const toIdx = ordered.findIndex(
                              (p) => p.id === proj.id
                            );
                            if (fromIdx === -1 || toIdx === -1) return;
                            const [moved] = ordered.splice(fromIdx, 1);
                            ordered.splice(toIdx, 0, moved);
                            const reindexed = ordered.map((p, idx) => ({
                              ...p,
                              sortOrder: idx,
                            }));
                            await persistStoreToGitHub(
                              { ...store, projects: reindexed },
                              "cms: reorder projects",
                              false
                            );
                          }}
                          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-4"
                        >
                          <div className="flex items-center gap-3">
                            <div className="flex flex-col items-center gap-1">
                              <span className="rounded-full bg-brand-orange/20 px-2 py-0.5 font-mono text-[11px] font-bold text-brand-orange">
                                #{listIdx + 1}
                              </span>
                              <div className="flex gap-1">
                                <button
                                  type="button"
                                  disabled={busy || listIdx === 0}
                                  title="Move up"
                                  onClick={async () => {
                                    const prevProj = filteredProjects[listIdx - 1];
                                    if (!prevProj) return;
                                    const ordered = [...store.projects].sort(
                                      (a, b) => a.sortOrder - b.sortOrder
                                    );
                                    const aIdx = ordered.findIndex((p) => p.id === proj.id);
                                    const bIdx = ordered.findIndex((p) => p.id === prevProj.id);
                                    if (aIdx === -1 || bIdx === -1) return;
                                    const [moved] = ordered.splice(aIdx, 1);
                                    ordered.splice(bIdx, 0, moved);
                                    const reindexed = ordered.map((p, i) => ({
                                      ...p,
                                      sortOrder: i,
                                    }));
                                    await persistStoreToGitHub(
                                      { ...store, projects: reindexed },
                                      `cms: move ${proj.titleEn} up`,
                                      false
                                    );
                                  }}
                                  className="rounded border border-brand-white/15 px-1.5 py-0.5 text-[10px] text-brand-sky hover:border-brand-orange disabled:opacity-30"
                                >
                                  ↑
                                </button>
                                <button
                                  type="button"
                                  disabled={busy || listIdx >= filteredProjects.length - 1}
                                  title="Move down"
                                  onClick={async () => {
                                    const nextProj = filteredProjects[listIdx + 1];
                                    if (!nextProj) return;
                                    const ordered = [...store.projects].sort(
                                      (a, b) => a.sortOrder - b.sortOrder
                                    );
                                    const aIdx = ordered.findIndex((p) => p.id === proj.id);
                                    const bIdx = ordered.findIndex((p) => p.id === nextProj.id);
                                    if (aIdx === -1 || bIdx === -1) return;
                                    const [moved] = ordered.splice(aIdx, 1);
                                    ordered.splice(bIdx, 0, moved);
                                    const reindexed = ordered.map((p, i) => ({
                                      ...p,
                                      sortOrder: i,
                                    }));
                                    await persistStoreToGitHub(
                                      { ...store, projects: reindexed },
                                      `cms: move ${proj.titleEn} down`,
                                      false
                                    );
                                  }}
                                  className="rounded border border-brand-white/15 px-1.5 py-0.5 text-[10px] text-brand-sky hover:border-brand-orange disabled:opacity-30"
                                >
                                  ↓
                                </button>
                              </div>
                            </div>
                            {proj.coverImageUrl && (
                              <img
                                src={proj.coverImageUrl}
                                alt={proj.titleEn}
                                className="h-14 w-20 rounded-xl object-cover"
                              />
                            )}
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-bold">
                                  {proj.titleEn}
                                </span>
                                <span className="rounded-full bg-brand-indigo px-2 py-0.5 text-[10px] font-bold uppercase">
                                  {proj.status}
                                </span>
                              </div>
                              <p className="text-xs text-brand-white/60">
                                {proj.categoryEn} · {proj.year}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                persistStoreToGitHub(
                                  {
                                    ...store,
                                    projects: store.projects.map((p) =>
                                      p.id === proj.id
                                        ? { ...p, featured: !p.featured }
                                        : p
                                    ),
                                  },
                                  `cms: toggle featured on ${proj.titleEn}`,
                                  proj.status === "DRAFT"
                                )
                              }
                              className={cn(
                                "rounded-lg border p-1.5",
                                proj.featured
                                  ? "border-brand-orange text-brand-orange"
                                  : "border-brand-white/15 text-brand-white/50"
                              )}
                            >
                              <Star className="h-3.5 w-3.5" />
                            </button>

                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                const copy: CmsProject = {
                                  ...structuredClone(proj),
                                  id: crypto.randomUUID(),
                                  slug: `${proj.slug}-copy-${Date.now().toString().slice(-4)}`,
                                  status: "DRAFT",
                                  titleEn: `${proj.titleEn} (Copy)`,
                                  titleAr: `${proj.titleAr} (نسخة)`,
                                  createdAt: new Date().toISOString(),
                                  updatedAt: new Date().toISOString(),
                                };
                                persistStoreToGitHub(
                                  {
                                    ...store,
                                    projects: [...store.projects, copy],
                                  },
                                  `cms: duplicate ${proj.titleEn} as draft`,
                                  true
                                );
                              }}
                              className="rounded-lg border border-brand-white/15 p-1.5 text-brand-white/75"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setEditingProject(proj);
                                setEditorOpen(true);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-brand-indigo px-3 py-1.5 text-xs font-semibold text-brand-sky"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              <span>Edit</span>
                            </button>

                            {confirmDeleteId === proj.id ? (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={async () => {
                                  await persistStoreToGitHub(
                                    {
                                      ...store,
                                      projects: store.projects.filter(
                                        (p) => p.id !== proj.id
                                      ),
                                    },
                                    `cms: delete project "${proj.titleEn}"`,
                                    proj.status === "DRAFT"
                                  );
                                  setConfirmDeleteId(null);
                                }}
                                className="rounded-lg bg-brand-orange px-2.5 py-1.5 text-xs font-bold"
                              >
                                Confirm
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(proj.id)}
                                className="rounded-lg border border-brand-orange/35 p-1.5 text-brand-orange"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                      {filteredProjects.length > adminProjectsLimit && (
                        <div className="flex justify-center pt-2">
                          <button
                            type="button"
                            onClick={() =>
                              setAdminProjectsLimit((prev) => prev + 24)
                            }
                            className="rounded-full border border-brand-white/20 px-6 py-2 text-xs font-semibold text-brand-sky hover:border-brand-orange hover:text-brand-white"
                          >
                            {t(
                              `Load More (${filteredProjects.length - adminProjectsLimit} remaining)`,
                              `عرض مشاريع أكتر (باقي ${filteredProjects.length - adminProjectsLimit})`
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {activeTab === "hero" && (
            <HeroFloatingManagerPanel
              initialWorkHeaderVisual={store.pages.work.headerVisual}
              workCopy={store.pages.work}
              designs={store.designs || []}
              projects={store.projects}
              media={store.media}
              busy={busy}
              onUploadSingle={handleUploadSingle}
              onSaveWorkHeaderVisual={async (nextVisual) => {
                await persistStoreToGitHub(
                  {
                    ...store,
                    pages: {
                      ...store.pages,
                      work: {
                        ...store.pages.work,
                        headerVisual: nextVisual,
                      },
                    },
                  },
                  "cms: update work header image and floating cards",
                  false
                );
              }}
            />
          )}

          {activeTab === "showcase" && (
            <div className="space-y-6">
              <h1 className="text-2xl font-bold">
                Interactive Showcase Preview
              </h1>
              <InteractiveProjectShowcase
                projects={store.projects}
                locale="en"
                isAdminInlinePreview
              />
            </div>
          )}

          {activeTab === "branding" && (
            <LogoBrandingPanel
              globalSettings={store.globalSettings}
              busy={busy}
              onUploadSingle={handleUploadSingle}
              onSaveGlobalSettings={async (nextGlobal) => {
                await persistStoreToGitHub(
                  { ...store, globalSettings: nextGlobal },
                  "cms: update studio logo and favicon",
                  false
                );
              }}
            />
          )}

          {activeTab === "designs" && (
            <DesignsManagerPanel
              initialDesigns={store.designs}
              initialMotion={store.showcaseMotion}
              initialInteractionConfig={store.interactionConfig}
              busy={busy}
              onUploadSingle={handleUploadSingle}
              onSaveDesigns={async (designs, showcaseMotion, interactionConfig) => {
                await persistStoreToGitHub(
                  {
                    ...store,
                    designs,
                    ...(showcaseMotion ? { showcaseMotion } : {}),
                    ...(interactionConfig ? { interactionConfig } : {}),
                  },
                  "cms: update poster designs, motion speed, and interactions",
                  false
                );
              }}
            />
          )}

          {activeTab === "servicesCards" && (
            <ServicesCardsManagerPanel
              initialCategories={store.categories}
              initialMotion={store.showcaseMotion}
              busy={busy}
              onUploadSingle={handleUploadSingle}
              onSave={async (categories, showcaseMotion) => {
                await persistStoreToGitHub(
                  { ...store, categories, showcaseMotion },
                  "cms: update services tilted cards",
                  false
                );
              }}
            />
          )}

          {activeTab === "caseStudies" && (
            <CaseStudiesManagerPanel
              initialCaseStudies={store.caseStudies}
              busy={busy}
              onUploadSingle={handleUploadSingle}
              onSaveCaseStudies={async (caseStudies) => {
                await persistStoreToGitHub(
                  { ...store, caseStudies },
                  "cms: update case studies page",
                  false
                );
              }}
            />
          )}

          {activeTab === "stackedCards" && (
            <StackedCardsManagerPanel
              initialCards={store.stackedCards}
              busy={busy}
              onUploadSingle={handleUploadSingle}
              onSaveCards={async (stackedCards) => {
                await persistStoreToGitHub(
                  { ...store, stackedCards },
                  "cms: update stacked cards",
                  false
                );
              }}
            />
          )}

          {activeTab === "mentors" && (
            <MentorsManagerPanel
              initialMentors={store.mentors}
              busy={busy}
              onUploadSingle={handleUploadSingle}
              onSaveMentors={async (mentors) => {
                await persistStoreToGitHub(
                  { ...store, mentors },
                  "cms: update mentors section",
                  false
                );
              }}
            />
          )}

          {activeTab === "availability" && (
            <BookingConfigPanel
              initialConfig={store.bookingConfig}
              busy={busy}
              onSaveConfig={async (cfg) => {
                const nextStore = { ...store, bookingConfig: cfg };
                await persistStoreToGitHub(
                  nextStore,
                  "cms: update booking availability and Google Form settings",
                  false
                );
              }}
              onOpenSocialSettings={() => setActiveTab("pages")}
            />
          )}

          {activeTab === "autoReply" && (
            <AutoReplyTemplatesPanel
              initialConfig={store.autoReplyConfig}
              media={store.media}
              busy={busy}
              onUploadSingle={handleUploadSingle}
              onSaveConfig={async (autoReplyConfig) => {
                await persistStoreToGitHub(
                  { ...store, autoReplyConfig },
                  "cms: update auto-reply email templates",
                  false
                );
              }}
            />
          )}

          {activeTab === "crm" && (
            <InquiriesCrmPanel
              inquiries={[]}
              onUpdateInquiry={async () => {}}
            />
          )}

          {activeTab === "seo" && (
            <SeoManagerPanel
              store={store}
              onSelectProject={(proj) => {
                setEditingProject(proj);
                setEditorOpen(true);
                setActiveTab("projects");
              }}
            />
          )}

          {activeTab === "pages" && (
            <WebsitePagesEditor
              pages={store.pages}
              globalSettings={store.globalSettings}
              categories={store.categories}
              busy={busy}
              onUploadSingle={handleUploadSingle}
              onSaveSection={handleSaveSection}
              onOpenHeroPhotosTab={() => setActiveTab("media")}
            />
          )}

          {activeTab === "media" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold">
                    {t(
                      `Media Library (${store.media.length})`,
                      `مكتبة الصور (${store.media.length})`
                    )}
                  </h1>
                  <p className="mt-1 text-xs text-brand-white/65">
                    {t(
                      "Draft saves to GitHub without rebuilding. Publish triggers GitHub Actions (~2–4 min).",
                      "الحفظ كمسودة يحفظ على GitHub بدون بناء. النشر يبدأ GitHub Actions (حوالي ٢–٤ دقائق)."
                    )}
                  </p>
                </div>
              </div>

              <BulkMediaQueue
                busy={busy}
                defaultCategory="general"
                onCommitBatch={handleCommitBulkBatch}
              />

              <div className="grid gap-4 sm:grid-cols-3">
                {store.media.map((m) => (
                  <div
                    key={m.id}
                    className="space-y-2 rounded-xl border border-brand-white/12 bg-brand-charcoal/70 p-3"
                  >
                    <img
                      src={m.url}
                      alt={m.altEn}
                      className="aspect-[16/10] w-full rounded-lg object-cover"
                    />
                    <p className="truncate text-xs font-bold">{m.filename}</p>
                    <p className="text-[11px] text-brand-sky">
                      {m.width}×{m.height} · {Math.round(m.bytes / 1024)} KB
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
