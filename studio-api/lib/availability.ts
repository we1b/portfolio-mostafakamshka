import type {
  MeetingAvailabilityConfig,
  MeetingBooking,
} from "../../src/types/studio";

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
  config: MeetingAvailabilityConfig,
  existingBookings: MeetingBooking[]
): Array<{ start: string; end: string }> {
  const targetDate = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(targetDate.getTime())) return [];

  const now = new Date();
  const maxDate = new Date(
    now.getTime() + config.maxAdvanceDays * 24 * 60 * 60 * 1000
  );
  if (targetDate > maxDate) return [];

  // Check date-specific overrides (Blocked Day / Holiday / Custom Available)
  const overrides = config.dateOverrides.filter((o) => o.date === dateStr);
  if (
    overrides.some(
      (o) => o.type === "BLOCKED_DAY" || o.type === "HOLIDAY"
    )
  ) {
    return [];
  }

  const dayBookings = existingBookings.filter(
    (b) => b.date === dateStr && b.status !== "CANCELLED"
  );
  if (dayBookings.length >= config.maxMeetingsPerDay) {
    return [];
  }

  const customAvail = overrides.find((o) => o.type === "AVAILABLE_CUSTOM");
  const weekdayKey = String(targetDate.getUTCDay()) as
    | "0"
    | "1"
    | "2"
    | "3"
    | "4"
    | "5"
    | "6";
  const weekdayRule = config.weeklySchedule[weekdayKey];

  const baseRanges = customAvail?.slots
    ? customAvail.slots
    : weekdayRule?.enabled
    ? weekdayRule.slots
    : [];

  if (baseRanges.length === 0) return [];

  const blockedRanges = overrides
    .filter((o) => o.type === "BLOCKED_RANGE")
    .flatMap((o) => o.slots || []);

  const step = config.durationMinutes + config.bufferMinutes;
  const minNoticeMs = config.minNoticeHours * 60 * 60 * 1000;
  const result: Array<{ start: string; end: string }> = [];

  for (const range of baseRanges) {
    const startMin = toMinutes(range.start);
    const endMin = toMinutes(range.end);

    for (
      let cursor = startMin;
      cursor + config.durationMinutes <= endMin;
      cursor += step
    ) {
      const slotStart = cursor;
      const slotEnd = cursor + config.durationMinutes;

      // Enforce minimum booking notice
      const slotDateTime = new Date(`${dateStr}T${toHHMM(slotStart)}:00Z`);
      if (slotDateTime.getTime() - now.getTime() < minNoticeMs) {
        continue;
      }

      // Check blocked hour ranges
      const hitsBlocked = blockedRanges.some((br) => {
        const bStart = toMinutes(br.start);
        const bEnd = toMinutes(br.end);
        return slotStart < bEnd && slotEnd > bStart;
      });
      if (hitsBlocked) continue;

      // Prevent double-booking against existing confirmed/upcoming meetings
      const hitsBooking = dayBookings.some((bk) => {
        const bkStart = toMinutes(bk.startTime);
        const bkEnd = toMinutes(bk.endTime) + config.bufferMinutes;
        return slotStart < bkEnd && slotEnd + config.bufferMinutes > bkStart;
      });
      if (hitsBooking) continue;

      result.push({
        start: toHHMM(slotStart),
        end: toHHMM(slotEnd),
      });
    }
  }

  return result;
}
