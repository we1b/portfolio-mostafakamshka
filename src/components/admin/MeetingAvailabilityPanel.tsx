"use client";

import { useState } from "react";
import { Calendar, Plus, Save, Trash2, Lock, Unlock } from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  DateOverrideRule,
  MeetingAvailabilityConfig,
  MeetingBooking,
  MeetingStatus,
  MeetingType,
} from "@/types/studio";

const WEEKDAYS: Array<{ key: "0" | "1" | "2" | "3" | "4" | "5" | "6"; label: string }> = [
  { key: "0", label: "Sunday" },
  { key: "1", label: "Monday" },
  { key: "2", label: "Tuesday" },
  { key: "3", label: "Wednesday" },
  { key: "4", label: "Thursday" },
  { key: "5", label: "Friday" },
  { key: "6", label: "Saturday" },
];

export const DEFAULT_AVAILABILITY_CONFIG: MeetingAvailabilityConfig = {
  timezone: "Africa/Cairo",
  durationMinutes: 30,
  bufferMinutes: 15,
  minNoticeHours: 24,
  maxAdvanceDays: 30,
  maxMeetingsPerDay: 4,
  allowedMeetingTypes: ["GOOGLE_MEET", "PHONE_CALL"],
  weeklySchedule: {
    "0": { enabled: true, slots: [{ id: "sun-1", start: "10:00", end: "17:00" }] },
    "1": { enabled: true, slots: [{ id: "mon-1", start: "10:00", end: "17:00" }] },
    "2": { enabled: true, slots: [{ id: "tue-1", start: "10:00", end: "17:00" }] },
    "3": { enabled: true, slots: [{ id: "wed-1", start: "10:00", end: "17:00" }] },
    "4": { enabled: true, slots: [{ id: "thu-1", start: "10:00", end: "16:00" }] },
    "5": { enabled: false, slots: [] },
    "6": { enabled: false, slots: [] },
  },
  dateOverrides: [],
};

export function MeetingAvailabilityPanel({
  initialConfig,
  bookings,
  busy,
  onSaveConfig,
  onUpdateBooking,
}: {
  initialConfig?: MeetingAvailabilityConfig;
  bookings: MeetingBooking[];
  busy: boolean;
  onSaveConfig: (cfg: MeetingAvailabilityConfig) => Promise<void>;
  onUpdateBooking: (id: string, patch: Partial<MeetingBooking>) => Promise<void>;
}) {
  const [config, setConfig] = useState<MeetingAvailabilityConfig>(
    initialConfig || DEFAULT_AVAILABILITY_CONFIG
  );
  const [overrideDate, setOverrideDate] = useState("");
  const [overrideType, setOverrideType] =
    useState<DateOverrideRule["type"]>("BLOCKED_DAY");
  const [overrideLabel, setOverrideLabel] = useState("");
  const [overrideStart, setOverrideStart] = useState("12:00");
  const [overrideEnd, setOverrideEnd] = useState("14:00");

  const toggleMeetingType = (t: MeetingType) => {
    setConfig((p) => ({
      ...p,
      allowedMeetingTypes: p.allowedMeetingTypes.includes(t)
        ? p.allowedMeetingTypes.filter((x) => x !== t)
        : [...p.allowedMeetingTypes, t],
    }));
  };

  const addOverride = () => {
    if (!overrideDate) return;
    const rule: DateOverrideRule = {
      id: `ovr-${Date.now()}`,
      date: overrideDate,
      type: overrideType,
      label: overrideLabel,
      slots:
        overrideType === "BLOCKED_RANGE" || overrideType === "AVAILABLE_CUSTOM"
          ? [{ id: `s-${Date.now()}`, start: overrideStart, end: overrideEnd }]
          : undefined,
    };
    setConfig((p) => ({
      ...p,
      dateOverrides: [rule, ...p.dateOverrides],
    }));
    setOverrideDate("");
    setOverrideLabel("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
            Scheduling & Calendar Control
          </p>
          <h1 className="mt-1 text-2xl font-bold">Meeting Availability</h1>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() => onSaveConfig(config)}
          className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-6 py-2.5 text-xs font-semibold hover:bg-brand-electric disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" />
          <span>Save Availability Rules</span>
        </button>
      </div>

      {/* Global Booking Rules */}
      <div className="grid gap-4 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5 sm:grid-cols-3">
        <div>
          <label className="block text-[11px] font-semibold text-brand-sky">
            Meeting Duration
          </label>
          <select
            value={config.durationMinutes}
            onChange={(e) =>
              setConfig((p) => ({
                ...p,
                durationMinutes: Number(e.target.value) as 30 | 45 | 60,
              }))
            }
            className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3 py-2 text-xs"
          >
            <option value={30}>30 Minutes</option>
            <option value={45}>45 Minutes</option>
            <option value={60}>60 Minutes</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-brand-sky">
            Buffer Between Meetings (min)
          </label>
          <input
            type="number"
            min={0}
            max={120}
            value={config.bufferMinutes}
            onChange={(e) =>
              setConfig((p) => ({ ...p, bufferMinutes: Number(e.target.value) }))
            }
            className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3 py-2 text-xs"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-brand-sky">
            Max Meetings Per Day
          </label>
          <input
            type="number"
            min={1}
            max={20}
            value={config.maxMeetingsPerDay}
            onChange={(e) =>
              setConfig((p) => ({
                ...p,
                maxMeetingsPerDay: Number(e.target.value),
              }))
            }
            className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3 py-2 text-xs"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-brand-sky">
            Min Booking Notice (Hours)
          </label>
          <input
            type="number"
            min={0}
            max={168}
            value={config.minNoticeHours}
            onChange={(e) =>
              setConfig((p) => ({ ...p, minNoticeHours: Number(e.target.value) }))
            }
            className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3 py-2 text-xs"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-brand-sky">
            Max Advance Window (Days)
          </label>
          <input
            type="number"
            min={1}
            max={180}
            value={config.maxAdvanceDays}
            onChange={(e) =>
              setConfig((p) => ({ ...p, maxAdvanceDays: Number(e.target.value) }))
            }
            className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3 py-2 text-xs"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-brand-sky">
            Allowed Meeting Types
          </label>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {(
              [
                ["GOOGLE_MEET", "Google Meet"],
                ["PHONE_CALL", "Phone"],
                ["IN_PERSON", "In-Person"],
              ] as const
            ).map(([t, lbl]) => (
              <button
                key={t}
                type="button"
                onClick={() => toggleMeetingType(t)}
                className={cn(
                  "rounded-lg border px-2.5 py-1 text-[11px] font-semibold",
                  config.allowedMeetingTypes.includes(t)
                    ? "border-brand-electric bg-brand-electric/25 text-brand-sky"
                    : "border-brand-white/15 text-brand-white/50"
                )}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Recurring Weekly Schedule */}
      <div className="space-y-3 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5">
        <h2 className="text-sm font-bold text-brand-sky">
          Recurring Weekly Schedule
        </h2>
        {WEEKDAYS.map((wd) => {
          const day = config.weeklySchedule[wd.key];
          return (
            <div
              key={wd.key}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-white/10 bg-brand-charcoal/70 p-3 text-xs"
            >
              <label className="inline-flex min-w-28 items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={day.enabled}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      weeklySchedule: {
                        ...p.weeklySchedule,
                        [wd.key]: { ...day, enabled: e.target.checked },
                      },
                    }))
                  }
                  className="accent-brand-orange"
                />
                <span>{wd.label}</span>
              </label>

              {day.enabled ? (
                <div className="flex flex-wrap items-center gap-2">
                  {day.slots.map((sl, sIdx) => (
                    <div key={sl.id} className="flex items-center gap-1.5">
                      <input
                        type="time"
                        value={sl.start}
                        onChange={(e) => {
                          const next = [...day.slots];
                          next[sIdx] = { ...sl, start: e.target.value };
                          setConfig((p) => ({
                            ...p,
                            weeklySchedule: {
                              ...p.weeklySchedule,
                              [wd.key]: { ...day, slots: next },
                            },
                          }));
                        }}
                        className="rounded border border-brand-white/15 bg-brand-charcoal px-2 py-1 text-xs"
                      />
                      <span>–</span>
                      <input
                        type="time"
                        value={sl.end}
                        onChange={(e) => {
                          const next = [...day.slots];
                          next[sIdx] = { ...sl, end: e.target.value };
                          setConfig((p) => ({
                            ...p,
                            weeklySchedule: {
                              ...p.weeklySchedule,
                              [wd.key]: { ...day, slots: next },
                            },
                          }));
                        }}
                        className="rounded border border-brand-white/15 bg-brand-charcoal px-2 py-1 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setConfig((p) => ({
                            ...p,
                            weeklySchedule: {
                              ...p.weeklySchedule,
                              [wd.key]: {
                                ...day,
                                slots: day.slots.filter((x) => x.id !== sl.id),
                              },
                            },
                          }))
                        }
                        className="text-brand-orange"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      setConfig((p) => ({
                        ...p,
                        weeklySchedule: {
                          ...p.weeklySchedule,
                          [wd.key]: {
                            ...day,
                            slots: [
                              ...day.slots,
                              {
                                id: `${wd.key}-${Date.now()}`,
                                start: "14:00",
                                end: "18:00",
                              },
                            ],
                          },
                        },
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded border border-brand-electric/45 px-2 py-1 text-[11px] text-brand-sky"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Add Slot</span>
                  </button>
                </div>
              ) : (
                <span className="text-brand-white/45">Unavailable</span>
              )}
            </div>
          );
        })}
      </div>

      {/* Block Days, Holidays, & Custom Hours */}
      <div className="space-y-4 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5">
        <h2 className="text-sm font-bold text-brand-sky">
          Date Overrides, Holidays & Blocked Hours
        </h2>
        <div className="grid gap-3 sm:grid-cols-5">
          <input
            type="date"
            value={overrideDate}
            onChange={(e) => setOverrideDate(e.target.value)}
            className="rounded-xl border border-brand-white/20 bg-brand-charcoal px-3 py-2 text-xs"
          />
          <select
            value={overrideType}
            onChange={(e) =>
              setOverrideType(e.target.value as DateOverrideRule["type"])
            }
            className="rounded-xl border border-brand-white/20 bg-brand-charcoal px-3 py-2 text-xs"
          >
            <option value="BLOCKED_DAY">Block Full Day</option>
            <option value="HOLIDAY">Holiday</option>
            <option value="BLOCKED_RANGE">Block Hour Range</option>
            <option value="AVAILABLE_CUSTOM">Open Custom Hours</option>
          </select>
          <input
            type="text"
            placeholder="Reason / Holiday name"
            value={overrideLabel}
            onChange={(e) => setOverrideLabel(e.target.value)}
            className="rounded-xl border border-brand-white/20 bg-brand-charcoal px-3 py-2 text-xs"
          />
          {(overrideType === "BLOCKED_RANGE" ||
            overrideType === "AVAILABLE_CUSTOM") && (
            <div className="flex items-center gap-1">
              <input
                type="time"
                value={overrideStart}
                onChange={(e) => setOverrideStart(e.target.value)}
                className="w-full rounded border border-brand-white/20 bg-brand-charcoal px-2 py-2 text-xs"
              />
              <input
                type="time"
                value={overrideEnd}
                onChange={(e) => setOverrideEnd(e.target.value)}
                className="w-full rounded border border-brand-white/20 bg-brand-charcoal px-2 py-2 text-xs"
              />
            </div>
          )}
          <button
            type="button"
            onClick={addOverride}
            className="inline-flex items-center justify-center gap-1 rounded-xl bg-brand-electric px-4 py-2 text-xs font-semibold hover:bg-brand-orange"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>Apply Rule</span>
          </button>
        </div>

        {config.dateOverrides.length > 0 && (
          <div className="space-y-2">
            {config.dateOverrides.map((ovr) => (
              <div
                key={ovr.id}
                className="flex items-center justify-between rounded-xl border border-brand-white/10 bg-brand-charcoal/70 px-4 py-2.5 text-xs"
              >
                <span>
                  <strong className="text-brand-orange">{ovr.date}</strong> ·{" "}
                  {ovr.type.replace("_", " ")}{" "}
                  {ovr.label ? `(${ovr.label})` : ""}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setConfig((p) => ({
                      ...p,
                      dateOverrides: p.dateOverrides.filter(
                        (x) => x.id !== ovr.id
                      ),
                    }))
                  }
                  className="inline-flex items-center gap-1 text-brand-sky hover:text-brand-orange"
                >
                  <Unlock className="h-3.5 w-3.5" />
                  <span>Reopen</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Upcoming & Past Bookings */}
      <div className="space-y-3 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-brand-orange" />
          <h2 className="text-sm font-bold text-brand-sky">
            Scheduled Meetings ({bookings.length})
          </h2>
        </div>
        {bookings.length === 0 ? (
          <p className="text-xs text-brand-white/60">
            No client meetings booked yet.
          </p>
        ) : (
          bookings.map((bk) => (
            <div
              key={bk.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-white/10 bg-brand-charcoal/70 p-4 text-xs"
            >
              <div>
                <p className="font-bold text-brand-white">
                  {bk.clientName} ({bk.clientEmail})
                </p>
                <p className="mt-0.5 text-brand-sky">
                  {bk.date} · {bk.startTime}–{bk.endTime} · {bk.meetingType}
                </p>
              </div>
              <select
                value={bk.status}
                onChange={(e) =>
                  onUpdateBooking(bk.id, {
                    status: e.target.value as MeetingStatus,
                  })
                }
                className="rounded-lg border border-brand-white/20 bg-brand-charcoal px-3 py-1.5 text-xs font-semibold"
              >
                <option value="UPCOMING">Upcoming</option>
                <option value="CONFIRMED">Confirmed</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
                <option value="NO_SHOW">No-show</option>
              </select>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
