"use client";

import { useState } from "react";
import { Image as ImageIcon, RotateCcw, Save, Upload } from "lucide-react";
import { FieldHelp, useAdminLang } from "./AdminLangContext";
import type { CmsGlobalSettings } from "@/types/cms";

export function LogoBrandingPanel({
  globalSettings,
  busy,
  onUploadSingle,
  onSaveGlobalSettings,
}: {
  globalSettings: CmsGlobalSettings;
  busy: boolean;
  onUploadSingle: (
    file: File,
    category: "hero" | "logo" | "project" | "general"
  ) => Promise<string | null>;
  onSaveGlobalSettings: (next: CmsGlobalSettings) => Promise<void>;
}) {
  const { t } = useAdminLang();
  const [form, setForm] = useState<CmsGlobalSettings>(globalSettings);

  const handleUploadField = async (
    file: File,
    field: "lightLogoUrl" | "darkLogoUrl" | "faviconUrl" | "defaultOgImageUrl"
  ) => {
    const url = await onUploadSingle(file, "logo");
    if (url) {
      setForm((prev) => ({
        ...prev,
        [field]: url,
        ...(field === "lightLogoUrl" ? { primaryLogoUrl: url } : {}),
      }));
    }
  };

  const lightPreview = form.lightLogoUrl || form.primaryLogoUrl || "";
  const darkPreview = form.darkLogoUrl || "";
  const heightPx = form.headerLogoHeightPx || 36;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
            {t("Brand Identity & Site Icons", "الهوية البصرية وأيقونات الموقع")}
          </p>
          <h1 className="mt-1 text-2xl font-bold">
            {t("Logo & Favicon", "الشعار وأيقونة الموقع")}
          </h1>
          <FieldHelp
            en="Manage your header/footer logos, browser tab favicon, and social sharing preview image."
            ar="تحكم في شعار الهيدر والفوتر وأيقونة التبويب وصورة المشاركة على السوشيال ميديا."
          />
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => onSaveGlobalSettings(form)}
          className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-5 py-2 text-xs font-semibold text-brand-white hover:bg-brand-electric disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" />
          <span>{t("Save & Publish Logo Settings", "حفظ ونشر إعدادات الشعار")}</span>
        </button>
      </div>

      {/* Live Preview Before Saving */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-brand-white/15 bg-brand-charcoal p-5 space-y-3">
          <p className="text-[11px] font-semibold tracking-wider text-brand-sky uppercase">
            {t("Dark Header / Footer Preview", "معاينة على خلفية داكنة (الهيدر والفوتر)")}
          </p>
          <div className="flex items-center justify-between rounded-xl border border-brand-white/10 bg-brand-charcoal px-4 py-3">
            {lightPreview ? (
              <img
                src={lightPreview}
                alt={t("Light logo preview", "معاينة الشعار الفاتح")}
                style={{ height: `${heightPx}px` }}
                className="w-auto max-w-[200px] object-contain"
              />
            ) : (
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full border border-brand-electric/50 bg-brand-indigo text-xs font-bold text-brand-white">
                  MK
                </span>
                <span className="text-sm font-bold text-brand-white">
                  {form.studioNameEn}
                </span>
              </div>
            )}
            <span className="text-[11px] text-brand-white/50">
              {t(`${heightPx}px height`, `الارتفاع ${heightPx} بكسل`)}
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-brand-white/15 bg-brand-white p-5 space-y-3 text-brand-charcoal">
          <p className="text-[11px] font-semibold tracking-wider text-brand-indigo uppercase">
            {t("Light Surface Preview", "معاينة على خلفية فاتحة")}
          </p>
          <div className="flex items-center justify-between rounded-xl border border-brand-charcoal/10 bg-brand-white px-4 py-3">
            {darkPreview ? (
              <img
                src={darkPreview}
                alt={t("Dark logo preview", "معاينة الشعار الداكن")}
                style={{ height: `${heightPx}px` }}
                className="w-auto max-w-[200px] object-contain"
              />
            ) : (
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-indigo text-xs font-bold text-brand-white">
                  MK
                </span>
                <span className="text-sm font-bold text-brand-indigo">
                  {form.studioNameEn}
                </span>
              </div>
            )}
            <span className="text-[11px] text-brand-charcoal/55">
              {t(`${heightPx}px height`, `الارتفاع ${heightPx} بكسل`)}
            </span>
          </div>
        </div>
      </div>

      {/* Header Display Size */}
      <div className="rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-brand-sky uppercase">
            {t("Header Display Size", "حجم الشعار في الهيدر")}
          </span>
          <span className="font-mono text-xs font-semibold text-brand-white">
            {heightPx}px
          </span>
        </div>
        <FieldHelp
          en="Adjusts the rendered height of the logo in the top navigation bar (24px–64px)."
          ar="يحدد ارتفاع الشعار الظاهر في شريط التنقل العلوي (من ٢٤ إلى ٦٤ بكسل)."
        />
        <input
          type="range"
          min={24}
          max={64}
          step={2}
          value={heightPx}
          onChange={(e) =>
            setForm((p) => ({
              ...p,
              headerLogoHeightPx: Number(e.target.value),
            }))
          }
          className="w-full accent-brand-orange"
        />
      </div>

      {/* Logo Upload Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Light Logo */}
        <div className="rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-brand-sky uppercase">
              {t("Light Logo (Dark Backgrounds)", "الشعار الفاتح (للخلفيات الداكنة)")}
            </span>
            {lightPreview && (
              <button
                type="button"
                onClick={() =>
                  setForm((p) => ({
                    ...p,
                    lightLogoUrl: "",
                    primaryLogoUrl: "",
                  }))
                }
                className="inline-flex items-center gap-1 text-[11px] text-brand-white/70 hover:text-brand-orange"
              >
                <RotateCcw className="h-3 w-3" />
                <span>{t("Clear", "مسح")}</span>
              </button>
            )}
          </div>
          <FieldHelp
            en="Used in the dark header and footer. Leave empty to keep the default MK badge."
            ar="يظهر في الهيدر والفوتر الداكن. اتركه فارغاً لاستخدام شارة MK الافتراضية."
          />
          <input
            type="text"
            value={lightPreview}
            onChange={(e) =>
              setForm((p) => ({
                ...p,
                lightLogoUrl: e.target.value,
                primaryLogoUrl: e.target.value,
              }))
            }
            placeholder={t("Empty = keep default MK badge", "فارغ = الإبقاء على شارة MK")}
            className="w-full rounded-xl border border-brand-white/15 bg-brand-charcoal px-3 py-2 text-xs text-brand-white"
          />
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-brand-electric px-4 py-2 text-xs font-semibold text-brand-white hover:bg-brand-orange">
            <Upload className="h-3.5 w-3.5" />
            <span>{t("Upload Light Logo", "رفع الشعار الفاتح")}</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) await handleUploadField(file, "lightLogoUrl");
                e.target.value = "";
              }}
            />
          </label>
        </div>

        {/* Dark Logo */}
        <div className="rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-brand-sky uppercase">
              {t("Dark Logo (Light Backgrounds)", "الشعار الداكن (للخلفيات الفاتحة)")}
            </span>
            {darkPreview && (
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, darkLogoUrl: "" }))}
                className="inline-flex items-center gap-1 text-[11px] text-brand-white/70 hover:text-brand-orange"
              >
                <RotateCcw className="h-3 w-3" />
                <span>{t("Clear", "مسح")}</span>
              </button>
            )}
          </div>
          <FieldHelp
            en="Used on light surfaces when needed. Leave empty to keep the default MK badge."
            ar="يظهر على الأقسام ذات الخلفية الفاتحة. اتركه فارغاً لاستخدام شارة MK."
          />
          <input
            type="text"
            value={darkPreview}
            onChange={(e) =>
              setForm((p) => ({ ...p, darkLogoUrl: e.target.value }))
            }
            placeholder={t("Empty = keep default MK badge", "فارغ = الإبقاء على شارة MK")}
            className="w-full rounded-xl border border-brand-white/15 bg-brand-charcoal px-3 py-2 text-xs text-brand-white"
          />
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-brand-electric px-4 py-2 text-xs font-semibold text-brand-white hover:bg-brand-orange">
            <Upload className="h-3.5 w-3.5" />
            <span>{t("Upload Dark Logo", "رفع الشعار الداكن")}</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) await handleUploadField(file, "darkLogoUrl");
                e.target.value = "";
              }}
            />
          </label>
        </div>
      </div>

      {/* Favicon & Social Preview */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-brand-sky uppercase">
            <ImageIcon className="h-4 w-4 text-brand-orange" />
            <span>{t("Favicon / Browser Tab Icon", "أيقونة التبويب (Favicon)")}</span>
          </div>
          <FieldHelp
            en="Small square icon shown in browser tabs and search results."
            ar="الأيقونة المربعة الصغيرة التي تظهر في تبويب المتصفح ونتائج البحث."
          />
          <div className="flex items-center gap-3">
            {form.faviconUrl && (
              <img
                src={form.faviconUrl}
                alt={t("Favicon", "أيقونة الموقع")}
                className="h-10 w-10 rounded-lg border border-brand-white/15 bg-brand-charcoal object-contain p-1"
              />
            )}
            <input
              type="text"
              value={form.faviconUrl}
              onChange={(e) =>
                setForm((p) => ({ ...p, faviconUrl: e.target.value }))
              }
              placeholder="/media/..."
              className="w-full rounded-xl border border-brand-white/15 bg-brand-charcoal px-3 py-2 text-xs text-brand-white"
            />
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-brand-white/20 px-4 py-2 text-xs font-semibold text-brand-white hover:border-brand-sky">
            <Upload className="h-3.5 w-3.5" />
            <span>{t("Upload Site Icon", "رفع أيقونة الموقع")}</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) await handleUploadField(file, "faviconUrl");
                e.target.value = "";
              }}
            />
          </label>
        </div>

        <div className="rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-brand-sky uppercase">
            <ImageIcon className="h-4 w-4 text-brand-orange" />
            <span>{t("Social Sharing Preview (OG Image)", "صورة المشاركة على السوشيال ميديا")}</span>
          </div>
          <FieldHelp
            en="Default thumbnail shown when sharing links on WhatsApp, LinkedIn, or X."
            ar="الصورة الافتراضية التي تظهر عند مشاركة رابط الموقع على واتساب أو لينكدإن."
          />
          <input
            type="text"
            value={form.defaultOgImageUrl}
            onChange={(e) =>
              setForm((p) => ({ ...p, defaultOgImageUrl: e.target.value }))
            }
            placeholder="/media/hero/home-hero-1920w.webp"
            className="w-full rounded-xl border border-brand-white/15 bg-brand-charcoal px-3 py-2 text-xs text-brand-white"
          />
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-brand-white/20 px-4 py-2 text-xs font-semibold text-brand-white hover:border-brand-sky">
            <Upload className="h-3.5 w-3.5" />
            <span>{t("Upload Social Preview Image", "رفع صورة المشاركة")}</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) await handleUploadField(file, "defaultOgImageUrl");
                e.target.value = "";
              }}
            />
          </label>
        </div>
      </div>
    </div>
  );
}
