"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ImagePlus,
  Mail,
  Monitor,
  RotateCcw,
  Save,
  ShieldCheck,
  Smartphone,
  Trash2,
} from "lucide-react";
import {
  DEFAULT_AUTO_REPLY_CONFIG,
  DEFAULT_SERVICE_EMAIL_TEMPLATES,
  renderServiceAutoReplyEmail,
  STUDIO_FROM_EMAIL,
  STUDIO_FROM_NAME,
  type AutoReplyConfig,
  type BookingServiceId,
  type ServiceEmailTemplate,
} from "@/lib/email/service-templates";
import { FieldHelp, useAdminLang } from "./AdminLangContext";
import { cn } from "@/lib/utils";
import type { CmsMediaCategory, CmsMediaItem } from "@/types/cms";

const PLACEHOLDER_CHIPS = [
  "{{name}}",
  "{{service}}",
  "{{dateTime}}",
  "{{budget}}",
  "{{whatsapp}}",
];

function mergeWithDefaultTemplates(
  incoming?: ServiceEmailTemplate[]
): ServiceEmailTemplate[] {
  const list = Array.isArray(incoming) ? incoming : [];
  return DEFAULT_SERVICE_EMAIL_TEMPLATES.map((def) => {
    const saved = list.find((item) => item.serviceId === def.serviceId);
    return saved
      ? {
          ...def,
          ...saved,
          overlayOpacity:
            typeof saved.overlayOpacity === "number"
              ? Math.max(0.3, Math.min(0.9, saved.overlayOpacity))
              : def.overlayOpacity,
        }
      : { ...def };
  });
}

function normalizeAutoReplyConfig(cfg?: AutoReplyConfig): AutoReplyConfig {
  return {
    enabled: Boolean(cfg?.enabled),
    endpointUrl: (cfg?.endpointUrl || "").trim(),
    fromEmail: (cfg?.fromEmail || STUDIO_FROM_EMAIL).trim() || STUDIO_FROM_EMAIL,
    fromName: (cfg?.fromName || STUDIO_FROM_NAME).trim() || STUDIO_FROM_NAME,
    templates: mergeWithDefaultTemplates(cfg?.templates),
  };
}

export function AutoReplyTemplatesPanel({
  initialConfig,
  media,
  busy,
  onUploadSingle,
  onSaveConfig,
}: {
  initialConfig?: AutoReplyConfig;
  media: CmsMediaItem[];
  busy: boolean;
  onUploadSingle: (
    file: File,
    category: CmsMediaCategory
  ) => Promise<string | null>;
  onSaveConfig: (cfg: AutoReplyConfig) => Promise<void>;
}) {
  const { isAr, t } = useAdminLang();

  const [config, setConfig] = useState<AutoReplyConfig>(() =>
    normalizeAutoReplyConfig(initialConfig || DEFAULT_AUTO_REPLY_CONFIG)
  );
  const [selectedServiceId, setSelectedServiceId] =
    useState<BookingServiceId>("consultation");
  const [previewLocale, setPreviewLocale] = useState<"en" | "ar">(
    isAr ? "ar" : "en"
  );
  const [previewViewport, setPreviewViewport] = useState<"desktop" | "mobile">(
    "desktop"
  );
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [uploadingHeader, setUploadingHeader] = useState(false);

  useEffect(() => {
    setConfig(
      normalizeAutoReplyConfig(initialConfig || DEFAULT_AUTO_REPLY_CONFIG)
    );
  }, [initialConfig]);

  const activeTemplate = useMemo(
    () =>
      config.templates.find((tpl) => tpl.serviceId === selectedServiceId) ||
      config.templates[0],
    [config.templates, selectedServiceId]
  );

  const updateTemplate = (
    serviceId: BookingServiceId,
    patch: Partial<ServiceEmailTemplate>
  ) => {
    setConfig((prev) => ({
      ...prev,
      templates: prev.templates.map((tpl) =>
        tpl.serviceId === serviceId ? { ...tpl, ...patch } : tpl
      ),
    }));
  };

  const resetActiveTemplate = () => {
    const def = DEFAULT_SERVICE_EMAIL_TEMPLATES.find(
      (item) => item.serviceId === selectedServiceId
    );
    if (!def) return;
    updateTemplate(selectedServiceId, { ...def });
  };

  const handleHeaderUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingHeader(true);
    try {
      const url = await onUploadSingle(file, "general");
      if (url) {
        updateTemplate(selectedServiceId, { headerImageUrl: url });
      }
    } finally {
      setUploadingHeader(false);
    }
  };

  const appendPlaceholder = (
    field: "subjectEn" | "subjectAr" | "bodyEn" | "bodyAr",
    token: string
  ) => {
    const current = activeTemplate[field] || "";
    const spacer =
      current.length === 0 || current.endsWith(" ") || current.endsWith("\n")
        ? ""
        : " ";
    updateTemplate(selectedServiceId, { [field]: `${current}${spacer}${token}` });
  };

  const previewEmail = useMemo(() => {
    const isPreviewAr = previewLocale === "ar";
    return renderServiceAutoReplyEmail({
      template: activeTemplate,
      locale: previewLocale,
      vars: {
        name: isPreviewAr ? "أحمد محمد" : "Ahmed Mohamed",
        service: isPreviewAr ? activeTemplate.labelAr : activeTemplate.labelEn,
        dateTime: isPreviewAr
          ? "الأحد، ١٠ يناير ٢٠٢٧ - ٠٢:٠٠ م (Africa/Cairo)"
          : "Sunday, January 10, 2027 - 2:00 PM (Africa/Cairo)",
        budget: isPreviewAr ? "15,000 جنيه مصري" : "$800 USD",
        whatsapp: "+20 100 000 0000",
      },
    });
  }, [activeTemplate, previewLocale]);

  const handleSave = async () => {
    await onSaveConfig(normalizeAutoReplyConfig(config));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">
            {t("Auto-Reply Email Templates", "قوالب الرد التلقائي بالإيميل")}
          </h1>
          <p className="mt-1 text-xs text-brand-white/70">
            {t(
              "Send an automatic branded reply from portfolio@mostafakamshka.online based on the service the client selected. Google Forms and your Zoho notification copy remain unchanged.",
              "إرسال رد تلقائي بهوية الاستوديو من portfolio@mostafakamshka.online حسب الخدمة اللي اختارها العميل. نموذج Google Forms ونسخة إشعار Zoho تفضل شغالة زي ما هي بدون تغيير."
            )}
          </p>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={handleSave}
          className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-5 py-2.5 text-xs font-semibold text-brand-white transition-colors hover:bg-brand-electric disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          <span>{t("Save & Publish Templates", "حفظ ونشر القوالب")}</span>
        </button>
      </div>

      {/* Connection & Activation */}
      <div className="space-y-5 rounded-2xl border border-brand-white/12 bg-brand-indigo/25 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Mail className="h-4 w-4 text-brand-orange" />
            <h2 className="text-base font-bold">
              {t("Zoho ZeptoMail Connection", "ربط الإرسال عبر Zoho ZeptoMail")}
            </h2>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-brand-white/15 bg-brand-charcoal/70 px-3.5 py-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={config.enabled}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, enabled: e.target.checked }))
              }
              className="h-4 w-4 accent-brand-orange"
            />
            <span>
              {config.enabled
                ? t("Auto-reply enabled", "الرد التلقائي مفعّل")
                : t("Auto-reply paused", "الرد التلقائي متوقف")}
            </span>
          </label>
        </div>

        <div className="rounded-xl border border-brand-electric/35 bg-brand-charcoal/60 p-4 text-xs leading-relaxed text-brand-white/80">
          <div className="mb-1 flex items-center gap-2 font-bold text-brand-sky">
            <ShieldCheck className="h-4 w-4 text-brand-orange" />
            <span>
              {t(
                "Security note — no passwords or API keys are stored here",
                "ملاحظة أمان — لا يتم وضع أي باسوورد أو API Key هنا"
              )}
            </span>
          </div>
          {t(
            "Actual sending runs securely through Netlify Functions (studio-api/) connected to Zoho ZeptoMail using server environment variables. Never paste your Zoho password or ZeptoMail token into this dashboard or GitHub.",
            "الإرسال الفعلي يتم بأمان من خلال Netlify Functions داخل studio-api/ المتصلة بـ Zoho ZeptoMail عن طريق متغيرات البيئة على السيرفر. متكتبش أبداً باسوورد Zoho أو مفتاح ZeptoMail هنا أو على GitHub."
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-brand-sky">
              {t("Sender Email (From)", "إيميل المرسل (From)")}
            </label>
            <input
              type="email"
              value={config.fromEmail}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, fromEmail: e.target.value }))
              }
              placeholder={STUDIO_FROM_EMAIL}
              dir="ltr"
              className="mt-1.5 w-full rounded-xl border border-brand-white/15 bg-brand-charcoal px-3.5 py-2.5 text-xs text-brand-white focus:border-brand-electric focus:outline-none"
            />
            <FieldHelp
              en="Displayed sender address. Must match your verified Zoho ZeptoMail sender."
              ar="العنوان اللي يظهر للعميل إنه مرسل منه. لازم يكون موثّق في Zoho ZeptoMail."
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-brand-sky">
              {t("Sender Display Name", "اسم المرسل الظاهر")}
            </label>
            <input
              type="text"
              value={config.fromName}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, fromName: e.target.value }))
              }
              placeholder={STUDIO_FROM_NAME}
              className="mt-1.5 w-full rounded-xl border border-brand-white/15 bg-brand-charcoal px-3.5 py-2.5 text-xs text-brand-white focus:border-brand-electric focus:outline-none"
            />
            <FieldHelp
              en="Studio name shown beside the sender email inside the client inbox."
              ar="اسم الاستوديو اللي يظهر جنب الإيميل في صندوق وارد العميل."
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-brand-sky">
            {t(
              "Auto-Reply Endpoint URL (Google Apps Script Web App)",
              "رابط الرد التلقائي (Google Apps Script Web App)"
            )}
          </label>
          <input
            type="url"
            value={config.endpointUrl}
            onChange={(e) =>
              setConfig((prev) => ({ ...prev, endpointUrl: e.target.value }))
            }
            placeholder="https://script.google.com/macros/s/.../exec"
            dir="ltr"
            className="mt-1.5 w-full rounded-xl border border-brand-white/15 bg-brand-charcoal px-3.5 py-2.5 text-xs text-brand-white placeholder:text-brand-white/35 focus:border-brand-electric focus:outline-none"
          />
          <FieldHelp
            en="Deploy scripts/google-apps-script/booking-auto-reply.gs as a free Google Apps Script Web App, paste its /exec URL here, enable the toggle above, and Save."
            ar="ارفع كود scripts/google-apps-script/booking-auto-reply.gs مجاناً على Google Apps Script، الصق رابط الـ /exec هنا، فعّل الزر فوق، واضغط حفظ."
          />
        </div>
      </div>

      {/* Service Selector */}
      <div className="space-y-3 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-brand-sky">
            {t(
              "Choose a Service Template (8 Services)",
              "اختر قالب الخدمة (٨ خدمات)"
            )}
          </h2>
          <span className="text-[11px] text-brand-white/60">
            {t(
              "Each client receives the template matching the service they selected.",
              "كل عميل بيوصله القالب الخاص بالخدمة اللي اختارها في الفورم."
            )}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {config.templates.map((tpl) => {
            const isSelected = tpl.serviceId === selectedServiceId;
            return (
              <button
                key={tpl.serviceId}
                type="button"
                onClick={() => setSelectedServiceId(tpl.serviceId)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors",
                  isSelected
                    ? "border-brand-electric bg-brand-indigo text-brand-white"
                    : "border-brand-white/15 bg-brand-charcoal/70 text-brand-white/75 hover:border-brand-sky"
                )}
              >
                <span
                  className={cn(
                    "h-2 w-2 rounded-full",
                    tpl.enabled ? "bg-brand-orange" : "bg-brand-white/30"
                  )}
                />
                <span>{isAr ? tpl.labelAr : tpl.labelEn}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Editor + Live Preview Split */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Editor */}
        <div className="space-y-5 rounded-2xl border border-brand-white/12 bg-brand-indigo/20 p-6 xl:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-white/10 pb-4">
            <div>
              <h3 className="text-base font-bold">
                {isAr ? activeTemplate.labelAr : activeTemplate.labelEn}
              </h3>
              <p className="text-[11px] text-brand-white/60">
                ID: <code>{activeTemplate.serviceId}</code>
              </p>
            </div>

            <div className="flex items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-brand-white/15 bg-brand-charcoal/70 px-3 py-1.5 text-[11px] font-semibold">
                <input
                  type="checkbox"
                  checked={activeTemplate.enabled}
                  onChange={(e) =>
                    updateTemplate(selectedServiceId, {
                      enabled: e.target.checked,
                    })
                  }
                  className="h-3.5 w-3.5 accent-brand-orange"
                />
                <span>{t("Active", "مفعّل")}</span>
              </label>

              <button
                type="button"
                onClick={resetActiveTemplate}
                className="inline-flex items-center gap-1.5 rounded-full border border-brand-white/20 px-3 py-1.5 text-[11px] font-semibold text-brand-sky hover:border-brand-orange hover:text-brand-white"
              >
                <RotateCcw className="h-3 w-3" />
                <span>{t("Reset", "استعادة الافتراضي")}</span>
              </button>
            </div>
          </div>

          {/* Variable chips */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-brand-sky">
              {t(
                "Dynamic variables (click to insert into body):",
                "متغيرات تلقائية (اضغط لإضافتها داخل نص الرسالة):"
              )}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {PLACEHOLDER_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() =>
                    appendPlaceholder(isAr ? "bodyAr" : "bodyEn", chip)
                  }
                  className="rounded-md border border-brand-electric/40 bg-brand-charcoal px-2 py-1 font-mono text-[11px] text-brand-sky hover:border-brand-orange hover:text-brand-white"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          {/* Header / Background Design */}
          <div className="space-y-3 rounded-xl border border-brand-white/10 bg-brand-charcoal/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-brand-sky">
                {t(
                  "Template Header / Background Image",
                  "صورة / تصميم خلفية القالب"
                )}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-brand-indigo px-3 py-1.5 text-[11px] font-semibold text-brand-white hover:bg-brand-electric">
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>
                    {uploadingHeader
                      ? t("Uploading...", "جاري الرفع...")
                      : t("Upload Design", "رفع تصميم")}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      void handleHeaderUpload(file);
                      e.target.value = "";
                    }}
                  />
                </label>

                <button
                  type="button"
                  onClick={() => setMediaPickerOpen((prev) => !prev)}
                  className="rounded-lg border border-brand-white/20 px-3 py-1.5 text-[11px] font-semibold text-brand-sky hover:border-brand-orange"
                >
                  {t("Media Library", "مكتبة الصور")}
                </button>

                {activeTemplate.headerImageUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      updateTemplate(selectedServiceId, { headerImageUrl: "" })
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-brand-orange/45 px-2.5 py-1.5 text-[11px] font-semibold text-brand-orange hover:bg-brand-orange hover:text-brand-white"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>{t("Remove", "حذف")}</span>
                  </button>
                )}
              </div>
            </div>

            <input
              type="text"
              value={activeTemplate.headerImageUrl}
              onChange={(e) =>
                updateTemplate(selectedServiceId, {
                  headerImageUrl: e.target.value,
                })
              }
              placeholder="/uploads/general/... or https://..."
              dir="ltr"
              className="w-full rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-2 text-xs text-brand-white placeholder:text-brand-white/35 focus:border-brand-electric focus:outline-none"
            />
            <FieldHelp
              en="Upload your designed background image. Text sits cleanly on top with a dark brand overlay. Recommended width: 1200px."
              ar="ارفع التصميم اللي عملته كخلفية للقالب، والنص هيظهر فوقه بوضوح مع طبقة تظليل بهوية الاستوديو. العرض المقترح: 1200px."
            />

            {mediaPickerOpen && (
              <div className="grid max-h-48 grid-cols-3 gap-2 overflow-y-auto rounded-lg border border-brand-white/10 bg-brand-charcoal p-2 sm:grid-cols-4">
                {media.length === 0 ? (
                  <p className="col-span-full py-4 text-center text-[11px] text-brand-white/50">
                    {t("No images in media library yet.", "مكتبة الصور فارغة حالياً.")}
                  </p>
                ) : (
                  media.slice(0, 24).map((asset) => (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() => {
                        updateTemplate(selectedServiceId, {
                          headerImageUrl: asset.url,
                        });
                        setMediaPickerOpen(false);
                      }}
                      className="overflow-hidden rounded-lg border border-brand-white/15 hover:border-brand-orange"
                    >
                      <img
                        src={asset.url}
                        alt={asset.altEn || asset.filename}
                        className="aspect-[16/10] w-full object-cover"
                      />
                    </button>
                  ))
                )}
              </div>
            )}

            <div className="pt-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-brand-white/75">
                  {t("Overlay Darkness", "درجة تظليل الخلفية")}
                </span>
                <span className="font-mono text-brand-sky">
                  {Math.round(activeTemplate.overlayOpacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.3}
                max={0.9}
                step={0.05}
                value={activeTemplate.overlayOpacity}
                onChange={(e) =>
                  updateTemplate(selectedServiceId, {
                    overlayOpacity: Number(e.target.value),
                  })
                }
                className="mt-1.5 w-full accent-brand-orange"
              />
            </div>
          </div>

          {/* Subjects & Bodies */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-brand-sky">
                {t("Subject (English)", "عنوان الرسالة (إنجليزي)")}
              </label>
              <input
                type="text"
                dir="ltr"
                value={activeTemplate.subjectEn}
                onChange={(e) =>
                  updateTemplate(selectedServiceId, {
                    subjectEn: e.target.value,
                  })
                }
                className="mt-1.5 w-full rounded-xl border border-brand-white/15 bg-brand-charcoal px-3.5 py-2.5 text-xs text-brand-white focus:border-brand-electric focus:outline-none"
              />
              <FieldHelp
                en="Email subject line shown when the client submitted from the /en/ site."
                ar="عنوان الإيميل اللي يوصل للعميل لو بعت من النسخة الإنجليزية."
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-sky">
                {t("Message Body (English)", "نص الرسالة (إنجليزي)")}
              </label>
              <textarea
                rows={5}
                dir="ltr"
                value={activeTemplate.bodyEn}
                onChange={(e) =>
                  updateTemplate(selectedServiceId, { bodyEn: e.target.value })
                }
                className="mt-1.5 w-full rounded-xl border border-brand-white/15 bg-brand-charcoal px-3.5 py-2.5 text-xs leading-relaxed text-brand-white focus:border-brand-electric focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-sky">
                {t("Subject (Arabic)", "عنوان الرسالة (عربي)")}
              </label>
              <input
                type="text"
                dir="rtl"
                value={activeTemplate.subjectAr}
                onChange={(e) =>
                  updateTemplate(selectedServiceId, {
                    subjectAr: e.target.value,
                  })
                }
                className="mt-1.5 w-full rounded-xl border border-brand-white/15 bg-brand-charcoal px-3.5 py-2.5 text-xs text-brand-white focus:border-brand-electric focus:outline-none"
              />
              <FieldHelp
                en="Email subject line shown when the client submitted from the /ar/ site."
                ar="عنوان الإيميل اللي يوصل للعميل لو بعت من النسخة العربية."
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-sky">
                {t("Message Body (Arabic)", "نص الرسالة (عربي)")}
              </label>
              <textarea
                rows={5}
                dir="rtl"
                value={activeTemplate.bodyAr}
                onChange={(e) =>
                  updateTemplate(selectedServiceId, { bodyAr: e.target.value })
                }
                className="mt-1.5 w-full rounded-xl border border-brand-white/15 bg-brand-charcoal px-3.5 py-2.5 text-xs leading-relaxed text-brand-white focus:border-brand-electric focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Live Preview */}
        <div className="space-y-4 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5 xl:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-brand-orange" />
              <h3 className="text-sm font-bold">
                {t("Live Email Preview", "معاينة شكل الإيميل قبل الحفظ")}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-full border border-brand-white/15 bg-brand-charcoal p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setPreviewLocale("en")}
                  className={cn(
                    "rounded-full px-3 py-1 font-semibold",
                    previewLocale === "en"
                      ? "bg-brand-indigo text-brand-white"
                      : "text-brand-white/65"
                  )}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewLocale("ar")}
                  className={cn(
                    "rounded-full px-3 py-1 font-semibold",
                    previewLocale === "ar"
                      ? "bg-brand-indigo text-brand-white"
                      : "text-brand-white/65"
                  )}
                >
                  AR
                </button>
              </div>

              <div className="inline-flex rounded-full border border-brand-white/15 bg-brand-charcoal p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setPreviewViewport("desktop")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold",
                    previewViewport === "desktop"
                      ? "bg-brand-indigo text-brand-white"
                      : "text-brand-white/65"
                  )}
                >
                  <Monitor className="h-3 w-3" />
                  <span>{t("Desktop", "ديسكتوب")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewViewport("mobile")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold",
                    previewViewport === "mobile"
                      ? "bg-brand-indigo text-brand-white"
                      : "text-brand-white/65"
                  )}
                >
                  <Smartphone className="h-3 w-3" />
                  <span>{t("Mobile", "موبايل")}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Inbox header mockup */}
          <div className="space-y-1 rounded-xl border border-brand-white/12 bg-brand-charcoal/80 p-3.5 text-xs">
            <div>
              <span className="text-brand-white/55">{t("From:", "من:")} </span>
              <span className="font-semibold text-brand-white">
                {config.fromName} &lt;{config.fromEmail}&gt;
              </span>
            </div>
            <div>
              <span className="text-brand-white/55">
                {t("Subject:", "العنوان:")}{" "}
              </span>
              <span className="font-semibold text-brand-sky">
                {previewEmail.subject}
              </span>
            </div>
          </div>

          <div className="flex justify-center overflow-x-auto rounded-xl border border-brand-white/10 bg-[#111319] p-3">
            <iframe
              title="Email template preview"
              sandbox=""
              srcDoc={previewEmail.htmlBody}
              style={{
                width: previewViewport === "mobile" ? 360 : 600,
                maxWidth: "100%",
                height: 620,
              }}
              className="rounded-xl border border-brand-white/10 bg-[#181A21]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
