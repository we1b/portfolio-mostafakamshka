import { z } from "zod";

const hhmmRegex = /^([01]\d|2[0-3]):[0-5]\d$/;
const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const LocaleSchema = z.enum(["en", "ar"]).default("en");

export const PublicInquirySchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  companyOrBrand: z.string().trim().max(140).optional().default(""),
  country: z.string().trim().max(100).optional().default(""),
  preferredContact: z.enum(["EMAIL", "WHATSAPP", "PHONE"]).default("EMAIL"),
  services: z.array(z.string().trim().min(1).max(80)).min(1).max(12),
  projectDescription: z.string().trim().min(10).max(4000),
  budgetRange: z.string().trim().max(80).optional().default(""),
  expectedStartDate: z.string().trim().max(60).optional().default(""),
  conditionalAnswers: z.record(z.string().max(120), z.string().max(1000)).optional().default({}),
  attachmentNames: z.array(z.string().trim().max(200)).max(10).optional().default([]),
  wantsMeeting: z.boolean().optional().default(false),
  locale: LocaleSchema,
  // Spam honeypot — must be empty
  website: z.string().max(200).optional().default(""),
});

export const PublicBookingSchema = z.object({
  inquiryId: z.string().uuid().optional().nullable(),
  clientName: z.string().trim().min(2).max(120),
  clientEmail: z.string().trim().email().max(160),
  locale: LocaleSchema,
  meetingType: z.enum(["GOOGLE_MEET", "PHONE_CALL", "IN_PERSON"]),
  date: z.string().regex(dateRegex, "Date must be YYYY-MM-DD"),
  startTime: z.string().regex(hhmmRegex, "startTime must be HH:MM"),
  notes: z.string().trim().max(2000).optional().default(""),
  // Spam honeypot — must be empty
  website: z.string().max(200).optional().default(""),
});

export const ManageBookingActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("cancel"),
    token: z.string().trim().min(16).max(128),
    reason: z.string().trim().max(500).optional().default(""),
  }),
  z.object({
    action: z.literal("reschedule"),
    token: z.string().trim().min(16).max(128),
    date: z.string().regex(dateRegex, "Date must be YYYY-MM-DD"),
    startTime: z.string().regex(hhmmRegex, "startTime must be HH:MM"),
  }),
]);

export const AdminLoginSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(6).max(256),
});

export const AdminInquiryPatchSchema = z.object({
  id: z.string().uuid(),
  status: z
    .enum([
      "NEW",
      "CONTACTED",
      "IN_DISCUSSION",
      "PROPOSAL_SENT",
      "ACCEPTED",
      "REJECTED",
      "ARCHIVED",
    ])
    .optional(),
  internalNotes: z.string().max(5000).optional(),
});

export const AdminBookingPatchSchema = z.object({
  id: z.string().uuid(),
  status: z
    .enum(["UPCOMING", "CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW"])
    .optional(),
  internalNotes: z.string().max(5000).optional(),
});

const TimeRangeSlotSchema = z.object({
  id: z.string().trim().min(1).max(60),
  start: z.string().regex(hhmmRegex),
  end: z.string().regex(hhmmRegex),
});

const WeekdayScheduleSchema = z.object({
  enabled: z.boolean(),
  slots: z.array(TimeRangeSlotSchema).max(12),
});

export const AdminAvailabilityPutSchema = z.object({
  timezone: z.string().trim().min(3).max(64).default("Africa/Cairo"),
  durationMinutes: z.union([z.literal(30), z.literal(45), z.literal(60)]),
  bufferMinutes: z.number().int().min(0).max(120),
  minNoticeHours: z.number().int().min(0).max(720),
  maxAdvanceDays: z.number().int().min(1).max(365),
  maxMeetingsPerDay: z.number().int().min(1).max(24),
  allowedMeetingTypes: z
    .array(z.enum(["GOOGLE_MEET", "PHONE_CALL", "IN_PERSON"]))
    .min(1),
  weeklySchedule: z.object({
    "0": WeekdayScheduleSchema,
    "1": WeekdayScheduleSchema,
    "2": WeekdayScheduleSchema,
    "3": WeekdayScheduleSchema,
    "4": WeekdayScheduleSchema,
    "5": WeekdayScheduleSchema,
    "6": WeekdayScheduleSchema,
  }),
});

export const AdminAvailabilityBlockCreateSchema = z.object({
  blockDate: z.string().regex(dateRegex),
  blockType: z.enum(["AVAILABLE_CUSTOM", "BLOCKED_DAY", "BLOCKED_RANGE", "HOLIDAY"]),
  label: z.string().trim().max(160).optional().default(""),
  slots: z.array(TimeRangeSlotSchema).max(12).optional().default([]),
});

export function isHoneypotTriggered(honeypotValue: string | undefined): boolean {
  return Boolean(honeypotValue && honeypotValue.trim().length > 0);
}
