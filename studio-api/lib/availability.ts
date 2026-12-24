import {
  getLocalWeekday,
  localDateTimeToUtc,
  STUDIO_TIMEZONE,
  utcToLocalDateAndTime,
} from "./time.ts";
import type {
  AvailabilityBlockRecord,
  AvailabilityRulesRecord,
  BookingRecord,
  ComputedSlot,
} from "./types.ts";

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function toHHMM(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function computeAvailableSlotsForDate(
  dateStr: string,
  rules: AvailabilityRulesRecord,
  blocks: AvailabilityBlockRecord[],
  existingBookings: BookingRecord[],
  now = new Date()
): ComputedSlot[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return [];

  const tz = rules.timezone || STUDIO_TIMEZONE;
  const maxDate = new Date(
    now.getTime() + rules.maxAdvanceDays * 24 * 60 * 60 * 1000
  );
  const dayStartUtc = localDateTimeToUtc(dateStr, "00:00", tz);
  if (Number.isNaN(dayStartUtc.getTime()) || dayStartUtc > maxDate) {
    return [];
  }

  const dayBlocks = blocks.filter((b) => b.blockDate === dateStr);
  if (
    dayBlocks.some(
      (b) => b.blockType === "BLOCKED_DAY" || b.blockType === "HOLIDAY"
    )
  ) {
    return [];
  }

  const activeBookings = existingBookings.filter(
    (b) => b.status === "UPCOMING" || b.status === "CONFIRMED"
  );

  // Count meetings on this local Africa/Cairo date
  const dayBookingsCount = activeBookings.filter(
    (b) => utcToLocalDateAndTime(b.startAtUtc, tz).date === dateStr
  ).length;
  if (dayBookingsCount >= rules.maxMeetingsPerDay) {
    return [];
  }

  const customAvail = dayBlocks.find((b) => b.blockType === "AVAILABLE_CUSTOM");
  const weekdayKey = String(getLocalWeekday(dateStr, tz)) as
    | "0"
    | "1"
    | "2"
    | "3"
    | "4"
    | "5"
    | "6";
  const weekdayRule = rules.weeklySchedule[weekdayKey];

  const baseRanges = customAvail?.slots?.length
    ? customAvail.slots
    : weekdayRule?.enabled
    ? weekdayRule.slots
    : [];

  if (baseRanges.length === 0) return [];

  const blockedRanges = dayBlocks
    .filter((b) => b.blockType === "BLOCKED_RANGE")
    .flatMap((b) => b.slots || []);

  const step = rules.durationMinutes + rules.bufferMinutes;
  const minNoticeMs = rules.minNoticeHours * 60 * 60 * 1000;
  const result: ComputedSlot[] = [];

  for (const range of baseRanges) {
    const startMin = toMinutes(range.start);
    const endMin = toMinutes(range.end);

    for (
      let cursor = startMin;
      cursor + rules.durationMinutes <= endMin;
      cursor += step
    ) {
      const slotStartLocal = toHHMM(cursor);
      const slotEndLocal = toHHMM(cursor + rules.durationMinutes);

      const slotStartUtc = localDateTimeToUtc(dateStr, slotStartLocal, tz);
      const slotEndUtc = localDateTimeToUtc(dateStr, slotEndLocal, tz);

      // Enforce minimum booking notice
      if (slotStartUtc.getTime() - now.getTime() < minNoticeMs) {
        continue;
      }

      // Check local blocked ranges
      const hitsBlocked = blockedRanges.some((br) => {
        const bStart = toMinutes(br.start);
        const bEnd = toMinutes(br.end);
        return cursor < bEnd && cursor + rules.durationMinutes > bStart;
      });
      if (hitsBlocked) continue;

      // Check UTC overlap against existing active bookings (with buffers on both sides)
      const slotWindowEndMs =
        slotEndUtc.getTime() + rules.bufferMinutes * 60 * 1000;
      const hitsBooking = activeBookings.some((bk) => {
        const bkStartMs = new Date(bk.startAtUtc).getTime();
        const bkEndWithBufferMs =
          new Date(bk.endAtUtc).getTime() + bk.bufferMinutes * 60 * 1000;
        return (
          slotStartUtc.getTime() < bkEndWithBufferMs &&
          slotWindowEndMs > bkStartMs
        );
      });
      if (hitsBooking) continue;

      result.push({
        startLocal: slotStartLocal,
        endLocal: slotEndLocal,
        startAtUtc: slotStartUtc.toISOString(),
        endAtUtc: slotEndUtc.toISOString(),
        timezone: tz,
      });
    }
  }

  return result;
}
