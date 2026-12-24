"use client";

import { useState } from "react";
import {
  Calendar,
  Clock,
  Lock,
  Mail,
  Plus,
  Save,
  Trash2,
  Unlock,
} from "lucide-react";
import { BOOKING_TIME_SLOTS } from "@/components/booking/HomeBookingSection";
import { cn } from "@/lib/utils";
import type { CmsBookingConfig } from "@/types/cms";

const DEFAULT_BOOKING_CONFIG: CmsBookingConfig = {
  studioEmail: "",
  bookingClosed: false,
  blockedDates: [],
  blockedTimeSlots: [],
};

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
  const [config, setConfig] = useState<CmsBookingConfig>(
    initialConfig || DEFAULT_BOOKING_CONFIG
  );
  const [newBlockedDate, setNewBlockedDate] = useState("");
  const [slotDate, setSlotDate] = useState("");
  const [slotTime, setSlotTime] = useState<string>(BOOKING_TIME_SLOTS[0].value);

  const addBlockedDate = () => {
    if (!newBlockedDate) return;
    setConfig((prev) => {
      if (prev.blockedDates.includes(newBlockedDate)) return prev;
      return {
        ...prev,
        blockedDates: [...prev.blockedDates, newBlockedDate].sort(),
      };
    });
    setNewBlockedDate("");
  };

  const removeBlockedDate = (date: string) => {
    setConfig((prev) => ({
      ...prev,
      blockedDates: prev.blockedDates.filter((d) => d !== date),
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
        ].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)),
      };
    });
  };

  const removeBlockedTimeSlot = (id: string) => {
    setConfig((prev) => ({
      ...prev,
      blockedTimeSlots: prev.blockedTimeSlots.filter((s) => s.id !== id),
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
            Home Booking Form & Calendar (Africa/Cairo)
          </p>
          <h1 className="mt-1 text-2xl font-bold">Booking & Availability</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenSocialSettings}
            className="rounded-full border border-brand-white/20 px-4 py-2 text-xs font-semibold text-brand-white hover:border-brand-sky hover:text-brand-sky"
          >
            Edit Social Links →
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onSaveConfig(config)}
            className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-5 py-2 text-xs font-semibold text-brand-white hover:bg-brand-electric disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save & Publish Booking Settings</span>
          </button>
        </div>
      </div>

      {/* Studio Email & Global Open/Close */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-brand-sky uppercase">
            <Mail className="h-4 w-4 text-brand-orange" />
            <span>Studio Recipient Email</span>
          </div>
          <p className="text-xs text-brand-white/65">
            Visitors’ email apps prefill this address when they submit the home
            booking form. Leave empty until ready.
          </p>
          <input
            type="email"
            value={config.studioEmail}
            onChange={(e) =>
              setConfig((p) => ({ ...p, studioEmail: e.target.value }))
            }
            placeholder="studio@yourdomain.com"
            className="w-full rounded-xl border border-brand-white/15 bg-brand-charcoal px-4 py-2.5 text-sm text-brand-white placeholder:text-brand-white/35 focus:border-brand-electric focus:outline-none"
          />
        </div>

        <div className="rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-brand-sky uppercase">
              {config.bookingClosed ? (
                <Lock className="h-4 w-4 text-brand-orange" />
              ) : (
                <Unlock className="h-4 w-4 text-brand-sky" />
              )}
              <span>Booking Availability Status</span>
            </div>
            <p className="text-xs text-brand-white/65">
              Mondays are always closed. Other days run 8:00 PM – 10:00 PM
              Africa/Cairo time.
            </p>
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
                <span>Booking Closed (Click to Reopen)</span>
              </>
            ) : (
              <>
                <Unlock className="h-3.5 w-3.5" />
                <span>Booking Open (Click to Close All)</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Block / Unblock Specific Days */}
      <div className="rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5 space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold text-brand-sky uppercase">
          <Calendar className="h-4 w-4 text-brand-orange" />
          <span>Blocked Days</span>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="date"
            value={newBlockedDate}
            onChange={(e) => setNewBlockedDate(e.target.value)}
            className="rounded-xl border border-brand-white/15 bg-brand-charcoal px-3.5 py-2 text-xs text-brand-white"
          />
          <button
            type="button"
            onClick={addBlockedDate}
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-electric px-4 py-2 text-xs font-semibold text-brand-white hover:bg-brand-orange"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Block Day</span>
          </button>
        </div>
        {config.blockedDates.length === 0 ? (
          <p className="text-xs text-brand-white/50">No blocked dates.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {config.blockedDates.map((d) => (
              <span
                key={d}
                className="inline-flex items-center gap-2 rounded-full border border-brand-orange/40 bg-brand-orange/15 px-3 py-1.5 text-xs font-semibold text-brand-white"
              >
                <span>{d}</span>
                <button
                  type="button"
                  onClick={() => removeBlockedDate(d)}
                  aria-label={`Unblock ${d}`}
                  className="text-brand-white/75 hover:text-brand-orange"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Block / Unblock Specific Times */}
      <div className="rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-5 space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold text-brand-sky uppercase">
          <Clock className="h-4 w-4 text-brand-orange" />
          <span>Blocked Specific Time Slots (Africa/Cairo)</span>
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
            {BOOKING_TIME_SLOTS.map((t) => (
              <option key={t.value} value={t.value}>
                {t.en} ({t.value})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={addBlockedTimeSlot}
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-electric px-4 py-2 text-xs font-semibold text-brand-white hover:bg-brand-orange"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Block Time Slot</span>
          </button>
        </div>
        {config.blockedTimeSlots.length === 0 ? (
          <p className="text-xs text-brand-white/50">
            No individual time slots blocked.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {config.blockedTimeSlots.map((slot) => {
              const label =
                BOOKING_TIME_SLOTS.find((t) => t.value === slot.time)?.en ||
                slot.time;
              return (
                <span
                  key={slot.id}
                  className="inline-flex items-center gap-2 rounded-full border border-brand-white/20 bg-brand-charcoal px-3 py-1.5 text-xs font-semibold text-brand-white"
                >
                  <span>
                    {slot.date} · {label}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeBlockedTimeSlot(slot.id)}
                    aria-label={`Unblock ${slot.date} ${slot.time}`}
                    className="text-brand-white/75 hover:text-brand-orange"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </span>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
