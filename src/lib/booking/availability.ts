import type {
  CmsBookingConfig,
  CmsWeekdayKey,
  CmsWeeklyDayRule,
} from "@/types/cms";

export interface BookingSlotOption {
  value: string; // "HH:mm" 24h Africa/Cairo
  en: string;    // "2:30 PM"
  ar: string;    // "٢:٣٠ م"
}

export const DEFAULT_24H_WEEKLY_SCHEDULE: Record<
  CmsWeekdayKey,
  CmsWeeklyDayRule
> = {
  "0": { enabled: true, start: "00:00", end: "24:00" },
  "1": { enabled: true, start: "00:00", end: "24:00" },
  "2": { enabled: true, start: "00:00", end: "24:00" },
  "3": { enabled: true, start: "00:00", end: "24:00" },
  "4": { enabled: true, start: "00:00", end: "24:00" },
  "5": { enabled: true, start: "00:00", end: "24:00" },
  "6": { enabled: true, start: "00:00", end: "24:00" },
};

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function toHHMM(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function formatSlotLabel(hhmm: string, isRtl: boolean): string {
  const [hRaw, mRaw] = hhmm.split(":").map(Number);
  const h24 = hRaw || 0;
  const m = mRaw || 0;
  const isPm = h24 >= 12 && h24 < 24;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const mm = String(m).padStart(2, "0");

  if (isRtl) {
    const arPeriod = isPm ? "م" : "ص";
    const easternDigits = `${h12}:${mm}`.replace(/\d/g, (d) =>
      "٠١٢٣٤٥٦٧٨٩"[Number(d)]
    );
    return `${easternDigits} ${arPeriod}`;
  }

  const enPeriod = isPm ? "PM" : "AM";
  return `${h12}:${mm} ${enPeriod}`;
}

export function buildAllTimeOptions(stepMinutes: 30 | 60 = 30): BookingSlotOption[] {
  const list: BookingSlotOption[] = [];
  for (let mins = 0; mins < 24 * 60; mins += stepMinutes) {
    const value = toHHMM(mins);
    list.push({
      value,
      en: formatSlotLabel(value, false),
      ar: formatSlotLabel(value, true),
    });
  }
  return list;
}

function generateSlotsInRange(
  startHHMM: string,
  endHHMM: string,
  durationMinutes: 30 | 60
): BookingSlotOption[] {
  const startMin = Math.max(0, toMinutes(startHHMM));
  const endMin = Math.min(24 * 60, toMinutes(endHHMM));
  if (endMin <= startMin) return [];

  const slots: BookingSlotOption[] = [];
  for (let cursor = startMin; cursor + durationMinutes <= endMin; cursor += durationMinutes) {
    const value = toHHMM(cursor);
    slots.push({
      value,
      en: formatSlotLabel(value, false),
      ar: formatSlotLabel(value, true),
    });
  }
  return slots;
}

export function getWeekdayFromIsoDate(isoDate: string): CmsWeekdayKey {
  const [y, m, d] = isoDate.split("-").map(Number);
  return String(new Date(Date.UTC(y, m - 1, d)).getUTCDay()) as CmsWeekdayKey;
}

/**
 * Computes available Africa/Cairo slots for a given date with strict priority:
 * 1. Global closed flag
 * 2. Date / Date-Range exceptions (and legacy blockedDates)
 * 3. Weekly pattern
 * 4. 24-hour default (00:00–24:00)
 * Then filters out individual blockedTimeSlots.
 */
export function computeBookingSlotsForDate(
  isoDate: string,
  config: CmsBookingConfig,
  todayCairo: string
): BookingSlotOption[] {
  if (config.bookingClosed) return [];
  if (!isoDate || isoDate <= todayCairo) return [];

  const duration: 30 | 60 = config.slotDurationMinutes === 60 ? 60 : 30;
  const blockedDatesSet = new Set(config.blockedDates || []);
  const blockedTimesForDay = new Set(
    (config.blockedTimeSlots || [])
      .filter((s) => s.date === isoDate)
      .map((s) => s.time)
  );

  // Priority 1a: Legacy single blocked dates
  if (blockedDatesSet.has(isoDate)) {
    return [];
  }

  // Priority 1b: Date / date-range exceptions (last matching rule wins)
  const matchingExceptions = (config.dateExceptions || []).filter(
    (ex) => ex.startDate <= isoDate && isoDate <= ex.endDate
  );

  let baseSlots: BookingSlotOption[] | null = null;

  if (matchingExceptions.length > 0) {
    const activeException = matchingExceptions[matchingExceptions.length - 1];
    if (activeException.mode === "CLOSED") {
      return [];
    }
    baseSlots = generateSlotsInRange(
      activeException.startTime || "00:00",
      activeException.endTime || "24:00",
      duration
    );
  } else if (config.weeklySchedule) {
    // Priority 2: Weekly pattern
    const weekday = getWeekdayFromIsoDate(isoDate);
    const rule = config.weeklySchedule[weekday];
    if (rule) {
      if (!rule.enabled) return [];
      baseSlots = generateSlotsInRange(rule.start, rule.end, duration);
    }
  }

  // Priority 3: 24-hour default (00:00–24:00)
  if (!baseSlots) {
    baseSlots = generateSlotsInRange("00:00", "24:00", duration);
  }

  return baseSlots.filter((slot) => !blockedTimesForDay.has(slot.value));
}
