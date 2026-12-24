export type Locale = "en" | "ar";

export type MeetingType = "GOOGLE_MEET" | "PHONE_CALL" | "IN_PERSON";
export type BookingStatus = "UPCOMING" | "CONFIRMED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";
export type InquiryStatus =
  | "NEW"
  | "CONTACTED"
  | "IN_DISCUSSION"
  | "PROPOSAL_SENT"
  | "ACCEPTED"
  | "REJECTED"
  | "ARCHIVED";

export type PreferredContact = "EMAIL" | "WHATSAPP" | "PHONE";

export interface TimeRangeSlot {
  id: string;
  start: string; // "HH:MM" in Africa/Cairo
  end: string;   // "HH:MM" in Africa/Cairo
}

export interface WeekdaySchedule {
  enabled: boolean;
  slots: TimeRangeSlot[];
}

export type WeeklyScheduleMap = Record<
  "0" | "1" | "2" | "3" | "4" | "5" | "6",
  WeekdaySchedule
>;

export interface AvailabilityRulesRecord {
  id: string;
  timezone: string;
  durationMinutes: 30 | 45 | 60;
  bufferMinutes: number;
  minNoticeHours: number;
  maxAdvanceDays: number;
  maxMeetingsPerDay: number;
  allowedMeetingTypes: MeetingType[];
  weeklySchedule: WeeklyScheduleMap;
  updatedAt: string;
}

export type BlockType = "AVAILABLE_CUSTOM" | "BLOCKED_DAY" | "BLOCKED_RANGE" | "HOLIDAY";

export interface AvailabilityBlockRecord {
  id: string;
  blockDate: string; // "YYYY-MM-DD" in Africa/Cairo
  blockType: BlockType;
  label: string;
  slots: TimeRangeSlot[];
  createdAt: string;
  updatedAt: string;
}

export interface InquiryRecord {
  id: string;
  fullName: string;
  email: string;
  companyOrBrand: string;
  country: string;
  preferredContact: PreferredContact;
  services: string[];
  projectDescription: string;
  budgetRange: string;
  expectedStartDate: string;
  conditionalAnswers: Record<string, string>;
  attachmentNames: string[];
  wantsMeeting: boolean;
  locale: Locale;
  status: InquiryStatus;
  internalNotes: string;
  sourceIpHash?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BookingRecord {
  id: string;
  inquiryId: string | null;
  clientName: string;
  clientEmail: string;
  locale: Locale;
  meetingType: MeetingType;
  startAtUtc: string; // ISO UTC
  endAtUtc: string;   // ISO UTC
  bufferMinutes: number;
  displayTimezone: string;
  notes: string;
  internalNotes: string;
  status: BookingStatus;
  manageTokenHash: string;
  createdAt: string;
  updatedAt: string;
}

export type EmailTemplateKey =
  | "NEW_INQUIRY_ADMIN"
  | "INQUIRY_CONFIRMATION"
  | "BOOKING_CONFIRMATION"
  | "BOOKING_RESCHEDULED"
  | "BOOKING_CANCELLED";

export type OutboxStatus = "PENDING" | "SENT" | "FAILED";

export interface EmailOutboxRecord {
  id: string;
  templateKey: EmailTemplateKey;
  locale: Locale;
  recipientEmail: string;
  recipientName: string;
  subject: string;
  htmlBody: string;
  textBody: string;
  payload: Record<string, unknown>;
  relatedInquiryId: string | null;
  relatedBookingId: string | null;
  status: OutboxStatus;
  attempts: number;
  maxAttempts: number;
  lastError: string | null;
  providerMessageId: string | null;
  nextRetryAt: string;
  sentAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ComputedSlot {
  startLocal: string; // "HH:MM" in Africa/Cairo
  endLocal: string;   // "HH:MM" in Africa/Cairo
  startAtUtc: string; // ISO UTC
  endAtUtc: string;   // ISO UTC
  timezone: string;   // "Africa/Cairo"
}
