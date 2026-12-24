import assert from "node:assert/strict";
import crypto from "node:crypto";
import { beforeEach, describe, it } from "node:test";
import { MockStudioRepository } from "../lib/db.ts";
import {
  handleAdminAuth,
  handleAdminAvailability,
  handleAdminBookings,
  handleAdminInquiries,
  handleAdminOutbox,
  handleAvailability,
  handleBookings,
  handleBookingsManage,
  handleInquiries,
} from "../lib/handlers.ts";
import type { EmailTransportFn } from "../lib/outbox.ts";
import { resetRateLimiter } from "../lib/rate-limit.ts";

const ALLOWED_ORIGIN = "https://portfolio.mostafakamshka.online";
const FIXED_NOW = new Date("2026-12-20T08:00:00Z"); // Sunday 10:00 Africa/Cairo
const TARGET_DATE = "2026-12-22"; // Tuesday (more than 24h notice)
const ALT_DATE = "2026-12-23";    // Wednesday

function setupTestEnv() {
  const salt = "0123456789abcdef0123456789abcdef";
  const password = "TestStudioPassword!2026";
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");

  process.env.AUTH_SECRET =
    "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
  process.env.ADMIN_EMAIL = "mustafa@kamshka.studio";
  process.env.ADMIN_PASSWORD_SALT = salt;
  process.env.ADMIN_PASSWORD_HASH = hash;
  process.env.SITE_URL = ALLOWED_ORIGIN;
  process.env.ALLOWED_ORIGINS = ALLOWED_ORIGIN;
  process.env.STUDIO_INBOX_EMAIL = "hello@mostafakamshka.online";

  return { email: "mustafa@kamshka.studio", password };
}

function makeReq(
  path: string,
  opts: {
    method?: string;
    body?: unknown;
    origin?: string;
    token?: string;
    ip?: string;
  } = {}
): Request {
  const headers: Record<string, string> = {
    "x-nf-client-connection-ip": opts.ip || "203.0.113.10",
  };
  if (opts.origin !== undefined) {
    if (opts.origin) headers.origin = opts.origin;
  } else {
    headers.origin = ALLOWED_ORIGIN;
  }
  if (opts.token) {
    headers.authorization = `Bearer ${opts.token}`;
  }
  if (opts.body !== undefined) {
    headers["content-type"] = "application/json";
  }

  return new Request(`https://api.example.com${path}`, {
    method: opts.method || "GET",
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
}

describe("Studio API Phase 1 (Local Mock Suite)", () => {
  let repo: MockStudioRepository;
  let sentEmails: Array<{ toEmail: string; subject: string }>;
  let transport: EmailTransportFn;
  let adminCreds: { email: string; password: string };

  beforeEach(() => {
    resetRateLimiter();
    repo = new MockStudioRepository();
    sentEmails = [];
    transport = async (input) => {
      sentEmails.push({ toEmail: input.toEmail, subject: input.subject });
      return { sent: true, providerMessageId: `mock-${sentEmails.length}` };
    };
    adminCreds = setupTestEnv();
  });

  it("enforces CORS restricted to the studio domain", async () => {
    const blocked = await handleAvailability(
      makeReq(`/api/availability?date=${TARGET_DATE}`, {
        origin: "https://evil.example.com",
      }),
      { repo, now: () => FIXED_NOW }
    );
    assert.equal(blocked.status, 403);

    const allowed = await handleAvailability(
      makeReq(`/api/availability?date=${TARGET_DATE}`, {
        origin: ALLOWED_ORIGIN,
      }),
      { repo, now: () => FIXED_NOW }
    );
    assert.equal(allowed.status, 200);
    assert.equal(
      allowed.headers.get("access-control-allow-origin"),
      ALLOWED_ORIGIN
    );
  });

  it("handles inquiry submission, bilingual outbox recording, and spam honeypot", async () => {
    // Honeypot triggered -> 202 without storing or sending email
    const spamRes = await handleInquiries(
      makeReq("/api/inquiries", {
        method: "POST",
        body: {
          fullName: "Spam Bot",
          email: "bot@spam.example",
          services: ["Brand Identity"],
          projectDescription: "Buy cheap SEO links now please.",
          website: "https://spam.example",
        },
      }),
      { repo, emailTransport: transport }
    );
    assert.equal(spamRes.status, 202);
    assert.equal(repo.inquiries.length, 0);
    assert.equal(repo.outbox.length, 0);

    // Valid Arabic inquiry
    const okRes = await handleInquiries(
      makeReq("/api/inquiries", {
        method: "POST",
        body: {
          fullName: "Ø£Ø­Ù…Ø¯ Ø¹Ù„ÙŠ",
          email: "ahmed@client.example",
          companyOrBrand: "Nile Studio",
          preferredContact: "WHATSAPP",
          services: ["Brand Identity", "Web Experience"],
          projectDescription: "Ù†Ø­ØªØ§Ø¬ Ù‡ÙˆÙŠØ© Ø¨ØµØ±ÙŠØ© ÙˆÙ…ÙˆÙ‚Ø¹ ØªØ¹Ø±ÙŠÙÙŠ Ø¬Ø¯ÙŠØ¯ Ù„Ù„Ø§Ø³ØªÙˆØ¯ÙŠÙˆ.",
          budgetRange: "$3k - $6k",
          locale: "ar",
        },
      }),
      { repo, emailTransport: transport }
    );
    assert.equal(okRes.status, 201);
    const body = (await okRes.json()) as { ok: boolean; inquiryId: string };
    assert.equal(body.ok, true);
    assert.ok(body.inquiryId);
    assert.equal(repo.inquiries.length, 1);
    assert.equal(repo.outbox.length, 2); // Client confirmation (AR) + Studio admin alert
    assert.ok(repo.outbox.every((o) => o.status === "SENT"));
  });

  it("books a slot in UTC, displays Africa/Cairo, and rejects double-booking", async () => {
    const availRes = await handleAvailability(
      makeReq(`/api/availability?date=${TARGET_DATE}`),
      { repo, now: () => FIXED_NOW }
    );
    assert.equal(availRes.status, 200);
    const availJson = (await availRes.json()) as {
      timezone: string;
      slots: Array<{ startLocal: string; startAtUtc: string }>;
    };
    assert.equal(availJson.timezone, "Africa/Cairo");
    assert.ok(availJson.slots.length > 0);
    const chosen = availJson.slots[0];

    // First booking succeeds
    const book1 = await handleBookings(
      makeReq("/api/bookings", {
        method: "POST",
        body: {
          clientName: "Sara Hassan",
          clientEmail: "sara@example.com",
          locale: "en",
          meetingType: "GOOGLE_MEET",
          date: TARGET_DATE,
          startTime: chosen.startLocal,
          notes: "Discuss brand launch.",
        },
      }),
      { repo, emailTransport: transport, now: () => FIXED_NOW }
    );
    assert.equal(book1.status, 201);
    const b1Json = (await book1.json()) as {
      ok: boolean;
      manageToken: string;
      booking: { startAtUtc: string; displayTimezone: string };
    };
    assert.equal(b1Json.booking.displayTimezone, "Africa/Cairo");
    assert.equal(b1Json.booking.startAtUtc, chosen.startAtUtc);
    assert.ok(b1Json.manageToken.length >= 16);

    // Second booking on same slot MUST fail with 409
    const book2 = await handleBookings(
      makeReq("/api/bookings", {
        method: "POST",
        ip: "203.0.113.11",
        body: {
          clientName: "Another Client",
          clientEmail: "other@example.com",
          locale: "en",
          meetingType: "GOOGLE_MEET",
          date: TARGET_DATE,
          startTime: chosen.startLocal,
        },
      }),
      { repo, emailTransport: transport, now: () => FIXED_NOW }
    );
    assert.equal(book2.status, 409);
  });

  it("supports secure token reschedule and cancel, freeing the slot", async () => {
    const bookRes = await handleBookings(
      makeReq("/api/bookings", {
        method: "POST",
        body: {
          clientName: "Omar Tarek",
          clientEmail: "omar@example.com",
          locale: "en",
          meetingType: "PHONE_CALL",
          date: TARGET_DATE,
          startTime: "10:00",
        },
      }),
      { repo, emailTransport: transport, now: () => FIXED_NOW }
    );
    assert.equal(bookRes.status, 201);
    const { manageToken } = (await bookRes.json()) as { manageToken: string };

    // Reschedule to ALT_DATE 11:30
    const resched = await handleBookingsManage(
      makeReq("/api/bookings-manage", {
        method: "POST",
        body: {
          action: "reschedule",
          token: manageToken,
          date: ALT_DATE,
          startTime: "11:30",
        },
      }),
      { repo, emailTransport: transport, now: () => FIXED_NOW }
    );
    assert.equal(resched.status, 200);
    const reschedJson = (await resched.json()) as {
      booking: { localDate: string; localStartTime: string };
    };
    assert.equal(reschedJson.booking.localDate, ALT_DATE);
    assert.equal(reschedJson.booking.localStartTime, "11:30");

    // Cancel via token
    const cancel = await handleBookingsManage(
      makeReq("/api/bookings-manage", {
        method: "POST",
        body: {
          action: "cancel",
          token: manageToken,
          reason: "Schedule conflict",
        },
      }),
      { repo, emailTransport: transport, now: () => FIXED_NOW }
    );
    assert.equal(cancel.status, 200);
    assert.equal(repo.bookings[0].status, "CANCELLED");

    // Cancelled slot is free again
    const rebook = await handleBookings(
      makeReq("/api/bookings", {
        method: "POST",
        ip: "203.0.113.12",
        body: {
          clientName: "New Client",
          clientEmail: "new@example.com",
          locale: "en",
          meetingType: "GOOGLE_MEET",
          date: ALT_DATE,
          startTime: "11:30",
        },
      }),
      { repo, emailTransport: transport, now: () => FIXED_NOW }
    );
    assert.equal(rebook.status, 201);
  });

  it("rejects unauthenticated admin requests and allows authenticated admin CRM + outbox retry", async () => {
    // Unauthenticated requests rejected
    assert.equal(
      (await handleAdminInquiries(makeReq("/api/admin-inquiries"), { repo }))
        .status,
      401
    );
    assert.equal(
      (await handleAdminBookings(makeReq("/api/admin-bookings"), { repo }))
        .status,
      401
    );
    assert.equal(
      (
        await handleAdminAvailability(makeReq("/api/admin-availability"), {
          repo,
        })
      ).status,
      401
    );

    // Invalid token rejected
    assert.equal(
      (
        await handleAdminInquiries(
          makeReq("/api/admin-inquiries", { token: "invalid.token" }),
          { repo }
        )
      ).status,
      401
    );

    // Login succeeds and issues token
    const loginRes = await handleAdminAuth(
      makeReq("/api/admin-auth", {
        method: "POST",
        body: adminCreds,
      })
    );
    assert.equal(loginRes.status, 200);
    const { token } = (await loginRes.json()) as { token: string };

    // Outbox failure recorded & retried successfully
    let shouldFail = true;
    const flakyTransport: EmailTransportFn = async (input) => {
      if (shouldFail) {
        return { sent: false, error: "Temporary ZeptoMail 503" };
      }
      sentEmails.push({ toEmail: input.toEmail, subject: input.subject });
      return { sent: true, providerMessageId: "retry-ok" };
    };

    await handleInquiries(
      makeReq("/api/inquiries", {
        method: "POST",
        body: {
          fullName: "Retry Test",
          email: "retry@example.com",
          services: ["Web Experience"],
          projectDescription: "Testing outbox retry flow when ZeptoMail fails.",
          locale: "en",
        },
      }),
      { repo, emailTransport: flakyTransport }
    );
    assert.ok(repo.outbox.every((o) => o.status === "FAILED"));

    // Force nextRetryAt to past to simulate retry window elapsed
    for (const o of repo.outbox) {
      o.nextRetryAt = new Date(Date.now() - 1000).toISOString();
    }
    shouldFail = false;

    const retryRes = await handleAdminOutbox(
      makeReq("/api/admin-outbox", { method: "POST", token }),
      { repo, emailTransport: flakyTransport }
    );
    assert.equal(retryRes.status, 200);
    const retryJson = (await retryRes.json()) as { sent: number; failed: number };
    assert.equal(retryJson.sent, 2);
    assert.equal(retryJson.failed, 0);
  });
});
