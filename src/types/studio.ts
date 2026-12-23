export type MeetingType = "GOOGLE_MEET" | "PHONE_CALL" | "IN_PERSON";
export type MeetingStatus = "UPCOMING" | "CONFIRMED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";
export type InquiryStatus =
  | "NEW"
  | "CONTACTED"
  | "IN_DISCUSSION"
  | "PROPOSAL_SENT"
  | "ACCEPTED"
  | "REJECTED"
  | "ARCHIVED";

export interface TimeRangeSlot {
  id: string;
  start: string; // "HH:MM" 24h
  end: string;   // "HH:MM" 24h
}

export interface WeekdaySchedule {
  enabled: boolean;
  slots: TimeRangeSlot[];
}

export interface DateOverrideRule {
  id: string;
  date: string; // "YYYY-MM-DD"
  type: "AVAILABLE_CUSTOM" | "BLOCKED_DAY" | "BLOCKED_RANGE" | "HOLIDAY";
  label?: string;
  slots?: TimeRangeSlot[];
}

export interface MeetingAvailabilityConfig {
  timezone: string;
  durationMinutes: 30 | 45 | 60;
  bufferMinutes: number;
  minNoticeHours: number;
  maxAdvanceDays: number;
  maxMeetingsPerDay: number;
  allowedMeetingTypes: MeetingType[];
  weeklySchedule: Record<"0" | "1" | "2" | "3" | "4" | "5" | "6", WeekdaySchedule>;
  dateOverrides: DateOverrideRule[];
}

export interface MeetingBooking {
  id: string;
  inquiryId?: string;
  clientName: string;
  clientEmail: string;
  date: string;       // "YYYY-MM-DD"
  startTime: string;  // "HH:MM"
  endTime: string;    // "HH:MM"
  timezone: string;
  meetingType: MeetingType;
  notes: string;
  internalNotes: string;
  status: MeetingStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ClientInquiry {
  id: string;
  fullName: string;
  email: string;
  companyOrBrand: string;
  country: string;
  preferredContact: "EMAIL" | "WHATSAPP" | "PHONE";
  services: string[];
  projectDescription: string;
  budgetRange: string;
  expectedStartDate: string;
  conditionalAnswers: Record<string, string>;
  attachmentNames: string[];
  wantsMeeting: boolean;
  bookingId?: string;
  status: InquiryStatus;
  internalNotes: string;
  createdAt: string;
  updatedAt: string;
}

export type DynamicSectionType =
  | "HERO"
  | "TEXT_IMAGE"
  | "IMAGE_GALLERY"
  | "PROJECT_GRID"
  | "SERVICES_GRID"
  | "STATISTICS"
  | "TESTIMONIALS"
  | "FAQ"
  | "CALL_TO_ACTION"
  | "CONTACT_FORM"
  | "CUSTOM_CONTENT";

export interface DynamicPageSection {
  id: string;
  type: DynamicSectionType;
  sortOrder: number;
  surface: "charcoal" | "indigo" | "white";
  headingEn: string;
  headingAr: string;
  bodyEn: string;
  bodyAr: string;
  imageUrl?: string;
  ctaLabelEn?: string;
  ctaLabelAr?: string;
  ctaHref?: string;
  items?: Array<{
    id: string;
    titleEn: string;
    titleAr: string;
    descEn: string;
    descAr: string;
    meta?: string;
  }>;
}

export interface DynamicPage {
  id: string;
  slug: string;
  status: "DRAFT" | "PUBLISHED";
  showInNav: boolean;
  sortOrder: number;
  titleEn: string;
  titleAr: string;
  seoTitleEn: string;
  seoTitleAr: string;
  seoDescEn: string;
  seoDescAr: string;
  focusKeywordEn: string;
  focusKeywordAr: string;
  ogImageUrl: string;
  noIndex: boolean;
  sections: DynamicPageSection[];
  createdAt: string;
  updatedAt: string;
}
