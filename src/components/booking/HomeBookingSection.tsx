"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Globe,
  Loader2,
  Search,
  Send,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { EditorialReveal } from "@/components/motion/EditorialReveal";
import {
  buildAllTimeOptions,
  computeBookingSlotsForDate,
  formatSlotLabel,
} from "@/lib/booking/availability";
import {
  isGoogleFormBookingConfigured,
  submitBookingToGoogleForm,
} from "@/lib/booking/google-forms";
import {
  ANTI_BOT_STORAGE_KEY,
  createEmptyGuardState,
  evaluateBookingAntiBot,
  HUMAN_CHECK_THRESHOLD,
  normalizeEmailKey,
  normalizePhoneKey,
  pruneGuardState,
  recordBookingAttempt,
  validatePhoneForCountry,
  type BookingGuardState,
} from "@/lib/booking/anti-bot";
import {
  ALL_COUNTRY_DIAL_CODES,
  type CountryDialCode,
} from "@/data/country-codes";
import type { CmsBookingConfig, CmsSocialLink } from "@/types/cms";
import type { AutoReplyConfig } from "@/lib/email/service-templates";

export const BOOKING_TIME_SLOTS = buildAllTimeOptions(30);

const SERVICE_OPTIONS = [
  { id: "consultation", en: "Consultation", ar: "استشارة إبداعية" },
  { id: "course", en: "Course / Training", ar: "كورس / تدريب" },
  { id: "brand-identity", en: "Brand Identity", ar: "هوية بصرية" },
  { id: "social-media", en: "Social Media Design", ar: "تصاميم سوشيال ميديا" },
  { id: "logo-design", en: "Logo Design", ar: "تصميم شعار" },
  { id: "art-direction", en: "Art Direction", ar: "إخراج فني" },
  { id: "web-design", en: "Website Design & Development", ar: "تصميم وتطوير موقع" },
  { id: "other", en: "Other", ar: "أخرى" },
];

function getTodayInCairo(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function getWeekdayFromIsoDate(isoDate: string): number {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0=Sun, 1=Mon, ...
}

function formatMonthYear(year: number, monthIndex: number, isRtl: boolean): string {
  return new Intl.DateTimeFormat(isRtl ? "ar-EG" : "en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, monthIndex, 1)));
}

function formatDisplayDate(isoDate: string, isRtl: boolean): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Intl.DateTimeFormat(isRtl ? "ar-EG" : "en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

function SocialPlatformIcon({ platform }: { platform: string }) {
  const p = platform.toLowerCase();
  if (p.includes("telegram")) {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
        <path d="M21.94 4.66c.22-.95-.34-1.32-.96-1.08L2.64 10.65c-.88.35-.87.85-.16 1.07l4.7 1.47 10.9-6.87c.51-.31.98-.14.6.2L9.85 14.5l-.34 4.92c.49 0 .7-.22.97-.48l2.33-2.27 4.85 3.58c.89.49 1.53.24 1.75-.82l2.53-14.77z" />
      </svg>
    );
  }
  if (p.includes("facebook")) {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
        <path d="M13.5 22v-8.2h2.76l.41-3.2H13.5V8.56c0-.93.26-1.56 1.59-1.56h1.7V4.14c-.3-.04-1.31-.14-2.49-.14-2.46 0-4.15 1.5-4.15 4.26v2.34H7.36v3.2h2.79V22h3.35z" />
      </svg>
    );
  }
  if (p.includes("tiktok")) {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.34 0 .66.06.96.16V8.9a6.33 6.33 0 0 0-.96-.08A6.34 6.34 0 0 0 3.15 15.2a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.51a8.2 8.2 0 0 0 4.76 1.51V6.57c-.34 0-.68.04-1 .12z" />
      </svg>
    );
  }
  if (p.includes("instagram")) {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
        <path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2zm0 1.8A3.95 3.95 0 0 0 3.8 7.75v8.5a3.95 3.95 0 0 0 3.95 3.95h8.5a3.95 3.95 0 0 0 3.95-3.95v-8.5a3.95 3.95 0 0 0-3.95-3.95h-8.5zm8.95 1.35a1.15 1.15 0 1 1 0 2.3 1.15 1.15 0 0 1 0-2.3zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 1.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4z" />
      </svg>
    );
  }
  if (p.includes("behance")) {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
        <path d="M22 7h-6V5.5h6V7zm-11.2 4.1c.9-.45 1.4-1.2 1.4-2.3 0-2.1-1.55-3.1-3.9-3.1H2v12.6h6.5c2.55 0 4.2-1.25 4.2-3.55 0-1.55-.75-2.7-1.9-3.25zm-6-3.1h2.9c1.1 0 1.75.45 1.75 1.35 0 .95-.65 1.4-1.75 1.4H4.8V8zm3.1 8H4.8v-3.1h3.2c1.25 0 1.95.55 1.95 1.55S9.25 16 7.9 16zm11.2-5.45c-2.65 0-4.4 1.95-4.4 4.55 0 2.75 1.7 4.45 4.45 4.45 2.05 0 3.55-.95 4.1-2.7h-2.3c-.25.55-.9.9-1.7.9-1.15 0-1.85-.65-1.95-1.8h6.15c.05-.3.05-.65.05-1 0-2.6-1.65-4.4-4.4-4.4zm-1.75 3.45c.15-1 .85-1.65 1.8-1.65s1.6.65 1.75 1.65h-3.55z" />
      </svg>
    );
  }
  if (p.includes("linkedin")) {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
        <path d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5C4.14 3.5 3.25 4.39 3.25 5.5C3.25 6.6 4.14 7.5 5.25 7.5C6.35 7.5 7.25 6.6 7.25 5.5C7.25 4.39 6.35 3.5 5.25 3.5ZM20.44 13.02C20.44 9.88 18.76 8.22 16.16 8.22C14.37 8.22 13.48 9.2 13.02 9.93V8.5H9.65C9.7 9.48 9.65 19.5 9.65 19.5H13.02V13.36C13.02 13.02 13.05 12.69 13.15 12.45C13.42 11.78 14.03 11.09 15.07 11.09C16.41 11.09 17.06 12.11 17.06 13.6V19.5H20.44V13.02Z" />
      </svg>
    );
  }
  if (p.includes("whatsapp")) {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
        <path d="M12.04 2a9.93 9.93 0 0 0-8.46 15.16L2.5 22l4.98-1.05A9.93 9.93 0 1 0 12.04 2zm5.77 14.04c-.24.68-1.4 1.3-1.93 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.38-.14-.2-1.18-1.57-1.18-3 0-1.43.75-2.13 1.02-2.42.27-.3.59-.37.78-.37h.56c.18 0 .42-.07.66.5.24.59.82 2.02.9 2.17.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.3.77 1.27 1.65 2.06 1.13 1.01 2.09 1.32 2.39 1.47.3.15.47.12.64-.08.17-.2.74-.86.94-1.16.2-.3.4-.25.66-.15.27.1 1.71.81 2 .95.3.15.49.22.56.34.07.12.07.7-.17 1.38z" />
      </svg>
    );
  }
  if (p === "x" || p.includes("twitter")) {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    );
  }
  if (p.includes("youtube")) {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
        <path d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.95C17.93 4.78 12 4.78 12 4.78s-5.93 0-7.64.46a2.75 2.75 0 0 0-1.94 1.95A28.7 28.7 0 0 0 2 12a28.7 28.7 0 0 0 .42 4.81 2.75 2.75 0 0 0 1.94 1.95c1.71.46 7.64.46 7.64.46s5.93 0 7.64-.46a2.75 2.75 0 0 0 1.94-1.95A28.7 28.7 0 0 0 22 12a28.7 28.7 0 0 0-.42-4.81zM10 15.1V8.9L15.4 12 10 15.1z" />
      </svg>
    );
  }
  return <Globe className="h-4 w-4" aria-hidden="true" />;
}

export function HomeBookingSection({
  locale,
  socialLinks,
  bookingConfig,
  autoReplyConfig,
  embedded = false,
}: {
  locale: string;
  socialLinks: CmsSocialLink[];
  bookingConfig?: CmsBookingConfig;
  autoReplyConfig?: AutoReplyConfig;
  embedded?: boolean;
}) {
  const isRtl = locale === "ar";

  const config: CmsBookingConfig = bookingConfig || {
    bookingClosed: false,
    blockedDates: [],
    blockedTimeSlots: [],
  };

  // Visible social links: non-empty URL and enabled only
  const visibleSocials = useMemo(
    () =>
      (socialLinks || []).filter(
        (item) => item.enabled && item.url && item.url.trim().length > 0
      ),
    [socialLinks]
  );

  // Form state
  const [name, setName] = useState("");
  const [selectedCountry, setSelectedCountry] = useState<CountryDialCode>(
    ALL_COUNTRY_DIAL_CODES[0]
  );
  const [countryDropdownOpen, setCountryDropdownOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState("");
  const countryDropdownRef = useRef<HTMLDivElement>(null);

  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [serviceType, setServiceType] = useState("");
  const [budget, setBudget] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [clientEmail, setClientEmail] = useState("");

  // Calendar state
  const [todayCairo, setTodayCairo] = useState<string>(() => getTodayInCairo());
  const [calMonth, setCalMonth] = useState<{ year: number; month: number }>(() => {
    const [y, m] = getTodayInCairo().split("-").map(Number);
    return { year: y, month: m - 1 };
  });
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // Anti-bot state
  const [honeypot, setHoneypot] = useState("");
  const formMountedAtRef = useRef<number>(Date.now());
  const [guardState, setGuardState] = useState<BookingGuardState>(() =>
    createEmptyGuardState()
  );
  const [showHumanCheck, setShowHumanCheck] = useState(false);
  const [humanChecked, setHumanChecked] = useState(false);
  const [challengeNums, setChallengeNums] = useState<{ a: number; b: number }>({
    a: 3,
    b: 4,
  });
  const [challengeInput, setChallengeInput] = useState("");

  useEffect(() => {
    setTodayCairo(getTodayInCairo());
    formMountedAtRef.current = Date.now();
    setChallengeNums({
      a: Math.floor(Math.random() * 7) + 2,
      b: Math.floor(Math.random() * 7) + 2,
    });
    try {
      const raw = window.localStorage.getItem(ANTI_BOT_STORAGE_KEY);
      if (raw) {
        const parsed = pruneGuardState(
          JSON.parse(raw) as BookingGuardState,
          Date.now()
        );
        setGuardState(parsed);
        if (parsed.attempts.length >= HUMAN_CHECK_THRESHOLD) {
          setShowHumanCheck(true);
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        countryDropdownRef.current &&
        !countryDropdownRef.current.contains(e.target as Node)
      ) {
        setCountryDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return ALL_COUNTRY_DIAL_CODES;
    return ALL_COUNTRY_DIAL_CODES.filter(
      (c) =>
        c.nameEn.toLowerCase().includes(q) ||
        c.nameAr.includes(q) ||
        c.dial.includes(q) ||
        c.code.toLowerCase().includes(q)
    );
  }, [countrySearch]);

  const getAvailableSlotsForDate = (isoDate: string) => {
    return computeBookingSlotsForDate(isoDate, config, todayCairo);
  };

  const isDateBookable = (isoDate: string) => {
    return getAvailableSlotsForDate(isoDate).length > 0;
  };

  const calendarDays = useMemo(() => {
    const { year, month } = calMonth;
    const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const cells: Array<{ iso: string; day: number } | null> = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(month + 1).padStart(2, "0");
      const dd = String(d).padStart(2, "0");
      cells.push({ iso: `${year}-${mm}-${dd}`, day: d });
    }
    return cells;
  }, [calMonth]);

  const availableTimesForSelectedDate = useMemo(
    () => (selectedDate ? getAvailableSlotsForDate(selectedDate) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedDate, todayCairo, config]
  );

  const weekdayHeaders = isRtl
    ? ["أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"]
    : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const shiftMonth = (delta: number) => {
    setCalMonth((prev) => {
      const d = new Date(Date.UTC(prev.year, prev.month + delta, 1));
      return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setError(null);
    setSubmitSuccess(false);

    if (config.bookingClosed) {
      setError(
        isRtl
          ? "الحجوزات مغلقة مؤقتاً في الوقت الحالي."
          : "Bookings are temporarily closed at the moment."
      );
      return;
    }

    if (!name.trim()) {
      setError(isRtl ? "يرجى إدخال الاسم." : "Please enter your name.");
      return;
    }

    const phoneCheck = validatePhoneForCountry(
      selectedCountry.code,
      selectedCountry.dial,
      whatsappNumber
    );
    if (!phoneCheck.valid) {
      setError(
        isRtl
          ? `يرجى إدخال رقم واتساب صحيح لـ ${selectedCountry.nameAr} (${selectedCountry.dial}).`
          : `Please enter a valid WhatsApp number for ${selectedCountry.nameEn} (${selectedCountry.dial}).`
      );
      return;
    }

    if (!serviceType) {
      setError(
        isRtl
          ? "يرجى اختيار نوع المشروع أو الخدمة."
          : "Please select a project or service type."
      );
      return;
    }

    if (!budget.trim()) {
      setError(
        isRtl
          ? "يرجى كتابة الميزانية التقريبية."
          : "Please enter an approximate budget."
      );
      return;
    }

    if (!selectedDate || !selectedTime) {
      setError(
        isRtl
          ? "يرجى اختيار اليوم والوقت من التقويم."
          : "Please choose a day and time from the calendar."
      );
      return;
    }

    const slotsForDay = getAvailableSlotsForDate(selectedDate);
    if (!slotsForDay.some((slot) => slot.value === selectedTime)) {
      setError(
        isRtl
          ? "الموعد المختار لم يعد متاحاً. يرجى اختيار موعد آخر من التقويم."
          : "The selected slot is no longer available. Please choose another time from the calendar."
      );
      return;
    }

    if (clientEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail.trim())) {
      setError(
        isRtl
          ? "البريد الإلكتروني المدخل غير صحيح."
          : "Please enter a valid email address."
      );
      return;
    }

    const nowMs = Date.now();
    const phoneKey = normalizePhoneKey(selectedCountry.dial, whatsappNumber);
    const emailKey = normalizeEmailKey(clientEmail);
    const humanCheckSolved =
      humanChecked &&
      Number(challengeInput.trim()) === challengeNums.a + challengeNums.b;

    const antiBot = evaluateBookingAntiBot({
      honeypot,
      formMountedAtMs: formMountedAtRef.current,
      nowMs,
      state: guardState,
      phoneKey,
      emailKey,
      humanCheckSolved,
    });

    if (antiBot.requireHumanCheck) {
      setShowHumanCheck(true);
    }

    if (!antiBot.allowed) {
      setError(
        isRtl
          ? antiBot.blockedMessageAr || "تعذر إرسال الطلب حالياً."
          : antiBot.blockedMessageEn || "Unable to process your request."
      );
      return;
    }

    if (!isGoogleFormBookingConfigured(config.googleForm)) {
      setError(
        isRtl
          ? "نموذج استقبال الطلبات غير مكتمل الإعداد حالياً. يرجى المحاولة لاحقاً أو التواصل عبر المنصات المتاحة."
          : "The booking form destination is not configured yet. Please try again later or reach out via our social channels."
      );
      return;
    }

    const serviceObj = SERVICE_OPTIONS.find((s) => s.id === serviceType);

    const serviceLabel = serviceObj ? (isRtl ? serviceObj.ar : serviceObj.en) : serviceType;
    const budgetLabel = budget.trim();
    const timeLabel = formatSlotLabel(selectedTime, isRtl);
    const formattedDate = formatDisplayDate(selectedDate, isRtl);
    const dayAndTimeValue = `${formattedDate} (${selectedDate}) - ${timeLabel} (Africa/Cairo)`;
    const fullWhatsapp = `${selectedCountry.dial} ${whatsappNumber.trim()}`;
    const siteLanguage = isRtl ? "Arabic (ar)" : "English (en)";

    setIsSubmitting(true);
    try {
      await submitBookingToGoogleForm(config.googleForm!, {
        fullName: name.trim(),
        whatsapp: fullWhatsapp,
        serviceType: serviceLabel,
        budget: budgetLabel,
        dayAndTime: dayAndTimeValue,
        description: projectDescription.trim(),
        clientEmail: clientEmail.trim(),
        siteLanguage,
      });

      const trimmedEmail = clientEmail.trim();
      const autoReplyEndpoint = autoReplyConfig?.endpointUrl?.trim() || "";
      if (trimmedEmail && autoReplyConfig?.enabled && autoReplyEndpoint) {
        try {
          const isAppsScript = autoReplyEndpoint.includes("script.google.com");
          await fetch(autoReplyEndpoint, {
            method: "POST",
            headers: {
              "Content-Type": isAppsScript
                ? "text/plain;charset=utf-8"
                : "application/json",
            },
            body: JSON.stringify({
              serviceId: serviceType,
              serviceLabel,
              locale: isRtl ? "ar" : "en",
              fullName: name.trim(),
              clientEmail: trimmedEmail,
              whatsapp: fullWhatsapp,
              budget: budgetLabel,
              dayAndTime: dayAndTimeValue,
              description: projectDescription.trim(),
              company_website: honeypot,
            }),
          });
        } catch {
          // Non-blocking: booking is already saved to Google Forms and Zoho copy.
        }
      }

      const nextGuard = recordBookingAttempt(guardState, phoneKey, emailKey, nowMs);
      setGuardState(nextGuard);
      try {
        window.localStorage.setItem(
          ANTI_BOT_STORAGE_KEY,
          JSON.stringify(nextGuard)
        );
      } catch {
        // Ignore storage errors
      }
      if (nextGuard.attempts.length >= HUMAN_CHECK_THRESHOLD) {
        setShowHumanCheck(true);
      }

      setName("");
      setClientEmail("");
      setWhatsappNumber("");
      setServiceType("");
      setBudget("");
      setSelectedDate("");
      setSelectedTime("");
      setProjectDescription("");
      setHumanChecked(false);
      setChallengeInput("");
      setHoneypot("");
      formMountedAtRef.current = Date.now();
      setSubmitSuccess(true);
    } catch {
      setError(
        isRtl
          ? "تعذر إرسال الطلب حالياً. تحقق من اتصال الإنترنت وحاول مرة أخرى، بياناتك ما زالت محفوظة."
          : "Unable to send your request right now. Please check your connection and try again — your entered details have been kept."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const content = (
    <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
          {/* LEFT / START COLUMN: Intro + Social Icons */}
          <EditorialReveal className="space-y-8 lg:col-span-5" delay={0.04}>
            <div className="space-y-4">
              <div className="flex items-center gap-2.5">
                <span className="h-2 w-2 rounded-full bg-brand-orange" />
                <span className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
                  {isRtl ? "احجز موعدك وابدأ مشروعك" : "Book a Session & Start"}
                </span>
              </div>
              <h2 className="font-display-active text-3xl font-bold text-brand-white sm:text-5xl">
                {isRtl
                  ? "لنبني مشروعك القادم بوضوح استراتيجي."
                  : "Let’s shape your next brand or creative direction."}
              </h2>
              <p className="font-body-active text-base text-brand-white/75">
                {isRtl
                  ? "اختر الخدمة والميزانية التقريبية والوقت المناسب لك بتوقيت القاهرة، ثم أرسل الطلب ليصلنا مباشرة."
                  : "Fill in your project details and pick an available slot in Africa/Cairo time, then send your request directly."}
              </p>
            </div>

            {/* Social Platforms */}
            {visibleSocials.length > 0 && (
              <div className="rounded-2xl border border-brand-white/15 bg-brand-indigo/35 p-6">
                <p className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
                  {isRtl ? "تواصل عبر المنصات" : "Connect Directly"}
                </p>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  {visibleSocials.map((soc) => (
                    <a
                      key={soc.id}
                      href={soc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-cursor="open"
                      className="inline-flex items-center gap-2 rounded-full border border-brand-white/15 bg-brand-charcoal/80 px-4 py-2 text-xs font-semibold text-brand-white transition-colors hover:border-brand-electric hover:bg-brand-electric/15 hover:text-brand-sky"
                    >
                      <SocialPlatformIcon platform={soc.platform} />
                      <span>{isRtl ? soc.labelAr : soc.labelEn}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-6 text-xs text-brand-white/70">
              <div className="flex items-center gap-2 font-semibold text-brand-sky">
                <Clock className="h-4 w-4 text-brand-orange" />
                <span>
                  {isRtl
                    ? "مواعيد الحجز حسب التوفر (توقيت القاهرة Africa/Cairo)"
                    : "Availability in Africa/Cairo time"}
                </span>
              </div>
              <p className="mt-2">
                {isRtl
                  ? "الأيام والأوقات المتاحة تظهر مباشرة في التقويم. الحجز متاح بدءاً من الغد ولا يشمل اليوم الحالي."
                  : "Available days and hours are shown live on the calendar. Same-day and past dates cannot be booked."}
              </p>
            </div>
          </EditorialReveal>

          {/* RIGHT / END COLUMN: Booking Form + Calendar */}
          <EditorialReveal className="lg:col-span-7" delay={0.1}>
            <form
              onSubmit={handleSubmit}
              noValidate
              className="space-y-6 rounded-3xl border border-brand-white/15 bg-brand-indigo/25 p-6 sm:p-10"
            >
            {error && (
              <div className="flex items-center gap-2.5 rounded-xl border border-brand-orange/60 bg-brand-orange/15 px-4 py-3 text-sm text-brand-white">
                <AlertCircle className="h-4 w-4 shrink-0 text-brand-orange" />
                <span>{error}</span>
              </div>
            )}

            {submitSuccess && !error && (
              <div className="flex items-start gap-2.5 rounded-xl border border-brand-electric/50 bg-brand-electric/15 px-4 py-3 text-sm text-brand-white">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-sky" />
                <span>
                  {isRtl
                    ? "تم إرسال طلبك بنجاح! سنراجع تفاصيل مشروعك والموعد المطلوب ونتواصل معك لتأكيد الحجز."
                    : "Your request has been sent successfully! We will review your project details and requested time and reach out to confirm."}
                </span>
              </div>
            )}

            {/* Name + Optional Email */}
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-2">
                <span className="text-xs font-semibold text-brand-white/85">
                  {isRtl ? "الاسم *" : "Full Name *"}
                </span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={isRtl ? "اكتب اسمك الكامل" : "Your full name"}
                  className="w-full rounded-xl border border-brand-white/15 bg-brand-charcoal px-4 py-3 text-sm text-brand-white placeholder:text-brand-white/35 focus:border-brand-electric focus:outline-none"
                />
              </label>

              <label className="block space-y-2">
                <span className="text-xs font-semibold text-brand-white/85">
                  {isRtl ? "البريد الإلكتروني (اختياري)" : "Email Address (Optional)"}
                </span>
                <input
                  type="email"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full rounded-xl border border-brand-white/15 bg-brand-charcoal px-4 py-3 text-sm text-brand-white placeholder:text-brand-white/35 focus:border-brand-electric focus:outline-none"
                />
              </label>
            </div>

            {/* WhatsApp Number with Searchable Country Code Selector */}
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-brand-white/85">
                {isRtl ? "رقم الواتساب *" : "WhatsApp Number *"}
              </span>
              <div className="grid gap-2.5 sm:grid-cols-12">
                <div ref={countryDropdownRef} className="relative sm:col-span-5">
                  <button
                    type="button"
                    onClick={() => setCountryDropdownOpen((o) => !o)}
                    className="flex w-full items-center justify-between gap-2 rounded-xl border border-brand-white/15 bg-brand-charcoal px-3.5 py-3 text-start text-sm text-brand-white hover:border-brand-sky"
                  >
                    <span className="truncate">
                      <span className="font-semibold text-brand-sky">
                        {selectedCountry.dial}
                      </span>{" "}
                      <span className="text-brand-white/85">
                        {isRtl ? selectedCountry.nameAr : selectedCountry.nameEn}
                      </span>
                    </span>
                    <ChevronDown className="h-4 w-4 shrink-0 text-brand-white/60" />
                  </button>

                  {countryDropdownOpen && (
                    <div className="absolute z-40 mt-2 w-full min-w-[260px] rounded-2xl border border-brand-white/20 bg-brand-charcoal p-2 shadow-2xl">
                      <div className="relative mb-2">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-brand-white/45" />
                        <input
                          type="text"
                          value={countrySearch}
                          onChange={(e) => setCountrySearch(e.target.value)}
                          placeholder={
                            isRtl ? "ابحث عن الدولة أو الكود..." : "Search country or code..."
                          }
                          className="w-full rounded-lg border border-brand-white/15 bg-brand-indigo/30 py-2 pr-3 pl-9 text-xs text-brand-white placeholder:text-brand-white/40 focus:border-brand-electric focus:outline-none"
                        />
                      </div>
                      <div className="max-h-56 overflow-y-auto">
                        {filteredCountries.length === 0 ? (
                          <p className="px-3 py-2 text-xs text-brand-white/55">
                            {isRtl ? "لا توجد نتائج" : "No countries found"}
                          </p>
                        ) : (
                          filteredCountries.map((c) => (
                            <button
                              key={`${c.code}-${c.dial}`}
                              type="button"
                              onClick={() => {
                                setSelectedCountry(c);
                                setCountryDropdownOpen(false);
                                setCountrySearch("");
                              }}
                              className={cn(
                                "flex w-full items-center justify-between rounded-lg px-3 py-2 text-start text-xs transition-colors hover:bg-brand-electric/20",
                                selectedCountry.code === c.code &&
                                  "bg-brand-electric/25 text-brand-sky"
                              )}
                            >
                              <span className="truncate">
                                {isRtl ? c.nameAr : c.nameEn}
                              </span>
                              <span className="ms-2 shrink-0 font-mono font-semibold text-brand-sky">
                                {c.dial}
                              </span>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <input
                  type="tel"
                  required
                  dir="ltr"
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="100 123 4567"
                  className="rounded-xl border border-brand-white/15 bg-brand-charcoal px-4 py-3 text-sm text-brand-white placeholder:text-brand-white/35 focus:border-brand-electric focus:outline-none sm:col-span-7"
                />
              </div>
            </div>

            {/* Project / Service Type + Approximate Budget */}
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-2">
                <span className="text-xs font-semibold text-brand-white/85">
                  {isRtl ? "نوع المشروع / الخدمة *" : "Project / Service Type *"}
                </span>
                <select
                  required
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                  className="w-full rounded-xl border border-brand-white/15 bg-brand-charcoal px-4 py-3 text-sm text-brand-white focus:border-brand-electric focus:outline-none"
                >
                  <option value="">
                    {isRtl ? "اختر الخدمة..." : "Select a service..."}
                  </option>
                  {SERVICE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {isRtl ? opt.ar : opt.en}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-2">
                <span className="text-xs font-semibold text-brand-white/85">
                  {isRtl ? "الميزانية التقريبية *" : "Approximate Budget *"}
                </span>
                <input
                  type="text"
                  required
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  placeholder={
                    isRtl
                      ? "اكتب الميزانية التقريبية"
                      : "Write your approximate budget"
                  }
                  className="w-full rounded-xl border border-brand-white/15 bg-brand-charcoal px-4 py-3 text-sm text-brand-white placeholder:text-brand-white/35 focus:border-brand-electric focus:outline-none"
                />
              </label>
            </div>

            {/* Professional Calendar UI + Africa/Cairo Time Slots */}
            <div className="space-y-4 rounded-2xl border border-brand-white/15 bg-brand-charcoal/80 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CalendarIcon className="h-4 w-4 text-brand-orange" />
                  <span className="text-xs font-bold tracking-wide text-brand-white uppercase">
                    {isRtl ? "اختر اليوم والوقت *" : "Choose Day & Time *"}
                  </span>
                </div>
                <span className="rounded-full border border-brand-sky/35 bg-brand-sky/10 px-3 py-1 text-[11px] font-semibold text-brand-sky">
                  {isRtl
                    ? "توقيت القاهرة (Africa/Cairo time)"
                    : "Africa/Cairo time"}
                </span>
              </div>

              {config.bookingClosed ? (
                <div className="rounded-xl border border-brand-orange/40 bg-brand-orange/10 p-4 text-center text-sm text-brand-white/85">
                  {isRtl
                    ? "الحجز مغلق حالياً. يمكنك التواصل معنا عبر المنصات المتاحة."
                    : "Booking is currently closed. Please reach out via the social channels."}
                </div>
              ) : (
                <div className="grid gap-5 md:grid-cols-12">
                  {/* Calendar Grid */}
                  <div className="space-y-3 md:col-span-7">
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => shiftMonth(-1)}
                        aria-label={isRtl ? "الشهر السابق" : "Previous month"}
                        className="rounded-lg border border-brand-white/15 p-1.5 text-brand-white/80 hover:border-brand-sky hover:text-brand-sky"
                      >
                        {isRtl ? (
                          <ChevronRight className="h-4 w-4" />
                        ) : (
                          <ChevronLeft className="h-4 w-4" />
                        )}
                      </button>
                      <span className="text-sm font-bold text-brand-white">
                        {formatMonthYear(calMonth.year, calMonth.month, isRtl)}
                      </span>
                      <button
                        type="button"
                        onClick={() => shiftMonth(1)}
                        aria-label={isRtl ? "الشهر التالي" : "Next month"}
                        className="rounded-lg border border-brand-white/15 p-1.5 text-brand-white/80 hover:border-brand-sky hover:text-brand-sky"
                      >
                        {isRtl ? (
                          <ChevronLeft className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </button>
                    </div>

                    <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-brand-white/50">
                      {weekdayHeaders.map((w) => (
                        <div key={w} className="py-1">
                          {w}
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-7 gap-1">
                      {calendarDays.map((cell, idx) => {
                        if (!cell) return <div key={`empty-${idx}`} />;
                        const bookable = isDateBookable(cell.iso);
                        const active = selectedDate === cell.iso;
                        return (
                          <button
                            key={cell.iso}
                            type="button"
                            disabled={!bookable}
                            onClick={() => {
                              setSelectedDate(cell.iso);
                              setSelectedTime("");
                            }}
                            className={cn(
                              "flex h-9 items-center justify-center rounded-lg text-xs font-semibold transition-all",
                              active
                                ? "bg-brand-orange text-brand-white shadow-sm"
                                : bookable
                                  ? "border border-brand-white/10 bg-brand-white/[0.04] text-brand-white hover:border-brand-electric hover:bg-brand-electric/20"
                                  : "cursor-not-allowed text-brand-white/20 line-through"
                            )}
                          >
                            {cell.day}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Time Slots */}
                  <div className="flex flex-col justify-between space-y-3 border-t border-brand-white/10 pt-4 md:col-span-5 md:border-t-0 md:border-s md:pt-0 md:ps-5">
                    <div className="space-y-2.5">
                      <p className="text-xs font-semibold text-brand-sky">
                        {selectedDate
                          ? formatDisplayDate(selectedDate, isRtl)
                          : isRtl
                            ? "اختر يوماً لعرض المواعيد"
                            : "Select a day to view slots"}
                      </p>
                      {selectedDate && availableTimesForSelectedDate.length === 0 && (
                        <p className="text-xs text-brand-white/55">
                          {isRtl
                            ? "لا توجد مواعيد متاحة في هذا اليوم."
                            : "No available slots on this date."}
                        </p>
                      )}
                      <div className="grid max-h-72 grid-cols-2 gap-2 overflow-y-auto pr-1 md:grid-cols-1">
                        {availableTimesForSelectedDate.map((slot) => {
                          const active = selectedTime === slot.value;
                          return (
                            <button
                              key={slot.value}
                              type="button"
                              onClick={() => setSelectedTime(slot.value)}
                              className={cn(
                                "flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors",
                                active
                                  ? "border-brand-orange bg-brand-orange text-brand-white"
                                  : "border-brand-white/15 bg-brand-white/[0.03] text-brand-white hover:border-brand-electric"
                              )}
                            >
                              <span>{isRtl ? slot.ar : slot.en}</span>
                              <span className="text-[10px] opacity-80">
                                Africa/Cairo
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Optional Project Description */}
            <label className="block space-y-2">
              <span className="text-xs font-semibold text-brand-white/85">
                {isRtl
                  ? "وصف المشروع (اختياري)"
                  : "Project Description (Optional)"}
              </span>
              <textarea
                rows={3}
                value={projectDescription}
                onChange={(e) => setProjectDescription(e.target.value)}
                placeholder={
                  isRtl
                    ? "نبذة سريعة عن فكرتك أو أهدافك..."
                    : "Brief overview of your project goals..."
                }
                className="w-full rounded-xl border border-brand-white/15 bg-brand-charcoal px-4 py-3 text-sm text-brand-white placeholder:text-brand-white/35 focus:border-brand-electric focus:outline-none"
              />
            </label>

            {/* Honeypot hidden field (must remain empty) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
            >
              <label htmlFor="booking-company-website">Website</label>
              <input
                id="booking-company-website"
                name="company_website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            {showHumanCheck && (
              <div className="rounded-xl border border-brand-electric/40 bg-brand-charcoal/80 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-brand-white">
                    <input
                      type="checkbox"
                      checked={humanChecked}
                      onChange={(e) => setHumanChecked(e.target.checked)}
                      className="h-4 w-4 accent-brand-orange"
                    />
                    <span>
                      {isRtl ? "أنا لست روبوتاً" : "Verify you are human"}
                    </span>
                  </label>
                  <span className="text-[11px] font-semibold text-brand-sky">
                    {isRtl ? "تحقق أمني" : "Human Check"}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-brand-white/80">
                    {isRtl
                      ? `كم ناتج ${challengeNums.a} + ${challengeNums.b}؟`
                      : `What is ${challengeNums.a} + ${challengeNums.b}?`}
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={challengeInput}
                    onChange={(e) => setChallengeInput(e.target.value)}
                    placeholder="?"
                    className="w-20 rounded-lg border border-brand-white/20 bg-brand-charcoal px-3 py-1.5 text-center text-xs text-brand-white focus:border-brand-electric focus:outline-none"
                  />
                </div>
              </div>
            )}

            <p className="rounded-xl border border-brand-white/10 bg-brand-white/[0.03] px-4 py-2.5 text-xs text-brand-white/75">
              {isRtl
                ? "ملاحظة: لا يُعد الموعد مؤكداً إلا بعد تواصل الاستوديو معك وتأكيد الموعد."
                : "Note: Your appointment is confirmed only after the studio replies to confirm your request."}
            </p>

            <button
              type="submit"
              disabled={isSubmitting}
              data-cursor="open"
              className="inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-brand-orange px-8 py-4 text-sm font-semibold text-brand-white transition-colors hover:bg-brand-electric disabled:cursor-not-allowed disabled:opacity-65"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span>
                {isSubmitting
                  ? isRtl
                    ? "جارٍ إرسال الطلب..."
                    : "Sending Request..."
                  : isRtl
                    ? "إرسال الطلب وتأكيد الموعد"
                    : "Send Booking Request"}
              </span>
            </button>

            {submitSuccess && !error && (
              <div className="flex items-start gap-2.5 rounded-xl border border-brand-electric/50 bg-brand-electric/15 px-4 py-3 text-xs text-brand-white">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-sky" />
                <span>
                  {isRtl
                    ? "تم استلام طلب الحجز بنجاح وسيتم التواصل معك قريباً لتأكيد الموعد."
                    : "Booking request received. We will contact you shortly to confirm your slot."}
                </span>
              </div>
            )}
          </form>
        </EditorialReveal>
      </div>
  );

  if (embedded) return content;

  return (
    <section
      id="book-session"
      className="border-t border-brand-white/10 bg-brand-charcoal py-24 text-brand-white lg:py-32"
    >
      <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
        {content}
      </div>
    </section>
  );
}
