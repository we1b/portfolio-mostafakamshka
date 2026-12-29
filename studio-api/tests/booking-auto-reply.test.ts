import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_SERVICE_EMAIL_TEMPLATES,
  handleBookingAutoReply,
  STUDIO_FROM_EMAIL,
} from "../lib/booking-auto-reply.ts";
import { resetRateLimiter } from "../lib/rate-limit.ts";
import type { ZeptoMailSendInput } from "../lib/zeptomail.ts";

function makeRequest(body: unknown, origin = "https://portfolio.mostafakamshka.online"): Request {
  return new Request("https://example.netlify.app/.netlify/functions/booking-auto-reply", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: origin,
      "x-nf-client-connection-ip": "203.0.113.10",
    },
    body: JSON.stringify(body),
  });
}

test("sends English consultation template from studio email", async () => {
  resetRateLimiter();
  const sent: ZeptoMailSendInput[] = [];

  const res = await handleBookingAutoReply(
    makeRequest({
      serviceId: "consultation",
      locale: "en",
      fullName: "Sarah Ali",
      clientEmail: "sarah@example.com",
      whatsapp: "+20 100 123 4567",
      budget: "$600",
      dayAndTime: "Sunday, Jan 10 - 2:00 PM (Africa/Cairo)",
    }),
    {
      sendEmail: async (input) => {
        sent.push(input);
        return { sent: true, providerMessageId: "mock-en-1" };
      },
    }
  );

  assert.equal(res.status, 200);
  const data = (await res.json()) as { ok: boolean; sent: boolean; serviceId: string };
  assert.equal(data.ok, true);
  assert.equal(data.sent, true);
  assert.equal(data.serviceId, "consultation");
  assert.equal(sent.length, 1);
  assert.equal(sent[0].toEmail, "sarah@example.com");
  assert.equal(sent[0].replyToEmail, STUDIO_FROM_EMAIL);
  assert.match(sent[0].subject, /consultation/i);
  assert.match(sent[0].htmlBody, /Sarah Ali/);
  assert.match(sent[0].htmlBody, /dir="ltr"/);
});

test("sends Arabic brand-identity template with custom header image", async () => {
  resetRateLimiter();
  const sent: ZeptoMailSendInput[] = [];

  const res = await handleBookingAutoReply(
    makeRequest({
      serviceId: "brand-identity",
      locale: "ar",
      fullName: "أحمد حسن",
      clientEmail: "ahmed@example.com",
      whatsapp: "+20 101 222 3333",
      budget: "20,000 جنيه",
      dayAndTime: "الإثنين - ٥:٠٠ م (Africa/Cairo)",
    }),
    {
      loadConfig: async () => ({
        enabled: true,
        fromEmail: STUDIO_FROM_EMAIL,
        fromName: "Mustafa Kamshka Studio",
        templates: DEFAULT_SERVICE_EMAIL_TEMPLATES.map((tpl) =>
          tpl.serviceId === "brand-identity"
            ? { ...tpl, headerImageUrl: "/uploads/general/brand-banner.webp" }
            : tpl
        ),
      }),
      sendEmail: async (input) => {
        sent.push(input);
        return { sent: true, providerMessageId: "mock-ar-1" };
      },
    }
  );

  assert.equal(res.status, 200);
  assert.equal(sent.length, 1);
  assert.match(sent[0].htmlBody, /dir="rtl"/);
  assert.match(sent[0].htmlBody, /أحمد حسن/);
  assert.match(
    sent[0].htmlBody,
    /https:\/\/portfolio\.mostafakamshka\.online\/uploads\/general\/brand-banner\.webp/
  );
});

test("silently skips email when honeypot is filled", async () => {
  resetRateLimiter();
  let calls = 0;

  const res = await handleBookingAutoReply(
    makeRequest({
      serviceId: "logo-design",
      locale: "en",
      fullName: "Bot",
      clientEmail: "bot@example.com",
      company_website: "https://spam.example",
    }),
    {
      sendEmail: async () => {
        calls++;
        return { sent: true };
      },
    }
  );

  assert.equal(res.status, 200);
  assert.equal(calls, 0);
  const data = (await res.json()) as { skipped?: boolean };
  assert.equal(data.skipped, true);
});

test("rejects disallowed origin and invalid email", async () => {
  resetRateLimiter();
  const badOriginRes = await handleBookingAutoReply(
    makeRequest(
      {
        serviceId: "other",
        locale: "en",
        fullName: "User",
        clientEmail: "user@example.com",
      },
      "https://evil.example.com"
    )
  );
  assert.equal(badOriginRes.status, 403);

  const badEmailRes = await handleBookingAutoReply(
    makeRequest({
      serviceId: "other",
      locale: "en",
      fullName: "User",
      clientEmail: "not-an-email",
    })
  );
  assert.equal(badEmailRes.status, 400);
});

test("enforces per-email cooldown", async () => {
  resetRateLimiter();
  const payload = {
    serviceId: "web-design",
    locale: "en",
    fullName: "Mona",
    clientEmail: "mona@example.com",
  };
  const sendEmail = async () => ({ sent: true, providerMessageId: "ok" });

  const first = await handleBookingAutoReply(makeRequest(payload), {
    sendEmail,
    nowMs: () => 1_700_000_000_000,
  });
  assert.equal(first.status, 200);

  const second = await handleBookingAutoReply(makeRequest(payload), {
    sendEmail,
    nowMs: () => 1_700_000_060_000, // 1 min later
  });
  assert.equal(second.status, 429);
});
