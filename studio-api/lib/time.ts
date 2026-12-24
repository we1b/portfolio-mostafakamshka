import type { Locale } from "./types.ts";

export const STUDIO_TIMEZONE = "Africa/Cairo";

function getTimeZoneOffsetMs(utcDate: Date, timeZone: string): number {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  const parts = dtf.formatToParts(utcDate);
  const map: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== "literal") {
      map[p.type] = p.value;
    }
  }

  const hour = map.hour === "24" ? "00" : map.hour;
  const asUtc = Date.UTC(
    Number(map.year),
    Number(map.month) - 1,
    Number(map.day),
    Number(hour),
    Number(map.minute),
    Number(map.second)
  );

  return asUtc - utcDate.getTime();
}

/**
 * Converts a local date ("YYYY-MM-DD") and time ("HH:MM") in `timeZone`
 * (defaults to Africa/Cairo) into an exact UTC Date, accounting for DST.
 */
export function localDateTimeToUtc(
  dateStr: string,
  hhmm: string,
  timeZone = STUDIO_TIMEZONE
): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm] = hhmm.split(":").map(Number);
  const naiveUtc = new Date(Date.UTC(y, m - 1, d, hh, mm, 0, 0));
  const offset1 = getTimeZoneOffsetMs(naiveUtc, timeZone);
  const candidate = new Date(naiveUtc.getTime() - offset1);
  const offset2 = getTimeZoneOffsetMs(candidate, timeZone);
  if (offset2 !== offset1) {
    return new Date(naiveUtc.getTime() - offset2);
  }
  return candidate;
}

/**
 * Formats a UTC ISO timestamp or Date as "YYYY-MM-DD" and "HH:MM" in Africa/Cairo.
 */
export function utcToLocalDateAndTime(
  utcInput: string | Date,
  timeZone = STUDIO_TIMEZONE
): { date: string; time: string; weekday: number } {
  const date = typeof utcInput === "string" ? new Date(utcInput) : utcInput;
  const dtf = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    weekday: "short",
  });

  const parts = dtf.formatToParts(date);
  const map: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== "literal") {
      map[p.type] = p.value;
    }
  }

  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };

  const hour = map.hour === "24" ? "00" : map.hour;
  return {
    date: `${map.year}-${map.month}-${map.day}`,
    time: `${hour}:${map.minute}`,
    weekday: weekdayMap[map.weekday] ?? date.getUTCDay(),
  };
}

export function getLocalWeekday(dateStr: string, timeZone = STUDIO_TIMEZONE): number {
  const utcMidday = localDateTimeToUtc(dateStr, "12:00", timeZone);
  return utcToLocalDateAndTime(utcMidday, timeZone).weekday;
}

export function formatBookingTimeForEmail(
  utcIso: string,
  locale: Locale,
  timeZone = STUDIO_TIMEZONE
): string {
  const date = new Date(utcIso);
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-US", {
    timeZone,
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZoneName: "short",
  }).format(date);
}
