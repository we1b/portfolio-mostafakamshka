import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  computeBookingSlotsForDate,
  DEFAULT_24H_WEEKLY_SCHEDULE,
} from "./availability.ts";
import type { CmsBookingConfig } from "@/types/cms";

const TODAY = "2026-12-25";

function baseConfig(overrides: Partial<CmsBookingConfig> = {}): CmsBookingConfig {
  return {
    studioEmail: "studio@example.com",
    bookingClosed: false,
    blockedDates: [],
    blockedTimeSlots: [],
    ...overrides,
  };
}

describe("Flexible Booking Availability (Africa/Cairo)", () => {
  it("defaults to 24 hours (48 slots at 30m, 24 slots at 60m) including Mondays", () => {
    const monday = "2026-12-28"; // Monday
    const slots30 = computeBookingSlotsForDate(monday, baseConfig(), TODAY);
    assert.equal(slots30.length, 48);
    assert.equal(slots30[0]?.value, "00:00");
    assert.equal(slots30[47]?.value, "23:30");

    const slots60 = computeBookingSlotsForDate(
      monday,
      baseConfig({ slotDurationMinutes: 60 }),
      TODAY
    );
    assert.equal(slots60.length, 24);
    assert.equal(slots60[0]?.value, "00:00");
    assert.equal(slots60[23]?.value, "23:00");
  });

  it("applies weekly pattern over 24h default", () => {
    const weekly = structuredClone(DEFAULT_24H_WEEKLY_SCHEDULE);
    weekly["5"] = { enabled: false, start: "00:00", end: "24:00" }; // Friday closed
    weekly["4"] = { enabled: true, start: "14:00", end: "18:00" };  // Thursday 2-6 PM

    const cfg = baseConfig({ weeklySchedule: weekly, slotDurationMinutes: 60 });
    assert.equal(computeBookingSlotsForDate("2027-01-01", cfg, TODAY).length, 0); // Friday
    const thuSlots = computeBookingSlotsForDate("2026-12-31", cfg, TODAY); // Thursday
    assert.deepEqual(
      thuSlots.map((s) => s.value),
      ["14:00", "15:00", "16:00", "17:00"]
    );
  });

  it("prioritizes date/range exceptions over weekly pattern and 24h default", () => {
    const weekly = structuredClone(DEFAULT_24H_WEEKLY_SCHEDULE);
    weekly["5"] = { enabled: false, start: "00:00", end: "24:00" }; // Friday closed weekly

    const cfg = baseConfig({
      slotDurationMinutes: 60,
      weeklySchedule: weekly,
      dateExceptions: [
        {
          id: "ex-close-range",
          startDate: "2026-12-28",
          endDate: "2026-12-30",
          mode: "CLOSED",
          label: "Year-end break",
        },
        {
          id: "ex-open-friday",
          startDate: "2027-01-01",
          endDate: "2027-01-01",
          mode: "OPEN_CUSTOM",
          startTime: "16:00",
          endTime: "19:00",
          label: "Special Friday hours",
        },
      ],
      blockedTimeSlots: [{ id: "b1", date: "2027-01-01", time: "17:00" }],
    });

    // Closed range overrides 24h/weekly
    assert.equal(computeBookingSlotsForDate("2026-12-29", cfg, TODAY).length, 0);
    // Open custom exception overrides closed Friday, minus blocked 17:00 slot
    const friSlots = computeBookingSlotsForDate("2027-01-01", cfg, TODAY);
    assert.deepEqual(
      friSlots.map((s) => s.value),
      ["16:00", "18:00"]
    );
  });

  it("rejects past/same-day dates and respects global bookingClosed", () => {
    assert.equal(computeBookingSlotsForDate(TODAY, baseConfig(), TODAY).length, 0);
    assert.equal(
      computeBookingSlotsForDate("2026-12-24", baseConfig(), TODAY).length,
      0
    );
    assert.equal(
      computeBookingSlotsForDate(
        "2026-12-26",
        baseConfig({ bookingClosed: true }),
        TODAY
      ).length,
      0
    );
  });
});
