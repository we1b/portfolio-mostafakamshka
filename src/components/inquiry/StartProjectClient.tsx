"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useLocale } from "next-intl";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Send,
  AlertCircle,
  Video,
  Phone,
  MapPin,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { MeetingType } from "@/types/studio";

const SERVICES_LIST = [
  { id: "social-media", en: "Social Media Design", ar: "تصاميم التواصل الاجتماعي" },
  { id: "logo-design", en: "Logo Design", ar: "تصميم الشعارات" },
  { id: "branding", en: "Branding", ar: "بناء العلامة التجارية" },
  { id: "brand-identity", en: "Brand Identity", ar: "الهوية البصرية الكاملة" },
  { id: "web-dev", en: "Website Design & Development", ar: "تصميم وتطوير المواقع" },
  { id: "other", en: "Other", ar: "أخرى" },
];

const BUDGET_RANGES = [
  { id: "under-1k", en: "Under $1,000", ar: "أقل من 1,000$" },
  { id: "1k-3k", en: "$1,000 – $3,000", ar: "1,000$ – 3,000$" },
  { id: "3k-7k", en: "$3,000 – $7,000", ar: "3,000$ – 7,000$" },
  { id: "7k-plus", en: "$7,000+", ar: "أكثر من 7,000$" },
];

export function StartProjectClient({
  apiBaseUrl,
}: {
  apiBaseUrl: string;
}) {
  const locale = useLocale();
  const isRtl = locale === "ar";

  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [companyOrBrand, setCompanyOrBrand] = useState("");
  const [country, setCountry] = useState("");
  const [preferredContact, setPreferredContact] = useState<
    "EMAIL" | "WHATSAPP" | "PHONE"
  >("EMAIL");
  const [projectDescription, setProjectDescription] = useState("");
  const [budgetRange, setBudgetRange] = useState("1k-3k");
  const [expectedStartDate, setExpectedStartDate] = useState("");
  const [conditionalAnswers, setConditionalAnswers] = useState<
    Record<string, string>
  >({});
  const [attachmentNames, setAttachmentNames] = useState<string[]>([]);

  // Optional Meeting Booking
  const [wantsMeeting, setWantsMeeting] = useState(false);
  const [meetingDate, setMeetingDate] = useState("");
  const [availableSlots, setAvailableSlots] = useState<
    Array<{ start: string; end: string }>
  >([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState("");
  const [meetingType, setMeetingType] = useState<MeetingType>("GOOGLE_MEET");
  const [meetingNotes, setMeetingNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<{
    inquiryId: string;
    bookingConfirmed: boolean;
  } | null>(null);

  const toggleService = (id: string) => {
    setSelectedServices((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  // Fetch genuine available time slots from Studio Backend API when date changes
  useEffect(() => {
    if (!wantsMeeting || !meetingDate) {
      setAvailableSlots([]);
      return;
    }

    if (!apiBaseUrl) {
      setAvailableSlots([]);
      return;
    }

    setLoadingSlots(true);
    setSelectedSlot("");
    fetch(
      `${apiBaseUrl}/api/availability?date=${encodeURIComponent(meetingDate)}&tz=${encodeURIComponent(
        Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Cairo"
      )}`
    )
      .then((r) => r.json())
      .then((data: { slots?: Array<{ start: string; end: string }> }) => {
        setAvailableSlots(data.slots || []);
      })
      .catch(() => setAvailableSlots([]))
      .finally(() => setLoadingSlots(false));
  }, [wantsMeeting, meetingDate, apiBaseUrl]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (selectedServices.length === 0) {
      setError(
        isRtl
          ? "يرجى اختيار خدمة واحدة على الأقل."
          : "Please select at least one service."
      );
      return;
    }

    if (!apiBaseUrl) {
      setError(
        isRtl
          ? "خدمة استقبال الطلبات غير مربوطة بعد (NEXT_PUBLIC_STUDIO_API_URL)."
          : "Studio Backend API is not configured yet (NEXT_PUBLIC_STUDIO_API_URL)."
      );
      return;
    }

    if (wantsMeeting && (!meetingDate || !selectedSlot)) {
      setError(
        isRtl
          ? "يرجى اختيار تاريخ وموعد متاح للاجتماع."
          : "Please select an available date and time slot for your meeting."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${apiBaseUrl}/api/inquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          companyOrBrand,
          country,
          preferredContact,
          services: selectedServices,
          projectDescription,
          budgetRange,
          expectedStartDate,
          conditionalAnswers,
          attachmentNames,
          wantsMeeting,
          meeting: wantsMeeting
            ? {
                date: meetingDate,
                startTime: selectedSlot,
                meetingType,
                notes: meetingNotes,
                timezone:
                  Intl.DateTimeFormat().resolvedOptions().timeZone ||
                  "Africa/Cairo",
              }
            : undefined,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        inquiryId?: string;
        bookingConfirmed?: boolean;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setError(
          data.error ||
            (isRtl
              ? "تعذر إرسال الطلب، يرجى المحاولة مرة أخرى."
              : "Could not submit your inquiry. Please try again.")
        );
        setSubmitting(false);
        return;
      }

      setSubmittedResult({
        inquiryId: data.inquiryId || "",
        bookingConfirmed: Boolean(data.bookingConfirmed),
      });
    } catch {
      setError(
        isRtl
          ? "حدث خطأ في الاتصال بالخادم."
          : "Network error while submitting your inquiry."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedResult) {
    return (
      <div className="rounded-3xl border border-brand-electric/45 bg-brand-indigo/35 p-10 text-center sm:p-14">
        <CheckCircle2 className="mx-auto h-12 w-12 text-brand-orange" />
        <h2 className="font-display-active mt-5 text-3xl font-bold text-brand-white">
          {isRtl
            ? "تم استلام طلب مشروعك بنجاح"
            : "Your Project Inquiry Has Been Received"}
        </h2>
        <p className="font-body-active mx-auto mt-3 max-w-xl text-sm text-brand-white/80 sm:text-base">
          {isRtl
            ? "تم إرسال رسالة تأكيد إلى بريدك الإلكتروني، وسيقوم مصطفى بمراجعة التفاصيل والتواصل معك قريباً."
            : "A confirmation email has been sent to your inbox. Mustafa will review your brief and get back to you shortly."}
        </p>
        {submittedResult.bookingConfirmed && (
          <p className="mt-4 inline-block rounded-full bg-brand-electric/25 px-4 py-1.5 text-xs font-semibold text-brand-sky">
            {isRtl
              ? `تم حجز موعد الاجتماع: ${meetingDate} الساعة ${selectedSlot}`
              : `Meeting confirmed for ${meetingDate} at ${selectedSlot}`}
          </p>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-brand-orange bg-brand-orange/15 p-4 text-xs text-brand-white">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand-orange" />
          <span>{error}</span>
        </div>
      )}

      {/* 1. Services Multi-Select */}
      <div className="space-y-3 rounded-3xl border border-brand-white/12 bg-brand-white/[0.03] p-6 sm:p-8">
        <label className="block text-xs font-bold tracking-widest text-brand-sky uppercase">
          {isRtl ? "١. ما الخدمات التي تحتاجها؟ *" : "1. Select Services Needed *"}
        </label>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES_LIST.map((srv) => {
            const active = selectedServices.includes(srv.id);
            return (
              <button
                key={srv.id}
                type="button"
                onClick={() => toggleService(srv.id)}
                className={cn(
                  "rounded-2xl border px-4 py-3.5 text-start text-xs font-semibold transition-colors",
                  active
                    ? "border-brand-orange bg-brand-indigo text-brand-white"
                    : "border-brand-white/15 bg-brand-charcoal/70 text-brand-white/75 hover:border-brand-electric"
                )}
              >
                {isRtl ? srv.ar : srv.en}
              </button>
            );
          })}
        </div>

        {/* Conditional Questions based on selected services */}
        {(selectedServices.includes("branding") ||
          selectedServices.includes("brand-identity") ||
          selectedServices.includes("logo-design")) && (
          <div className="mt-4 rounded-2xl border border-brand-electric/30 bg-brand-indigo/25 p-4">
            <label className="block text-xs font-semibold text-brand-sky">
              {isRtl
                ? "هل لديك هوية حالية تحتاج تطويرها أم نبدأ من الصفر؟"
                : "Is this a brand refresh or a new brand from scratch?"}
            </label>
            <input
              type="text"
              value={conditionalAnswers.brandStage || ""}
              onChange={(e) =>
                setConditionalAnswers((p) => ({
                  ...p,
                  brandStage: e.target.value,
                }))
              }
              className="mt-2 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2 text-xs text-brand-white"
            />
          </div>
        )}

        {selectedServices.includes("web-dev") && (
          <div className="mt-4 rounded-2xl border border-brand-electric/30 bg-brand-indigo/25 p-4">
            <label className="block text-xs font-semibold text-brand-sky">
              {isRtl
                ? "ما نوع الموقع المطلوب (بورتفوليو، شركة، متجر، منصة)؟"
                : "What type of website do you need (Portfolio, Corporate, Store, Platform)?"}
            </label>
            <input
              type="text"
              value={conditionalAnswers.websiteType || ""}
              onChange={(e) =>
                setConditionalAnswers((p) => ({
                  ...p,
                  websiteType: e.target.value,
                }))
              }
              className="mt-2 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2 text-xs text-brand-white"
            />
          </div>
        )}
      </div>

      {/* 2. Client & Project Details */}
      <div className="grid gap-5 rounded-3xl border border-brand-white/12 bg-brand-white/[0.03] p-6 sm:grid-cols-2 sm:p-8">
        <div>
          <label className="block text-xs font-semibold text-brand-sky">
            {isRtl ? "الاسم الكامل *" : "Full Name *"}
          </label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2.5 text-sm text-brand-white"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-brand-sky">
            {isRtl ? "البريد الإلكتروني *" : "Email Address *"}
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2.5 text-sm text-brand-white"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-brand-sky">
            {isRtl ? "الشركة أو العلامة التجارية" : "Company / Brand Name"}
          </label>
          <input
            type="text"
            value={companyOrBrand}
            onChange={(e) => setCompanyOrBrand(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2.5 text-sm text-brand-white"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-brand-sky">
            {isRtl ? "الدولة" : "Country"}
          </label>
          <input
            type="text"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2.5 text-sm text-brand-white"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-brand-sky">
            {isRtl ? "طريقة التواصل المفضلة" : "Preferred Contact Method"}
          </label>
          <select
            value={preferredContact}
            onChange={(e) =>
              setPreferredContact(
                e.target.value as "EMAIL" | "WHATSAPP" | "PHONE"
              )
            }
            className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2.5 text-sm text-brand-white"
          >
            <option value="EMAIL">{isRtl ? "البريد الإلكتروني" : "Email"}</option>
            <option value="WHATSAPP">{isRtl ? "واتساب" : "WhatsApp"}</option>
            <option value="PHONE">{isRtl ? "مكالمة هاتفية" : "Phone Call"}</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-brand-sky">
            {isRtl ? "الميزانية المتوقعة" : "Budget Range"}
          </label>
          <select
            value={budgetRange}
            onChange={(e) => setBudgetRange(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2.5 text-sm text-brand-white"
          >
            {BUDGET_RANGES.map((b) => (
              <option key={b.id} value={b.id}>
                {isRtl ? b.ar : b.en}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-brand-sky">
            {isRtl ? "تاريخ البدء المتوقع" : "Expected Starting Date"}
          </label>
          <input
            type="date"
            value={expectedStartDate}
            onChange={(e) => setExpectedStartDate(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2.5 text-sm text-brand-white"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-brand-sky">
            {isRtl ? "ملفات مرجعية (اختياري)" : "Reference Files (Optional)"}
          </label>
          <input
            type="file"
            multiple
            onChange={(e) => {
              const names = Array.from(e.target.files || []).map((f) => f.name);
              setAttachmentNames(names);
            }}
            className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2 text-xs text-brand-white"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-brand-sky">
            {isRtl ? "وصف المشروع وأهدافه *" : "Project Description & Goals *"}
          </label>
          <textarea
            rows={4}
            required
            value={projectDescription}
            onChange={(e) => setProjectDescription(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2.5 text-sm text-brand-white"
          />
        </div>
      </div>

      {/* 3. Optional Meeting Booking */}
      <div className="space-y-5 rounded-3xl border border-brand-electric/35 bg-brand-indigo/25 p-6 sm:p-8">
        <label className="flex cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={wantsMeeting}
            onChange={(e) => setWantsMeeting(e.target.checked)}
            className="h-4 w-4 accent-brand-orange"
          />
          <span className="text-sm font-bold text-brand-white">
            {isRtl
              ? "أرغب في حجز موعد اجتماع لمناقشة المشروع"
              : "I would like to book a discovery meeting"}
          </span>
        </label>

        {wantsMeeting && (
          <div className="grid gap-5 border-t border-brand-white/12 pt-5 sm:grid-cols-2">
            <div>
              <label className="flex items-center gap-2 text-xs font-semibold text-brand-sky">
                <Calendar className="h-3.5 w-3.5" />
                <span>{isRtl ? "اختر التاريخ" : "Select Date"}</span>
              </label>
              <input
                type="date"
                value={meetingDate}
                min={new Date().toISOString().split("T")[0]}
                onChange={(e) => setMeetingDate(e.target.value)}
                className="mt-2 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2.5 text-sm text-brand-white"
              />
            </div>

            <div>
              <label className="flex items-center gap-2 text-xs font-semibold text-brand-sky">
                <Clock className="h-3.5 w-3.5" />
                <span>{isRtl ? "نوع الاجتماع" : "Meeting Type"}</span>
              </label>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {(
                  [
                    ["GOOGLE_MEET", "Google Meet", Video],
                    ["PHONE_CALL", isRtl ? "هاتف" : "Phone", Phone],
                    ["IN_PERSON", isRtl ? "حضوري" : "In-Person", MapPin],
                  ] as const
                ).map(([type, label, Icon]) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setMeetingType(type)}
                    className={cn(
                      "flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold",
                      meetingType === type
                        ? "border-brand-orange bg-brand-orange text-brand-white"
                        : "border-brand-white/15 bg-brand-charcoal text-brand-white/75"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            {meetingDate && (
              <div className="sm:col-span-2">
                <p className="text-xs font-semibold text-brand-sky">
                  {isRtl ? "المواعيد المتاحة" : "Available Time Slots"}
                </p>
                {loadingSlots ? (
                  <p className="mt-2 text-xs text-brand-white/60">
                    {isRtl ? "جاري تحميل المواعيد..." : "Loading available slots..."}
                  </p>
                ) : availableSlots.length === 0 ? (
                  <p className="mt-2 text-xs text-brand-orange">
                    {isRtl
                      ? "لا توجد مواعيد متاحة في هذا اليوم."
                      : "No available slots on this date."}
                  </p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {availableSlots.map((slot) => (
                      <button
                        key={slot.start}
                        type="button"
                        onClick={() => setSelectedSlot(slot.start)}
                        className={cn(
                          "rounded-full border px-4 py-2 text-xs font-semibold",
                          selectedSlot === slot.start
                            ? "border-brand-orange bg-brand-orange text-brand-white"
                            : "border-brand-white/20 bg-brand-charcoal text-brand-white/85 hover:border-brand-electric"
                        )}
                      >
                        {slot.start} – {slot.end}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-brand-sky">
                {isRtl ? "ملاحظات الاجتماع (اختياري)" : "Meeting Notes (Optional)"}
              </label>
              <input
                type="text"
                value={meetingNotes}
                onChange={(e) => setMeetingNotes(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2 text-xs text-brand-white"
              />
            </div>
          </div>
        )}
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex items-center gap-2.5 rounded-full bg-brand-orange px-8 py-4 text-sm font-semibold text-brand-white transition-colors hover:bg-brand-electric disabled:opacity-50"
      >
        <Send className="h-4 w-4" />
        <span>
          {submitting
            ? isRtl
              ? "جاري الإرسال..."
              : "Submitting..."
            : isRtl
            ? "إرسال طلب المشروع"
            : "Submit Project Inquiry"}
        </span>
      </button>
    </form>
  );
}
