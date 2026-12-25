import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  COOLDOWN_MS,
  createEmptyGuardState,
  evaluateBookingAntiBot,
  MAX_ATTEMPTS_PER_HOUR,
  MIN_FILL_TIME_MS,
  recordBookingAttempt,
  validatePhoneForCountry,
} from "./anti-bot.ts";

describe("Booking Anti-Bot & Phone Validation", () => {
  it("validates phone numbers per country code", () => {
    // Egypt (+20): valid 10-digit mobile or with leading 0
    assert.equal(validatePhoneForCountry("EG", "+20", "1012345678").valid, true);
    assert.equal(validatePhoneForCountry("EG", "+20", "01012345678").valid, true);
    assert.equal(validatePhoneForCountry("EG", "+20", "12345").valid, false);
    assert.equal(validatePhoneForCountry("EG", "+20", "0000000000").valid, false);

    // Saudi Arabia (+966): 9 digits starting with 5
    assert.equal(validatePhoneForCountry("SA", "+966", "501234567").valid, true);
    assert.equal(validatePhoneForCountry("SA", "+966", "0501234567").valid, true);
    assert.equal(validatePhoneForCountry("SA", "+966", "401234567").valid, false);

    // US (+1): 10 digits
    assert.equal(validatePhoneForCountry("US", "+1", "4155552671").valid, true);
    assert.equal(validatePhoneForCountry("US", "+1", "1155552671").valid, false);
  });

  it("blocks honeypot and too-fast submissions without revealing rules", () => {
    const now = 1_700_000_000_000;
    const state = createEmptyGuardState();

    const honeypotRes = evaluateBookingAntiBot({
      honeypot: "https://bot.example",
      formMountedAtMs: now - 10_000,
      nowMs: now,
      state,
      phoneKey: "+201012345678",
      emailKey: "a@example.com",
      humanCheckSolved: false,
    });
    assert.equal(honeypotRes.allowed, false);
    assert.ok(honeypotRes.blockedMessageEn);
    assert.ok(!honeypotRes.blockedMessageEn.toLowerCase().includes("honeypot"));

    const fastRes = evaluateBookingAntiBot({
      honeypot: "",
      formMountedAtMs: now - (MIN_FILL_TIME_MS - 500),
      nowMs: now,
      state,
      phoneKey: "+201012345678",
      emailKey: "a@example.com",
      humanCheckSolved: false,
    });
    assert.equal(fastRes.allowed, false);
    assert.ok(!fastRes.blockedMessageEn!.toLowerCase().includes("second"));
  });

  it("enforces cooldown for same phone/email, human check after 2 attempts, and hourly cap", () => {
    let now = 1_700_000_000_000;
    let state = createEmptyGuardState();

    // 1st attempt succeeds
    state = recordBookingAttempt(state, "+201012345678", "a@example.com", now);

    // Same phone during cooldown -> blocked
    const samePhone = evaluateBookingAntiBot({
      honeypot: "",
      formMountedAtMs: now - 10_000,
      nowMs: now + 60_000,
      state,
      phoneKey: "+201012345678",
      emailKey: "b@example.com",
      humanCheckSolved: true,
    });
    assert.equal(samePhone.allowed, false);

    // Different phone/email 2nd attempt succeeds without human check yet
    now += 60_000;
    const secondOk = evaluateBookingAntiBot({
      honeypot: "",
      formMountedAtMs: now - 10_000,
      nowMs: now,
      state,
      phoneKey: "+201112345678",
      emailKey: "b@example.com",
      humanCheckSolved: false,
    });
    assert.equal(secondOk.allowed, true);
    state = recordBookingAttempt(state, "+201112345678", "b@example.com", now);

    // 3rd attempt within hour requires human check
    now += 60_000;
    const needsCheck = evaluateBookingAntiBot({
      honeypot: "",
      formMountedAtMs: now - 10_000,
      nowMs: now,
      state,
      phoneKey: "+201212345678",
      emailKey: "c@example.com",
      humanCheckSolved: false,
    });
    assert.equal(needsCheck.allowed, false);
    assert.equal(needsCheck.requireHumanCheck, true);

    // With human check solved, 3rd attempt allowed
    const solved = evaluateBookingAntiBot({
      honeypot: "",
      formMountedAtMs: now - 10_000,
      nowMs: now,
      state,
      phoneKey: "+201212345678",
      emailKey: "c@example.com",
      humanCheckSolved: true,
    });
    assert.equal(solved.allowed, true);

    // Fill up to MAX_ATTEMPTS_PER_HOUR -> blocked even if human check solved
    for (let i = 2; i < MAX_ATTEMPTS_PER_HOUR; i++) {
      state = recordBookingAttempt(
        state,
        `+20150000000${i}`,
        `u${i}@example.com`,
        now + i * 1000
      );
    }
    const capped = evaluateBookingAntiBot({
      honeypot: "",
      formMountedAtMs: now - 10_000,
      nowMs: now + 10_000,
      state,
      phoneKey: "+201599999999",
      emailKey: "fresh@example.com",
      humanCheckSolved: true,
    });
    assert.equal(capped.allowed, false);

    // After COOLDOWN_MS + RATE_WINDOW_MS, attempts expire cleanly
    const later = now + COOLDOWN_MS + 60 * 60 * 1000;
    const resetOk = evaluateBookingAntiBot({
      honeypot: "",
      formMountedAtMs: later - 10_000,
      nowMs: later,
      state,
      phoneKey: "+201012345678",
      emailKey: "a@example.com",
      humanCheckSolved: false,
    });
    assert.equal(resetOk.allowed, true);
  });
});
