"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  Clock,
  Lock,
  Mail,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Unlock,
} from "lucide-react";
import {
  buildAllTimeOptions,
  DEFAULT_24H_WEEKLY_SCHEDULE,
  formatSlotLabel,
} from "@/lib/booking/availability";
import { FieldHelp, useAdminLang } from "./AdminLangContext";
import { cn } from "@/lib/utils";
import type {
  CmsBookingConfig,
  CmsDateException,
  CmsWeekdayKey,
} from "@/types/cms";

const WEEKDAY_META: Array<{ key: CmsWeekdayKey; en: string; ar: string }> = [
  { key: "0", en: "Sunday", ar: "الأحد" },
  { key: "1", en: "Monday", ar: "الإثنين" },
  { key: "2", en: "Tuesday", ar: "الثلاثاء" },
  { key: "3", en: "Wednesday", ar: "الأربعاء" },
  { key: "4", en: "Thursday", ar: "الخميس" },
  { key: "5", en: "Friday", ar: "الجمعة" },
  { key: "6", en: "Saturday", ar: "السبت" },
];

const DEFAULT_BOOKING_CONFIG: CmsBookingConfig = {
  studioEmail: "",
  bookingClosed: false,
  slotDurationMinutes: 30,
  weeklySchedule: structuredClone(DEFAULT_24H_WEEKLY_SCHEDULE),
  dateExceptions: [],
  blockedDates: [],
  blockedTimeSlots: [],
};

function addDaysToIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

function addMonthsToIso(isoDate: string, months: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + months, d));
  return dt.toISOString().slice(0, 10);
}

export function BookingConfigPanel({
  initialConfig,
  busy,
  onSaveConfig,
  onOpenSocialSettings,
}: {
  initialConfig?: CmsBookingConfig;
  busy: boolean;
  onSaveConfig: (cfg: CmsBookingConfig) => Promise<void>;
  onOpenSocialSettings: () => void;
}) {
  const { isAr, t } = useAdminLang();

  const [config, setConfig] = useState<CmsBookingConfig>(() => ({
    ...DEFAULT_BOOKING_CONFIG,
    ...initialConfig,
    slotDurationMinutes:
      initialConfig?.slotDurationMinutes === 60 ? 60 : 30,
    weeklySchedule:
      initialConfig?.weeklySchedule ||
      structuredClone(DEFAULT_24H_WEEKLY_SCHEDULE),
    dateExceptions: initialConfig?.dateExceptions || [],
    blockedDates: initialConfig?.blockedDates || [],
    blockedTimeSlots: initialConfig?.blockedTimeSlots || [],
  }));

  useEffect(() => {
    if (!initialConfig) return;
    setConfig({
      ...DEFAULT_BOOKING_CONFIG,
      ...initialConfig,
      slotDurationMinutes:
        initialConfig.slotDurationMinutes === 60 ? 60 : 30,
      weeklySchedule:
        initialConfig.weeklySchedule ||
        structuredClone(DEFAULT_24H_WEEKLY_SCHEDULE),
      dateExceptions: initialConfig.dateExceptions || [],
      blockedDates: initialConfig.blockedDates || [],
      blockedTimeSlots: initialConfig.blockedTimeSlots || [],
    });
  }, [initialConfig]);

  const slotDuration: 30 | 60 =
    config.slotDurationMinutes === 60 ? 60 : 30;

  const startTimeOptions = useMemo(
    () => buildAllTimeOptions(slotDuration),
    [slotDuration]
  );
  const endTimeOptions = useMemo(
    () => [
      ...buildAllTimeOptions(slotDuration).slice(1),
      { value: "24:00", en: "12:00 AM (End of Day)", ar: "١٢:٠٠ ص (نهاية اليوم)" },
    ],
    [slotDuration]
  );

  // Date / range exception draft state
  const [exStartDate, setExStartDate] = useState("");
  const [exEndDate, setExEndDate] = useState("");
  const [exMode, setExMode] = useState<"CLOSED" | "OPEN_CUSTOM">("CLOSED");
  const [exStartTime, setExStartTime] = useState("14:00");
  const [exEndTime, setExEndTime] = useState("22:00");
  const [exLabel, setExLabel] = useState("");

  // Specific time slot block draft state
  const [slotDate, setSlotDate] = useState("");
  const [slotTime, setSlotTime] = useState<string>("00:00");

  const applyQuickPeriod = (
    kind: "1d" | "1w" | "2w" | "1m" | "3m"
  ) => {
    const base =
      exStartDate ||
      new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(
        new Date()
      );
    if (!exStartDate) setExStartDate(base);
    if (kind === "1d") setExEndDate(base);
    else if (kind === "1w") setExEndDate(addDaysToIso(base, 6));
    else if (kind === "2w") setExEndDate(addDaysToIso(base, 13));
    else if (kind === "1m") setExEndDate(addMonthsToIso(base, 1));
    else if (kind === "3m") setExEndDate(addMonthsToIso(base, 3));
  };

  const addDateException = () => {
    if (!exStartDate) return;
    const end = exEndDate && exEndDate >= exStartDate ? exEndDate : exStartDate;
    const nextItem: CmsDateException = {
      id: `ex-${Date.now()}`,
      startDate: exStartDate,
      endDate: end,
      mode: exMode,
      startTime: exMode === "OPEN_CUSTOM" ? exStartTime : undefined,
      endTime: exMode === "OPEN_CUSTOM" ? exEndTime : undefined,
      label: exLabel.trim() || undefined,
    };
    setConfig((prev) => ({
      ...prev,
      dateExceptions: [...(prev.dateExceptions || []), nextItem],
    }));
    setExStartDate("");
    setExEndDate("");
    setExLabel("");
  };

  const removeDateException = (id: string) => {
    setConfig((prev) => ({
      ...prev,
      dateExceptions: (prev.dateExceptions || []).filter((e) => e.id !== id),
    }));
  };

  const removeLegacyBlockedDate = (date: string) => {
    setConfig((prev) => ({
      ...prev,
      blockedDates: prev.blockedDates.filter((d) => d !== date),
    }));
  };

  const updateWeekday = (
    key: CmsWeekdayKey,
    patch: Partial<{ enabled: boolean; start: string; end: string }>
  ) => {
    setConfig((prev) => {
      const current =
        prev.weeklySchedule || structuredClone(DEFAULT_24H_WEEKLY_SCHEDULE);
      return {
        ...prev,
        weeklySchedule: {
          ...current,
          [key]: { ...current[key], ...patch },
        },
      };
    });
  };

  const resetWeeklyTo24h = () => {
    setConfig((prev) => ({
      ...prev,
      weeklySchedule: structuredClone(DEFAULT_24H_WEEKLY_SCHEDULE),
    }));
  };

  const addBlockedTimeSlot = () => {
    if (!slotDate || !slotTime) return;
    setConfig((prev) => {
      const exists = prev.blockedTimeSlots.some(
        (s) => s.date === slotDate && s.time === slotTime
      );
      if (exists) return prev;
      return {
        ...prev,
        blockedTimeSlots: [
          ...prev.blockedTimeSlots,
          { id: `${slotDate}-${slotTime}`, date: slotDate, time: slotTime },
        ].sort((a, b) =>
          `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)
        ),
      };
    });
  };

  const removeBlockedTimeSlot = (id: string) => {
    setConfig((prev) => ({
      ...prev,
      blockedTimeSlots: prev.blockedTimeSlots.filter((s) => s.id !== id),
    }));
  };

  const weekly =
    config.weeklySchedule || DEFAULT_24H_WEEKLY_SCHEDULE;
  const exceptions = config.dateExceptions || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
            {t(
              "Home & Contact Booking Calendar (Africa/Cairo)",
              "تقويم ونموذج الحجز في الرئيسية والتواصل (بتوقيت القاهرة Africa/Cairo)"
            )}
          </p>
          <h1 className="mt-1 text-2xl font-bold">
            {t("Booking & Flexible Availability", "إعدادات الحجز والتوفر المرن")}
          </h1>
          <FieldHelp
            en="Priority order: Date/Range Exception > Weekly Schedule > 24-hour default. Changes apply to the live site after saving and publishing."
            ar="ترتيب الأولوية: استثناء التاريخ أو الفترة > الجدول الأسبوعي > الافتراضي ٢٤ ساعة. التعديلات تظهر على الموقع بعد الحفظ والنشر."
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenSocialSettings}
            className="rounded-full border border-brand-white/20 px-4 py-2 text-xs font-semibold text-brand-white hover:border-brand-sky hover:text-brand-sky"
          >
            {t("Edit Social Links", "تعديل روابط السوشيال ميديا")}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onSaveConfig(config)}
            className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-5 py-2 text-xs font-semibold text-brand-white hover:bg-brand-electric disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span>
              {t(
                "Save & Publish Booking Settings",
                "حفظ ونشر إعدادات الحجز"
              )}
            </span>
          </button>
        </div>
      </div>

      {/* Studio Email, Slot Length & Global Open/Close */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-brand-sky uppercase">
            <Mail className="h-4 w-4 text-brand-orange" />
            <span>{t("Studio Recipient Email", "البريد المستلم للحجوزات")}</span>
          </div>
          <FieldHelp
            en="Prefills the visitor's email app when they submit the booking form."
            ar="البريد الذي يُملأ تلقائياً في تطبيق البريد عند إرسال العميل لنموذج الحجز."
          />
          <input
            type="email"
            value={config.studioEmail}
            onChange={(e) =>
              setConfig((p) => ({ ...p, studioEmail: e.target.value }))
            }
            placeholder={t("studio@yourdomain.com", "studio@yourdomain.com")}
            className="w-full rounded-xl border border-brand-white/15 bg-brand-charcoal px-4 py-2.5 text-sm text-brand-white placeholder:text-brand-white/35 focus:border-brand-electric focus:outline-none"
          />
        </div>

        <div className="rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-brand-sky uppercase">
            <Clock className="h-4 w-4 text-brand-orange" />
            <span>{t("Slot Length", "مدة الموعد الواحد")}</span>
          </div>
          <FieldHelp
            en="Controls whether calendar times are offered every 30 minutes or every 60 minutes."
            ar="يحدد هل تظهر المواعيد في التقويم كل ٣٠ دقيقة أم كل ٦٠ دقيقة."
          />
          <div className="grid grid-cols-2 gap-2 pt-1">
            {([30, 60] as const).map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() =>
                  setConfig((p) => ({ ...p, slotDurationMinutes: mins }))
                }
                className={cn(
                  "rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors",
                  slotDuration === mins
                    ? "border-brand-orange bg-brand-orange/20 text-brand-white"
                    : "border-brand-white/15 bg-brand-charcoal text-brand-white/70 hover:border-brand-sky"
                )}
              >
                {mins === 30
                  ? t("30 Minutes", "٣٠ دقيقة")
                  : t("60 Minutes", "٦٠ دقيقة")}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-brand-sky uppercase">
              {config.bookingClosed ? (
                <Lock className="h-4 w-4 text-brand-orange" />
              ) : (
                <Unlock className="h-4 w-4 text-brand-sky" />
              )}
              <span>{t("Global Booking Switch", "حالة الحجز العامة")}</span>
            </div>
            <FieldHelp
              en="Quickly pause all bookings across the site without deleting your schedule."
              ar="إيقاف جميع الحجوزات مؤقتاً على الموقع دون مسح جدولك."
            />
          </div>
          <button
            type="button"
            onClick={() =>
              setConfig((p) => ({ ...p, bookingClosed: !p.bookingClosed }))
            }
            className={cn(
              "inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition-colors",
              config.bookingClosed
                ? "border-brand-orange bg-brand-orange/20 text-brand-white"
                : "border-brand-electric/50 bg-brand-electric/15 text-brand-sky"
            )}
          >
            {config.bookingClosed ? (
              <>
                <Lock className="h-3.5 w-3.5" />
                <span>
                  {t("Booking Closed (Click to Reopen)", "الحجز مغلق (اضغط للفتح)")}
                </span>
              </>
            ) : (
              <>
                <Unlock className="h-3.5 w-3.5" />
                <span>
                  {t("Booking Open (Click to Close All)", "الحجز مفتوح (اضغط للإغلاق)")}
                </span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Priority 1: Date & Period Exceptions (Days / Weeks / Months, Close or Custom Open Hours) */}
      <div className="rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5 space-y-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-brand-sky uppercase">
            <Calendar className="h-4 w-4 text-brand-orange" />
            <span>
              {t(
                "Priority 1 — Date & Period Exceptions (Days / Weeks / Months)",
                "الأولوية ١ — استثناءات التواريخ والفترات (أيام / أسابيع / شهور)"
              )}
            </span>
          </div>
          <FieldHelp
            en="Override any single day or date range (from–to) to close it completely or open it with custom hours. Overrides the weekly schedule."
            ar="عدّل أي يوم أو فترة (من – إلى) لإغلاقها تماماً أو فتحها بساعات مخصصة. هذا الإعداد يتفوق على الجدول الأسبوعي."
          />
        </div>

        {/* Quick Period Helpers */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold text-brand-white/60">
            {t("Quick Period:", "مدة سريعة:")}
          </span>
          {(
            [
              ["1d", "Single Day", "يوم واحد"],
              ["1w", "1 Week", "أسبوع"],
              ["2w", "2 Weeks", "أسبوعين"],
              ["1m", "1 Month", "شهر"],
              ["3m", "3 Months", "٣ شهور"],
            ] as const
          ).map(([id, en, ar]) => (
            <button
              key={id}
              type="button"
              onClick={() => applyQuickPeriod(id)}
              className="rounded-full border border-brand-white/15 bg-brand-charcoal px-3 py-1 text-[11px] font-semibold text-brand-white/80 hover:border-brand-sky hover:text-brand-sky"
            >
              {t(en, ar)}
            </button>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <label className="block text-[11px] font-semibold text-brand-sky">
              {t("From Date", "من تاريخ")}
            </label>
            <input
              type="date"
              value={exStartDate}
              onChange={(e) => setExStartDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-brand-white/15 bg-brand-charcoal px-3 py-2 text-xs text-brand-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-brand-sky">
              {t("To Date (optional)", "إلى تاريخ (اختياري)")}
            </label>
            <input
              type="date"
              value={exEndDate}
              min={exStartDate || undefined}
              onChange={(e) => setExEndDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-brand-white/15 bg-brand-charcoal px-3 py-2 text-xs text-brand-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-brand-sky">
              {t("Rule Action", "نوع الاستثناء")}
            </label>
            <select
              value={exMode}
              onChange={(e) =>
                setExMode(e.target.value as "CLOSED" | "OPEN_CUSTOM")
              }
              className="mt-1 w-full rounded-xl border border-brand-white/15 bg-brand-charcoal px-3 py-2 text-xs text-brand-white"
            >
              <option value="CLOSED">
                {t("Close Day(s)", "إغلاق اليوم / الفترة")}
              </option>
              <option value="OPEN_CUSTOM">
                {t("Open Custom Hours", "فتح بساعات مخصصة")}
              </option>
            </select>
          </div>

          {exMode === "OPEN_CUSTOM" ? (
            <>
              <div>
                <label className="block text-[11px] font-semibold text-brand-sky">
                  {t("Open From", "مفتوح من")}
                </label>
                <select
                  value={exStartTime}
                  onChange={(e) => setExStartTime(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-brand-white/15 bg-brand-charcoal px-3 py-2 text-xs text-brand-white"
                >
                  {startTimeOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {isAr ? opt.ar : opt.en}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-brand-sky">
                  {t("Open Until", "مفتوح حتى")}
                </label>
                <select
                  value={exEndTime}
                  onChange={(e) => setExEndTime(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-brand-white/15 bg-brand-charcoal px-3 py-2 text-xs text-brand-white"
                >
                  {endTimeOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {isAr ? opt.ar : opt.en}
                    </option>
                  ))}
                </select>
              </div>
            </>
          ) : (
            <div className="lg:col-span-2">
              <label className="block text-[11px] font-semibold text-brand-sky">
                {t("Note / Label (optional)", "ملاحظة / اسم (اختياري)")}
              </label>
              <input
                type="text"
                value={exLabel}
                onChange={(e) => setExLabel(e.target.value)}
                placeholder={t("e.g. Holiday or Travel", "مثال: إجازة أو سفر")}
                className="mt-1 w-full rounded-xl border border-brand-white/15 bg-brand-charcoal px-3 py-2 text-xs text-brand-white placeholder:text-brand-white/35"
              />
            </div>
          )}

          <div className="flex items-end">
            <button
              type="button"
              onClick={addDateException}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-brand-electric px-4 py-2 text-xs font-semibold text-brand-white hover:bg-brand-orange"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{t("Add Exception", "إضافة استثناء")}</span>
            </button>
          </div>
        </div>

        {exceptions.length === 0 && config.blockedDates.length === 0 ? (
          <p className="text-xs text-brand-white/50">
            {t(
              "No date exceptions configured. Weekly pattern / 24h default applies.",
              "لا توجد استثناءات حالياً. يتم تطبيق الجدول الأسبوعي أو الافتراضي ٢٤ ساعة."
            )}
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {exceptions.map((ex) => (
              <span
                key={ex.id}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold text-brand-white",
                  ex.mode === "CLOSED"
                    ? "border-brand-orange/40 bg-brand-orange/15"
                    : "border-brand-electric/45 bg-brand-electric/15"
                )}
              >
                <span>
                  {ex.startDate === ex.endDate
                    ? ex.startDate
                    : `${ex.startDate} → ${ex.endDate}`}
                  {" · "}
                  {ex.mode === "CLOSED"
                    ? t("Closed", "مغلق")
                    : `${formatSlotLabel(ex.startTime || "00:00", isAr)} – ${
                        ex.endTime === "24:00"
                          ? t("12:00 AM", "١٢:٠٠ ص")
                          : formatSlotLabel(ex.endTime || "24:00", isAr)
                      }`}
                  {ex.label ? ` (${ex.label})` : ""}
                </span>
                <button
                  type="button"
                  onClick={() => removeDateException(ex.id)}
                  aria-label={t("Remove exception", "حذف الاستثناء")}
                  className="text-brand-white/75 hover:text-brand-orange"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}

            {config.blockedDates.map((d) => (
              <span
                key={d}
                className="inline-flex items-center gap-2 rounded-full border border-brand-orange/40 bg-brand-orange/15 px-3 py-1.5 text-xs font-semibold text-brand-white"
              >
                <span>
                  {d} · {t("Closed", "مغلق")}
                </span>
                <button
                  type="button"
                  onClick={() => removeLegacyBlockedDate(d)}
                  aria-label={t(`Unblock ${d}`, `إلغاء إغلاق ${d}`)}
                  className="text-brand-white/75 hover:text-brand-orange"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Priority 2: Weekly Pattern (Default 24h) */}
      <div className="rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-brand-sky">
              {t(
                "Priority 2 — Weekly Pattern (Default: 24 Hours Every Day)",
                "الأولوية ٢ — الجدول الأسبوعي المتكرر (الافتراضي: ٢٤ ساعة كل يوم)"
              )}
            </h2>
            <FieldHelp
              en="Set open/closed status and daily hours for each weekday. Applies whenever no date exception covers that day."
              ar="حدد حالة الفتح أو الإغلاق وساعات العمل لكل يوم في الأسبوع. يُطبق عندما لا يوجد استثناء تاريخ لهذا اليوم."
            />
          </div>
          <button
            type="button"
            onClick={resetWeeklyTo24h}
            className="inline-flex items-center gap-1.5 rounded-full border border-brand-white/20 px-3.5 py-1.5 text-[11px] font-semibold text-brand-white hover:border-brand-sky hover:text-brand-sky"
          >
            <RotateCcw className="h-3 w-3" />
            <span>{t("Reset All Days to 24h", "إعادة ضبط الكل لـ ٢٤ ساعة")}</span>
          </button>
        </div>

        <div className="space-y-2">
          {WEEKDAY_META.map((wd) => {
            const day = weekly[wd.key];
            return (
              <div
                key={wd.key}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-white/10 bg-brand-charcoal/70 px-4 py-3 text-xs"
              >
                <label className="inline-flex min-w-32 items-center gap-2.5 font-semibold">
                  <input
                    type="checkbox"
                    checked={day.enabled}
                    onChange={(e) =>
                      updateWeekday(wd.key, { enabled: e.target.checked })
                    }
                    className="h-4 w-4 accent-brand-orange"
                  />
                  <span>{t(wd.en, wd.ar)}</span>
                </label>

                {day.enabled ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] text-brand-white/60">
                      {t("From", "من")}
                    </span>
                    <select
                      value={day.start}
                      onChange={(e) =>
                        updateWeekday(wd.key, { start: e.target.value })
                      }
                      className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-2.5 py-1.5 text-xs text-brand-white"
                    >
                      {startTimeOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {isAr ? opt.ar : opt.en}
                        </option>
                      ))}
                    </select>
                    <span className="text-[11px] text-brand-white/60">
                      {t("To", "إلى")}
                    </span>
                    <select
                      value={day.end}
                      onChange={(e) =>
                        updateWeekday(wd.key, { end: e.target.value })
                      }
                      className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-2.5 py-1.5 text-xs text-brand-white"
                    >
                      {endTimeOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {isAr ? opt.ar : opt.en}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <span className="rounded-full bg-brand-orange/15 px-3 py-1 text-[11px] font-semibold text-brand-orange">
                    {t("Closed Weekly", "مغلق أسبوعياً")}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Block / Unblock Specific Times */}
      <div className="rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5 space-y-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-brand-sky uppercase">
            <Clock className="h-4 w-4 text-brand-orange" />
            <span>
              {t(
                "Block Specific Time Slots (Africa/Cairo)",
                "إغلاق أوقات محددة (بتوقيت القاهرة Africa/Cairo)"
              )}
            </span>
          </div>
          <FieldHelp
            en="Hide individual time slots on a specific date without closing the rest of the day."
            ar="إخفاء وقت محدد في يوم معين دون إغلاق باقي اليوم."
          />
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="date"
            value={slotDate}
            onChange={(e) => setSlotDate(e.target.value)}
            className="rounded-xl border border-brand-white/15 bg-brand-charcoal px-3.5 py-2 text-xs text-brand-white"
          />
          <select
            value={slotTime}
            onChange={(e) => setSlotTime(e.target.value)}
            className="rounded-xl border border-brand-white/15 bg-brand-charcoal px-3.5 py-2 text-xs text-brand-white"
          >
            {startTimeOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {isAr ? opt.ar : opt.en} ({opt.value})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={addBlockedTimeSlot}
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-electric px-4 py-2 text-xs font-semibold text-brand-white hover:bg-brand-orange"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{t("Block Time Slot", "إغلاق هذا الوقت")}</span>
          </button>
        </div>
        {config.blockedTimeSlots.length === 0 ? (
          <p className="text-xs text-brand-white/50">
            {t(
              "No individual time slots blocked.",
              "لا توجد أوقات فردية مغلقة."
            )}
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {config.blockedTimeSlots.map((slot) => (
              <span
                key={slot.id}
                className="inline-flex items-center gap-2 rounded-full border border-brand-white/20 bg-brand-charcoal px-3 py-1.5 text-xs font-semibold text-brand-white"
              >
                <span>
                  {slot.date} · {formatSlotLabel(slot.time, isAr)}
                </span>
                <button
                  type="button"
                  onClick={() => removeBlockedTimeSlot(slot.id)}
                  aria-label={t(
                    `Unblock ${slot.date} ${slot.time}`,
                    `إلغاء إغلاق ${slot.date} ${slot.time}`
                  )}
                  className="text-brand-white/75 hover:text-brand-orange"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
