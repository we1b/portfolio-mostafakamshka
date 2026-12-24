import crypto from "node:crypto";
import { Pool } from "@neondatabase/serverless";
import type {
  AvailabilityBlockRecord,
  AvailabilityRulesRecord,
  BookingRecord,
  BookingStatus,
  EmailOutboxRecord,
  EmailTemplateKey,
  InquiryRecord,
  InquiryStatus,
  Locale,
  MeetingType,
  PreferredContact,
  TimeRangeSlot,
  WeeklyScheduleMap,
} from "./types.ts";

export class BookingConflictError extends Error {
  constructor(message = "This time slot is already booked.") {
    super(message);
    this.name = "BookingConflictError";
  }
}

export interface CreateInquiryInput {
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
  sourceIpHash?: string | null;
}

export interface CreateBookingInput {
  inquiryId: string | null;
  clientName: string;
  clientEmail: string;
  locale: Locale;
  meetingType: MeetingType;
  startAtUtc: string;
  endAtUtc: string;
  bufferMinutes: number;
  displayTimezone: string;
  notes: string;
  manageTokenHash: string;
}

export interface CreateOutboxInput {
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
}

export interface StudioRepository {
  getAvailabilityRules(): Promise<AvailabilityRulesRecord>;
  updateAvailabilityRules(
    input: Omit<AvailabilityRulesRecord, "id" | "updatedAt">
  ): Promise<AvailabilityRulesRecord>;

  listAvailabilityBlocks(date?: string): Promise<AvailabilityBlockRecord[]>;
  createAvailabilityBlock(input: {
    blockDate: string;
    blockType: AvailabilityBlockRecord["blockType"];
    label: string;
    slots: TimeRangeSlot[];
  }): Promise<AvailabilityBlockRecord>;
  deleteAvailabilityBlock(id: string): Promise<boolean>;

  createInquiry(input: CreateInquiryInput): Promise<InquiryRecord>;
  listInquiries(limit?: number): Promise<InquiryRecord[]>;
  updateInquiry(
    id: string,
    patch: { status?: InquiryStatus; internalNotes?: string }
  ): Promise<InquiryRecord | null>;

  listActiveBookings(): Promise<BookingRecord[]>;
  listAllBookings(limit?: number): Promise<BookingRecord[]>;
  createBooking(input: CreateBookingInput): Promise<BookingRecord>;
  findBookingByTokenHash(tokenHash: string): Promise<BookingRecord | null>;
  rescheduleBookingByTokenHash(
    tokenHash: string,
    startAtUtc: string,
    endAtUtc: string,
    bufferMinutes: number
  ): Promise<BookingRecord | null>;
  cancelBookingByTokenHash(
    tokenHash: string,
    reason?: string
  ): Promise<BookingRecord | null>;
  updateBookingAdmin(
    id: string,
    patch: { status?: BookingStatus; internalNotes?: string }
  ): Promise<BookingRecord | null>;

  createOutboxEmail(input: CreateOutboxInput): Promise<EmailOutboxRecord>;
  markOutboxSent(
    id: string,
    providerMessageId: string | null
  ): Promise<EmailOutboxRecord>;
  markOutboxFailed(
    id: string,
    error: string,
    nextRetryAt: string
  ): Promise<EmailOutboxRecord>;
  listDueOutboxEmails(limit?: number): Promise<EmailOutboxRecord[]>;
  listOutboxEmails(limit?: number): Promise<EmailOutboxRecord[]>;
}

const DEFAULT_WEEKLY_SCHEDULE: WeeklyScheduleMap = {
  "0": { enabled: true, slots: [{ id: "sun-1", start: "10:00", end: "18:00" }] },
  "1": { enabled: true, slots: [{ id: "mon-1", start: "10:00", end: "18:00" }] },
  "2": { enabled: true, slots: [{ id: "tue-1", start: "10:00", end: "18:00" }] },
  "3": { enabled: true, slots: [{ id: "wed-1", start: "10:00", end: "18:00" }] },
  "4": { enabled: true, slots: [{ id: "thu-1", start: "10:00", end: "18:00" }] },
  "5": { enabled: false, slots: [] },
  "6": { enabled: false, slots: [] },
};

export function createDefaultRules(): AvailabilityRulesRecord {
  return {
    id: "default",
    timezone: "Africa/Cairo",
    durationMinutes: 30,
    bufferMinutes: 15,
    minNoticeHours: 24,
    maxAdvanceDays: 30,
    maxMeetingsPerDay: 4,
    allowedMeetingTypes: ["GOOGLE_MEET", "PHONE_CALL"],
    weeklySchedule: structuredClone(DEFAULT_WEEKLY_SCHEDULE),
    updatedAt: new Date().toISOString(),
  };
}

let cachedPool: Pool | null = null;
function getNeonPool(): Pool {
  if (!cachedPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL is not configured.");
    }
    cachedPool = new Pool({ connectionString });
  }
  return cachedPool;
}

function mapInquiryRow(r: Record<string, unknown>): InquiryRecord {
  return {
    id: String(r.id),
    fullName: String(r.full_name),
    email: String(r.email),
    companyOrBrand: String(r.company_or_brand ?? ""),
    country: String(r.country ?? ""),
    preferredContact: r.preferred_contact as PreferredContact,
    services: (r.services as string[]) ?? [],
    projectDescription: String(r.project_description),
    budgetRange: String(r.budget_range ?? ""),
    expectedStartDate: String(r.expected_start_date ?? ""),
    conditionalAnswers: (r.conditional_answers as Record<string, string>) ?? {},
    attachmentNames: (r.attachment_names as string[]) ?? [],
    wantsMeeting: Boolean(r.wants_meeting),
    locale: (r.locale as Locale) || "en",
    status: r.status as InquiryStatus,
    internalNotes: String(r.internal_notes ?? ""),
    sourceIpHash: r.source_ip_hash ? String(r.source_ip_hash) : null,
    createdAt: new Date(String(r.created_at)).toISOString(),
    updatedAt: new Date(String(r.updated_at)).toISOString(),
  };
}

function mapBookingRow(r: Record<string, unknown>): BookingRecord {
  return {
    id: String(r.id),
    inquiryId: r.inquiry_id ? String(r.inquiry_id) : null,
    clientName: String(r.client_name),
    clientEmail: String(r.client_email),
    locale: (r.locale as Locale) || "en",
    meetingType: r.meeting_type as MeetingType,
    startAtUtc: new Date(String(r.start_at_utc)).toISOString(),
    endAtUtc: new Date(String(r.end_at_utc)).toISOString(),
    bufferMinutes: Number(r.buffer_minutes),
    displayTimezone: String(r.display_timezone || "Africa/Cairo"),
    notes: String(r.notes ?? ""),
    internalNotes: String(r.internal_notes ?? ""),
    status: r.status as BookingStatus,
    manageTokenHash: String(r.manage_token_hash),
    createdAt: new Date(String(r.created_at)).toISOString(),
    updatedAt: new Date(String(r.updated_at)).toISOString(),
  };
}

function mapOutboxRow(r: Record<string, unknown>): EmailOutboxRecord {
  return {
    id: String(r.id),
    templateKey: r.template_key as EmailTemplateKey,
    locale: (r.locale as Locale) || "en",
    recipientEmail: String(r.recipient_email),
    recipientName: String(r.recipient_name ?? ""),
    subject: String(r.subject),
    htmlBody: String(r.html_body),
    textBody: String(r.text_body ?? ""),
    payload: (r.payload as Record<string, unknown>) ?? {},
    relatedInquiryId: r.related_inquiry_id ? String(r.related_inquiry_id) : null,
    relatedBookingId: r.related_booking_id ? String(r.related_booking_id) : null,
    status: r.status as EmailOutboxRecord["status"],
    attempts: Number(r.attempts),
    maxAttempts: Number(r.max_attempts),
    lastError: r.last_error ? String(r.last_error) : null,
    providerMessageId: r.provider_message_id ? String(r.provider_message_id) : null,
    nextRetryAt: new Date(String(r.next_retry_at)).toISOString(),
    sentAt: r.sent_at ? new Date(String(r.sent_at)).toISOString() : null,
    createdAt: new Date(String(r.created_at)).toISOString(),
    updatedAt: new Date(String(r.updated_at)).toISOString(),
  };
}

export class NeonStudioRepository implements StudioRepository {
  private pool: Pool;

  constructor(pool = getNeonPool()) {
    this.pool = pool;
  }

  async getAvailabilityRules(): Promise<AvailabilityRulesRecord> {
    const res = await this.pool.query(
      `SELECT * FROM availability_rules WHERE id = 'default' LIMIT 1`
    );
    if (res.rows.length === 0) {
      return createDefaultRules();
    }
    const r = res.rows[0];
    return {
      id: String(r.id),
      timezone: String(r.timezone),
      durationMinutes: Number(r.duration_minutes) as 30 | 45 | 60,
      bufferMinutes: Number(r.buffer_minutes),
      minNoticeHours: Number(r.min_notice_hours),
      maxAdvanceDays: Number(r.max_advance_days),
      maxMeetingsPerDay: Number(r.max_meetings_per_day),
      allowedMeetingTypes: r.allowed_meeting_types as MeetingType[],
      weeklySchedule: r.weekly_schedule as WeeklyScheduleMap,
      updatedAt: new Date(String(r.updated_at)).toISOString(),
    };
  }

  async updateAvailabilityRules(
    input: Omit<AvailabilityRulesRecord, "id" | "updatedAt">
  ): Promise<AvailabilityRulesRecord> {
    const res = await this.pool.query(
      `INSERT INTO availability_rules (
         id, timezone, duration_minutes, buffer_minutes, min_notice_hours,
         max_advance_days, max_meetings_per_day, allowed_meeting_types, weekly_schedule, updated_at
       )
       VALUES ('default', $1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb, NOW())
       ON CONFLICT (id) DO UPDATE SET
         timezone = EXCLUDED.timezone,
         duration_minutes = EXCLUDED.duration_minutes,
         buffer_minutes = EXCLUDED.buffer_minutes,
         min_notice_hours = EXCLUDED.min_notice_hours,
         max_advance_days = EXCLUDED.max_advance_days,
         max_meetings_per_day = EXCLUDED.max_meetings_per_day,
         allowed_meeting_types = EXCLUDED.allowed_meeting_types,
         weekly_schedule = EXCLUDED.weekly_schedule,
         updated_at = NOW()
       RETURNING *`,
      [
        input.timezone,
        input.durationMinutes,
        input.bufferMinutes,
        input.minNoticeHours,
        input.maxAdvanceDays,
        input.maxMeetingsPerDay,
        JSON.stringify(input.allowedMeetingTypes),
        JSON.stringify(input.weeklySchedule),
      ]
    );
    const r = res.rows[0];
    return {
      id: String(r.id),
      timezone: String(r.timezone),
      durationMinutes: Number(r.duration_minutes) as 30 | 45 | 60,
      bufferMinutes: Number(r.buffer_minutes),
      minNoticeHours: Number(r.min_notice_hours),
      maxAdvanceDays: Number(r.max_advance_days),
      maxMeetingsPerDay: Number(r.max_meetings_per_day),
      allowedMeetingTypes: r.allowed_meeting_types as MeetingType[],
      weeklySchedule: r.weekly_schedule as WeeklyScheduleMap,
      updatedAt: new Date(String(r.updated_at)).toISOString(),
    };
  }

  async listAvailabilityBlocks(date?: string): Promise<AvailabilityBlockRecord[]> {
    const res = date
      ? await this.pool.query(
          `SELECT * FROM availability_blocks WHERE block_date = $1::date ORDER BY block_date ASC`,
          [date]
        )
      : await this.pool.query(
          `SELECT * FROM availability_blocks ORDER BY block_date ASC`
        );

    return res.rows.map((r) => ({
      id: String(r.id),
      blockDate: String(r.block_date).slice(0, 10),
      blockType: r.block_type as AvailabilityBlockRecord["blockType"],
      label: String(r.label ?? ""),
      slots: (r.slots as TimeRangeSlot[]) ?? [],
      createdAt: new Date(String(r.created_at)).toISOString(),
      updatedAt: new Date(String(r.updated_at)).toISOString(),
    }));
  }

  async createAvailabilityBlock(input: {
    blockDate: string;
    blockType: AvailabilityBlockRecord["blockType"];
    label: string;
    slots: TimeRangeSlot[];
  }): Promise<AvailabilityBlockRecord> {
    const res = await this.pool.query(
      `INSERT INTO availability_blocks (block_date, block_type, label, slots)
       VALUES ($1::date, $2, $3, $4::jsonb)
       RETURNING *`,
      [input.blockDate, input.blockType, input.label, JSON.stringify(input.slots)]
    );
    const r = res.rows[0];
    return {
      id: String(r.id),
      blockDate: String(r.block_date).slice(0, 10),
      blockType: r.block_type as AvailabilityBlockRecord["blockType"],
      label: String(r.label ?? ""),
      slots: (r.slots as TimeRangeSlot[]) ?? [],
      createdAt: new Date(String(r.created_at)).toISOString(),
      updatedAt: new Date(String(r.updated_at)).toISOString(),
    };
  }

  async deleteAvailabilityBlock(id: string): Promise<boolean> {
    const res = await this.pool.query(
      `DELETE FROM availability_blocks WHERE id = $1::uuid`,
      [id]
    );
    return (res.rowCount ?? 0) > 0;
  }

  async createInquiry(input: CreateInquiryInput): Promise<InquiryRecord> {
    const res = await this.pool.query(
      `INSERT INTO inquiries (
         full_name, email, company_or_brand, country, preferred_contact,
         services, project_description, budget_range, expected_start_date,
         conditional_answers, attachment_names, wants_meeting, locale, source_ip_hash
       )
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9, $10::jsonb, $11::jsonb, $12, $13, $14)
       RETURNING *`,
      [
        input.fullName,
        input.email,
        input.companyOrBrand,
        input.country,
        input.preferredContact,
        JSON.stringify(input.services),
        input.projectDescription,
        input.budgetRange,
        input.expectedStartDate,
        JSON.stringify(input.conditionalAnswers),
        JSON.stringify(input.attachmentNames),
        input.wantsMeeting,
        input.locale,
        input.sourceIpHash ?? null,
      ]
    );
    return mapInquiryRow(res.rows[0]);
  }

  async listInquiries(limit = 100): Promise<InquiryRecord[]> {
    const res = await this.pool.query(
      `SELECT * FROM inquiries ORDER BY created_at DESC LIMIT $1`,
      [limit]
    );
    return res.rows.map(mapInquiryRow);
  }

  async updateInquiry(
    id: string,
    patch: { status?: InquiryStatus; internalNotes?: string }
  ): Promise<InquiryRecord | null> {
    const res = await this.pool.query(
      `UPDATE inquiries
       SET status = COALESCE($2, status),
           internal_notes = COALESCE($3, internal_notes),
           updated_at = NOW()
       WHERE id = $1::uuid
       RETURNING *`,
      [id, patch.status ?? null, patch.internalNotes ?? null]
    );
    return res.rows[0] ? mapInquiryRow(res.rows[0]) : null;
  }

  async listActiveBookings(): Promise<BookingRecord[]> {
    const res = await this.pool.query(
      `SELECT * FROM bookings WHERE status IN ('UPCOMING', 'CONFIRMED') ORDER BY start_at_utc ASC`
    );
    return res.rows.map(mapBookingRow);
  }

  async listAllBookings(limit = 100): Promise<BookingRecord[]> {
    const res = await this.pool.query(
      `SELECT * FROM bookings ORDER BY start_at_utc DESC LIMIT $1`,
      [limit]
    );
    return res.rows.map(mapBookingRow);
  }

  async createBooking(input: CreateBookingInput): Promise<BookingRecord> {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const res = await client.query(
        `INSERT INTO bookings (
           inquiry_id, client_name, client_email, locale, meeting_type,
           start_at_utc, end_at_utc, buffer_minutes, display_timezone, notes, manage_token_hash
         )
         VALUES ($1::uuid, $2, $3, $4, $5, $6::timestamptz, $7::timestamptz, $8, $9, $10, $11)
         RETURNING *`,
        [
          input.inquiryId,
          input.clientName,
          input.clientEmail,
          input.locale,
          input.meetingType,
          input.startAtUtc,
          input.endAtUtc,
          input.bufferMinutes,
          input.displayTimezone,
          input.notes,
          input.manageTokenHash,
        ]
      );
      await client.query("COMMIT");
      return mapBookingRow(res.rows[0]);
    } catch (err: unknown) {
      await client.query("ROLLBACK").catch(() => {});
      const pgCode = (err as { code?: string })?.code;
      if (pgCode === "23P01" || pgCode === "23505") {
        throw new BookingConflictError();
      }
      throw err;
    } finally {
      client.release();
    }
  }

  async findBookingByTokenHash(tokenHash: string): Promise<BookingRecord | null> {
    const res = await this.pool.query(
      `SELECT * FROM bookings WHERE manage_token_hash = $1 LIMIT 1`,
      [tokenHash]
    );
    return res.rows[0] ? mapBookingRow(res.rows[0]) : null;
  }

  async rescheduleBookingByTokenHash(
    tokenHash: string,
    startAtUtc: string,
    endAtUtc: string,
    bufferMinutes: number
  ): Promise<BookingRecord | null> {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const res = await client.query(
        `UPDATE bookings
         SET start_at_utc = $2::timestamptz,
             end_at_utc = $3::timestamptz,
             buffer_minutes = $4,
             status = 'CONFIRMED',
             updated_at = NOW()
         WHERE manage_token_hash = $1
           AND status IN ('UPCOMING', 'CONFIRMED')
         RETURNING *`,
        [tokenHash, startAtUtc, endAtUtc, bufferMinutes]
      );
      await client.query("COMMIT");
      return res.rows[0] ? mapBookingRow(res.rows[0]) : null;
    } catch (err: unknown) {
      await client.query("ROLLBACK").catch(() => {});
      const pgCode = (err as { code?: string })?.code;
      if (pgCode === "23P01") {
        throw new BookingConflictError();
      }
      throw err;
    } finally {
      client.release();
    }
  }

  async cancelBookingByTokenHash(
    tokenHash: string,
    reason = ""
  ): Promise<BookingRecord | null> {
    const res = await this.pool.query(
      `UPDATE bookings
       SET status = 'CANCELLED',
           internal_notes = CASE
             WHEN $2 <> '' THEN CONCAT(internal_notes, E'\n[Client Cancel Reason]: ', $2)
             ELSE internal_notes
           END,
           updated_at = NOW()
       WHERE manage_token_hash = $1
         AND status IN ('UPCOMING', 'CONFIRMED')
       RETURNING *`,
      [tokenHash, reason]
    );
    return res.rows[0] ? mapBookingRow(res.rows[0]) : null;
  }

  async updateBookingAdmin(
    id: string,
    patch: { status?: BookingStatus; internalNotes?: string }
  ): Promise<BookingRecord | null> {
    const res = await this.pool.query(
      `UPDATE bookings
       SET status = COALESCE($2, status),
           internal_notes = COALESCE($3, internal_notes),
           updated_at = NOW()
       WHERE id = $1::uuid
       RETURNING *`,
      [id, patch.status ?? null, patch.internalNotes ?? null]
    );
    return res.rows[0] ? mapBookingRow(res.rows[0]) : null;
  }

  async createOutboxEmail(input: CreateOutboxInput): Promise<EmailOutboxRecord> {
    const res = await this.pool.query(
      `INSERT INTO email_outbox (
         template_key, locale, recipient_email, recipient_name,
         subject, html_body, text_body, payload,
         related_inquiry_id, related_booking_id
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9::uuid, $10::uuid)
       RETURNING *`,
      [
        input.templateKey,
        input.locale,
        input.recipientEmail,
        input.recipientName,
        input.subject,
        input.htmlBody,
        input.textBody,
        JSON.stringify(input.payload),
        input.relatedInquiryId,
        input.relatedBookingId,
      ]
    );
    return mapOutboxRow(res.rows[0]);
  }

  async markOutboxSent(
    id: string,
    providerMessageId: string | null
  ): Promise<EmailOutboxRecord> {
    const res = await this.pool.query(
      `UPDATE email_outbox
       SET status = 'SENT',
           attempts = attempts + 1,
           provider_message_id = $2,
           last_error = NULL,
           sent_at = NOW(),
           updated_at = NOW()
       WHERE id = $1::uuid
       RETURNING *`,
      [id, providerMessageId]
    );
    return mapOutboxRow(res.rows[0]);
  }

  async markOutboxFailed(
    id: string,
    error: string,
    nextRetryAt: string
  ): Promise<EmailOutboxRecord> {
    const res = await this.pool.query(
      `UPDATE email_outbox
       SET status = 'FAILED',
           attempts = attempts + 1,
           last_error = $2,
           next_retry_at = $3::timestamptz,
           updated_at = NOW()
       WHERE id = $1::uuid
       RETURNING *`,
      [id, error, nextRetryAt]
    );
    return mapOutboxRow(res.rows[0]);
  }

  async listDueOutboxEmails(limit = 25): Promise<EmailOutboxRecord[]> {
    const res = await this.pool.query(
      `SELECT * FROM email_outbox
       WHERE status IN ('PENDING', 'FAILED')
         AND attempts < max_attempts
         AND next_retry_at <= NOW()
       ORDER BY created_at ASC
       LIMIT $1`,
      [limit]
    );
    return res.rows.map(mapOutboxRow);
  }

  async listOutboxEmails(limit = 50): Promise<EmailOutboxRecord[]> {
    const res = await this.pool.query(
      `SELECT * FROM email_outbox ORDER BY created_at DESC LIMIT $1`,
      [limit]
    );
    return res.rows.map(mapOutboxRow);
  }
}

/**
 * In-memory repository for local tests (mirrors Postgres GiST overlap exclusion).
 */
export class MockStudioRepository implements StudioRepository {
  public rules: AvailabilityRulesRecord = createDefaultRules();
  public blocks: AvailabilityBlockRecord[] = [];
  public inquiries: InquiryRecord[] = [];
  public bookings: BookingRecord[] = [];
  public outbox: EmailOutboxRecord[] = [];

  private overlapsActiveBooking(
    startAtUtc: string,
    endAtUtc: string,
    bufferMinutes: number,
    ignoreBookingId?: string
  ): boolean {
    const startMs = new Date(startAtUtc).getTime();
    const endWithBufferMs = new Date(endAtUtc).getTime() + bufferMinutes * 60 * 1000;
    return this.bookings.some((b) => {
      if (b.id === ignoreBookingId) return false;
      if (b.status !== "UPCOMING" && b.status !== "CONFIRMED") return false;
      const bStartMs = new Date(b.startAtUtc).getTime();
      const bEndWithBufferMs =
        new Date(b.endAtUtc).getTime() + b.bufferMinutes * 60 * 1000;
      return startMs < bEndWithBufferMs && endWithBufferMs > bStartMs;
    });
  }

  async getAvailabilityRules(): Promise<AvailabilityRulesRecord> {
    return structuredClone(this.rules);
  }

  async updateAvailabilityRules(
    input: Omit<AvailabilityRulesRecord, "id" | "updatedAt">
  ): Promise<AvailabilityRulesRecord> {
    this.rules = {
      ...structuredClone(input),
      id: "default",
      updatedAt: new Date().toISOString(),
    };
    return structuredClone(this.rules);
  }

  async listAvailabilityBlocks(date?: string): Promise<AvailabilityBlockRecord[]> {
    return this.blocks
      .filter((b) => !date || b.blockDate === date)
      .map((b) => structuredClone(b));
  }

  async createAvailabilityBlock(input: {
    blockDate: string;
    blockType: AvailabilityBlockRecord["blockType"];
    label: string;
    slots: TimeRangeSlot[];
  }): Promise<AvailabilityBlockRecord> {
    const now = new Date().toISOString();
    const rec: AvailabilityBlockRecord = {
      id: crypto.randomUUID(),
      blockDate: input.blockDate,
      blockType: input.blockType,
      label: input.label,
      slots: structuredClone(input.slots),
      createdAt: now,
      updatedAt: now,
    };
    this.blocks.push(rec);
    return structuredClone(rec);
  }

  async deleteAvailabilityBlock(id: string): Promise<boolean> {
    const idx = this.blocks.findIndex((b) => b.id === id);
    if (idx === -1) return false;
    this.blocks.splice(idx, 1);
    return true;
  }

  async createInquiry(input: CreateInquiryInput): Promise<InquiryRecord> {
    const now = new Date().toISOString();
    const rec: InquiryRecord = {
      id: crypto.randomUUID(),
      ...input,
      status: "NEW",
      internalNotes: "",
      createdAt: now,
      updatedAt: now,
    };
    this.inquiries.unshift(rec);
    return structuredClone(rec);
  }

  async listInquiries(limit = 100): Promise<InquiryRecord[]> {
    return this.inquiries.slice(0, limit).map((i) => structuredClone(i));
  }

  async updateInquiry(
    id: string,
    patch: { status?: InquiryStatus; internalNotes?: string }
  ): Promise<InquiryRecord | null> {
    const item = this.inquiries.find((i) => i.id === id);
    if (!item) return null;
    if (patch.status !== undefined) item.status = patch.status;
    if (patch.internalNotes !== undefined) item.internalNotes = patch.internalNotes;
    item.updatedAt = new Date().toISOString();
    return structuredClone(item);
  }

  async listActiveBookings(): Promise<BookingRecord[]> {
    return this.bookings
      .filter((b) => b.status === "UPCOMING" || b.status === "CONFIRMED")
      .map((b) => structuredClone(b));
  }

  async listAllBookings(limit = 100): Promise<BookingRecord[]> {
    return this.bookings.slice(0, limit).map((b) => structuredClone(b));
  }

  async createBooking(input: CreateBookingInput): Promise<BookingRecord> {
    if (
      this.overlapsActiveBooking(
        input.startAtUtc,
        input.endAtUtc,
        input.bufferMinutes
      )
    ) {
      throw new BookingConflictError();
    }
    const now = new Date().toISOString();
    const rec: BookingRecord = {
      id: crypto.randomUUID(),
      ...input,
      internalNotes: "",
      status: "CONFIRMED",
      createdAt: now,
      updatedAt: now,
    };
    this.bookings.push(rec);
    return structuredClone(rec);
  }

  async findBookingByTokenHash(tokenHash: string): Promise<BookingRecord | null> {
    const found = this.bookings.find((b) => b.manageTokenHash === tokenHash);
    return found ? structuredClone(found) : null;
  }

  async rescheduleBookingByTokenHash(
    tokenHash: string,
    startAtUtc: string,
    endAtUtc: string,
    bufferMinutes: number
  ): Promise<BookingRecord | null> {
    const found = this.bookings.find(
      (b) =>
        b.manageTokenHash === tokenHash &&
        (b.status === "UPCOMING" || b.status === "CONFIRMED")
    );
    if (!found) return null;
    if (
      this.overlapsActiveBooking(startAtUtc, endAtUtc, bufferMinutes, found.id)
    ) {
      throw new BookingConflictError();
    }
    found.startAtUtc = startAtUtc;
    found.endAtUtc = endAtUtc;
    found.bufferMinutes = bufferMinutes;
    found.status = "CONFIRMED";
    found.updatedAt = new Date().toISOString();
    return structuredClone(found);
  }

  async cancelBookingByTokenHash(
    tokenHash: string,
    reason = ""
  ): Promise<BookingRecord | null> {
    const found = this.bookings.find(
      (b) =>
        b.manageTokenHash === tokenHash &&
        (b.status === "UPCOMING" || b.status === "CONFIRMED")
    );
    if (!found) return null;
    found.status = "CANCELLED";
    if (reason) {
      found.internalNotes += `\n[Client Cancel Reason]: ${reason}`;
    }
    found.updatedAt = new Date().toISOString();
    return structuredClone(found);
  }

  async updateBookingAdmin(
    id: string,
    patch: { status?: BookingStatus; internalNotes?: string }
  ): Promise<BookingRecord | null> {
    const found = this.bookings.find((b) => b.id === id);
    if (!found) return null;
    if (patch.status !== undefined) found.status = patch.status;
    if (patch.internalNotes !== undefined) found.internalNotes = patch.internalNotes;
    found.updatedAt = new Date().toISOString();
    return structuredClone(found);
  }

  async createOutboxEmail(input: CreateOutboxInput): Promise<EmailOutboxRecord> {
    const now = new Date().toISOString();
    const rec: EmailOutboxRecord = {
      id: crypto.randomUUID(),
      ...input,
      status: "PENDING",
      attempts: 0,
      maxAttempts: 5,
      lastError: null,
      providerMessageId: null,
      nextRetryAt: now,
      sentAt: null,
      createdAt: now,
      updatedAt: now,
    };
    this.outbox.unshift(rec);
    return structuredClone(rec);
  }

  async markOutboxSent(
    id: string,
    providerMessageId: string | null
  ): Promise<EmailOutboxRecord> {
    const rec = this.outbox.find((o) => o.id === id)!;
    const now = new Date().toISOString();
    rec.status = "SENT";
    rec.attempts += 1;
    rec.providerMessageId = providerMessageId;
    rec.lastError = null;
    rec.sentAt = now;
    rec.updatedAt = now;
    return structuredClone(rec);
  }

  async markOutboxFailed(
    id: string,
    error: string,
    nextRetryAt: string
  ): Promise<EmailOutboxRecord> {
    const rec = this.outbox.find((o) => o.id === id)!;
    rec.status = "FAILED";
    rec.attempts += 1;
    rec.lastError = error;
    rec.nextRetryAt = nextRetryAt;
    rec.updatedAt = new Date().toISOString();
    return structuredClone(rec);
  }

  async listDueOutboxEmails(limit = 25): Promise<EmailOutboxRecord[]> {
    const nowMs = Date.now();
    return this.outbox
      .filter(
        (o) =>
          (o.status === "PENDING" || o.status === "FAILED") &&
          o.attempts < o.maxAttempts &&
          new Date(o.nextRetryAt).getTime() <= nowMs
      )
      .slice(0, limit)
      .map((o) => structuredClone(o));
  }

  async listOutboxEmails(limit = 50): Promise<EmailOutboxRecord[]> {
    return this.outbox.slice(0, limit).map((o) => structuredClone(o));
  }
}

export function getDefaultRepository(): StudioRepository {
  return new NeonStudioRepository();
}
