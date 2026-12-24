-- ============================================================================
-- MUSTAFA KAMSHKA STUDIO — NEON POSTGRES SCHEMA (PHASE 1)
-- Times are stored in UTC (TIMESTAMPTZ) and displayed in Africa/Cairo.
-- Double-booking prevention is enforced at the database level via GiST.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- 1. Client Inquiries (private CRM data — never stored in static repo files)
CREATE TABLE IF NOT EXISTS inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  company_or_brand TEXT NOT NULL DEFAULT '',
  country TEXT NOT NULL DEFAULT '',
  preferred_contact TEXT NOT NULL CHECK (preferred_contact IN ('EMAIL', 'WHATSAPP', 'PHONE')),
  services JSONB NOT NULL DEFAULT '[]'::jsonb,
  project_description TEXT NOT NULL,
  budget_range TEXT NOT NULL DEFAULT '',
  expected_start_date TEXT NOT NULL DEFAULT '',
  conditional_answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  attachment_names JSONB NOT NULL DEFAULT '[]'::jsonb,
  wants_meeting BOOLEAN NOT NULL DEFAULT FALSE,
  locale TEXT NOT NULL DEFAULT 'en' CHECK (locale IN ('en', 'ar')),
  status TEXT NOT NULL DEFAULT 'NEW' CHECK (
    status IN ('NEW', 'CONTACTED', 'IN_DISCUSSION', 'PROPOSAL_SENT', 'ACCEPTED', 'REJECTED', 'ARCHIVED')
  ),
  internal_notes TEXT NOT NULL DEFAULT '',
  source_ip_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inquiries_created_at ON inquiries (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inquiries_status ON inquiries (status);
CREATE INDEX IF NOT EXISTS idx_inquiries_email ON inquiries (LOWER(email));

-- 2. Weekly Availability Rules (singleton configuration row 'default')
CREATE TABLE IF NOT EXISTS availability_rules (
  id TEXT PRIMARY KEY DEFAULT 'default',
  timezone TEXT NOT NULL DEFAULT 'Africa/Cairo',
  duration_minutes INTEGER NOT NULL DEFAULT 30 CHECK (duration_minutes IN (30, 45, 60)),
  buffer_minutes INTEGER NOT NULL DEFAULT 15 CHECK (buffer_minutes >= 0 AND buffer_minutes <= 120),
  min_notice_hours INTEGER NOT NULL DEFAULT 24 CHECK (min_notice_hours >= 0 AND min_notice_hours <= 720),
  max_advance_days INTEGER NOT NULL DEFAULT 30 CHECK (max_advance_days >= 1 AND max_advance_days <= 365),
  max_meetings_per_day INTEGER NOT NULL DEFAULT 4 CHECK (max_meetings_per_day >= 1 AND max_meetings_per_day <= 24),
  allowed_meeting_types JSONB NOT NULL DEFAULT '["GOOGLE_MEET","PHONE_CALL"]'::jsonb,
  weekly_schedule JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed default weekly schedule (Sun-Thu 10:00-18:00 Africa/Cairo) if not present
INSERT INTO availability_rules (
  id, timezone, duration_minutes, buffer_minutes, min_notice_hours, max_advance_days, max_meetings_per_day, allowed_meeting_types, weekly_schedule
)
VALUES (
  'default',
  'Africa/Cairo',
  30,
  15,
  24,
  30,
  4,
  '["GOOGLE_MEET","PHONE_CALL"]'::jsonb,
  '{
    "0": {"enabled": true,  "slots": [{"id": "sun-1", "start": "10:00", "end": "18:00"}]},
    "1": {"enabled": true,  "slots": [{"id": "mon-1", "start": "10:00", "end": "18:00"}]},
    "2": {"enabled": true,  "slots": [{"id": "tue-1", "start": "10:00", "end": "18:00"}]},
    "3": {"enabled": true,  "slots": [{"id": "wed-1", "start": "10:00", "end": "18:00"}]},
    "4": {"enabled": true,  "slots": [{"id": "thu-1", "start": "10:00", "end": "18:00"}]},
    "5": {"enabled": false, "slots": []},
    "6": {"enabled": false, "slots": []}
  }'::jsonb
)
ON CONFLICT (id) DO NOTHING;

-- 3. Date-Specific Availability Overrides & Blocked Ranges
CREATE TABLE IF NOT EXISTS availability_blocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  block_date DATE NOT NULL,
  block_type TEXT NOT NULL CHECK (block_type IN ('AVAILABLE_CUSTOM', 'BLOCKED_DAY', 'BLOCKED_RANGE', 'HOLIDAY')),
  label TEXT NOT NULL DEFAULT '',
  slots JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_availability_blocks_date ON availability_blocks (block_date);

-- 4. Bookings (UTC timestamps + GiST exclusion constraint to prevent double booking)
CREATE TABLE IF NOT EXISTS bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inquiry_id UUID REFERENCES inquiries(id) ON DELETE SET NULL,
  client_name TEXT NOT NULL,
  client_email TEXT NOT NULL,
  locale TEXT NOT NULL DEFAULT 'en' CHECK (locale IN ('en', 'ar')),
  meeting_type TEXT NOT NULL CHECK (meeting_type IN ('GOOGLE_MEET', 'PHONE_CALL', 'IN_PERSON')),
  start_at_utc TIMESTAMPTZ NOT NULL,
  end_at_utc TIMESTAMPTZ NOT NULL,
  buffer_minutes INTEGER NOT NULL DEFAULT 15 CHECK (buffer_minutes >= 0 AND buffer_minutes <= 120),
  display_timezone TEXT NOT NULL DEFAULT 'Africa/Cairo',
  notes TEXT NOT NULL DEFAULT '',
  internal_notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'CONFIRMED' CHECK (
    status IN ('UPCOMING', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW')
  ),
  manage_token_hash TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT bookings_valid_range CHECK (end_at_utc > start_at_utc)
);

-- Enforce no overlapping active bookings (including buffer window) in Postgres itself
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'bookings_no_overlap'
  ) THEN
    ALTER TABLE bookings
      ADD CONSTRAINT bookings_no_overlap
      EXCLUDE USING gist (
        tstzrange(start_at_utc, end_at_utc + (buffer_minutes * INTERVAL '1 minute'), '[)') WITH &&
      )
      WHERE (status IN ('UPCOMING', 'CONFIRMED'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_bookings_start_at ON bookings (start_at_utc);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings (status);
CREATE INDEX IF NOT EXISTS idx_bookings_email ON bookings (LOWER(client_email));

-- 5. Transactional Email Outbox (ZeptoMail delivery log + retry queue)
CREATE TABLE IF NOT EXISTS email_outbox (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_key TEXT NOT NULL CHECK (
    template_key IN (
      'NEW_INQUIRY_ADMIN',
      'INQUIRY_CONFIRMATION',
      'BOOKING_CONFIRMATION',
      'BOOKING_RESCHEDULED',
      'BOOKING_CANCELLED'
    )
  ),
  locale TEXT NOT NULL DEFAULT 'en' CHECK (locale IN ('en', 'ar')),
  recipient_email TEXT NOT NULL,
  recipient_name TEXT NOT NULL DEFAULT '',
  subject TEXT NOT NULL,
  html_body TEXT NOT NULL,
  text_body TEXT NOT NULL DEFAULT '',
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  related_inquiry_id UUID REFERENCES inquiries(id) ON DELETE SET NULL,
  related_booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'SENT', 'FAILED')),
  attempts INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 5,
  last_error TEXT,
  provider_message_id TEXT,
  next_retry_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_email_outbox_retry ON email_outbox (status, next_retry_at)
  WHERE status IN ('PENDING', 'FAILED');
