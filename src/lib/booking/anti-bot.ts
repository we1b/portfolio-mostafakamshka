export const MIN_FILL_TIME_MS = 4000; // 4 seconds minimum form fill time
export const COOLDOWN_MS = 15 * 60 * 1000; // 15 minutes per same phone or email
export const RATE_WINDOW_MS = 60 * 60 * 1000; // 1 hour rolling window
export const MAX_ATTEMPTS_PER_HOUR = 5; // Max 5 attempts per device/hour
export const HUMAN_CHECK_THRESHOLD = 2; // Show human check after 2+ attempts/hour

export const ANTI_BOT_STORAGE_KEY = "mk_booking_guard_v1";

export interface BookingGuardState {
  attempts: number[]; // epoch ms timestamps within rolling hour
  lastPhoneAt: Record<string, number>; // normalized phone -> epoch ms
  lastEmailAt: Record<string, number>; // normalized email -> epoch ms
}

export function createEmptyGuardState(): BookingGuardState {
  return {
    attempts: [],
    lastPhoneAt: {},
    lastEmailAt: {},
  };
}

export function normalizePhoneKey(dial: string, rawNumber: string): string {
  const dialDigits = dial.replace(/[^\d]/g, "");
  let localDigits = rawNumber.replace(/[^\d]/g, "");
  if (localDigits.startsWith("0") && localDigits.length >= 9) {
    localDigits = localDigits.slice(1);
  }
  return `+${dialDigits}${localDigits}`;
}

export function normalizeEmailKey(email: string): string {
  return email.trim().toLowerCase();
}

export interface PhoneValidationResult {
  valid: boolean;
  normalized: string;
}

const COUNTRY_DIGIT_RULES: Record<
  string,
  { min: number; max: number; prefixRegex?: RegExp; stripLeadingZero?: boolean }
> = {
  EG: { min: 10, max: 10, prefixRegex: /^1[0125]\d{8}$/, stripLeadingZero: true },
  SA: { min: 9, max: 9, prefixRegex: /^5\d{8}$/, stripLeadingZero: true },
  AE: { min: 9, max: 9, prefixRegex: /^5\d{8}$/, stripLeadingZero: true },
  KW: { min: 8, max: 8, prefixRegex: /^[569]\d{7}$/, stripLeadingZero: false },
  QA: { min: 8, max: 8, prefixRegex: /^[3567]\d{7}$/, stripLeadingZero: false },
  BH: { min: 8, max: 8, prefixRegex: /^[36]\d{7}$/, stripLeadingZero: false },
  OM: { min: 8, max: 8, prefixRegex: /^[79]\d{7}$/, stripLeadingZero: false },
  JO: { min: 9, max: 9, prefixRegex: /^7[789]\d{7}$/, stripLeadingZero: true },
  LB: { min: 7, max: 8, stripLeadingZero: true },
  PS: { min: 9, max: 9, prefixRegex: /^5[69]\d{7}$/, stripLeadingZero: true },
  IQ: { min: 10, max: 10, prefixRegex: /^7\d{9}$/, stripLeadingZero: true },
  SY: { min: 9, max: 9, prefixRegex: /^9\d{8}$/, stripLeadingZero: true },
  YE: { min: 9, max: 9, prefixRegex: /^7\d{8}$/, stripLeadingZero: true },
  LY: { min: 9, max: 9, prefixRegex: /^9\d{8}$/, stripLeadingZero: true },
  TN: { min: 8, max: 8, stripLeadingZero: false },
  DZ: { min: 9, max: 9, prefixRegex: /^[567]\d{8}$/, stripLeadingZero: true },
  MA: { min: 9, max: 9, prefixRegex: /^[567]\d{8}$/, stripLeadingZero: true },
  SD: { min: 9, max: 9, prefixRegex: /^9\d{8}$/, stripLeadingZero: true },
  US: { min: 10, max: 10, prefixRegex: /^[2-9]\d{9}$/, stripLeadingZero: false },
  CA: { min: 10, max: 10, prefixRegex: /^[2-9]\d{9}$/, stripLeadingZero: false },
  GB: { min: 10, max: 10, prefixRegex: /^7\d{9}$/, stripLeadingZero: true },
  DE: { min: 10, max: 11, stripLeadingZero: true },
  FR: { min: 9, max: 9, prefixRegex: /^[67]\d{8}$/, stripLeadingZero: true },
  TR: { min: 10, max: 10, prefixRegex: /^5\d{9}$/, stripLeadingZero: true },
};

export function validatePhoneForCountry(
  countryCode: string,
  dial: string,
  rawNumber: string
): PhoneValidationResult {
  const dialDigits = dial.replace(/[^\d]/g, "");
  let local = rawNumber.replace(/[^\d]/g, "");
  if (!local) {
    return { valid: false, normalized: "" };
  }

  const rule = COUNTRY_DIGIT_RULES[countryCode.toUpperCase()];
  if (rule?.stripLeadingZero && local.startsWith("0")) {
    local = local.slice(1);
  } else if (!rule && local.startsWith("0") && local.length >= 9) {
    local = local.slice(1);
  }

  // Reject all-same-digit numbers (e.g. 0000000000, 1111111111)
  if (/^(\d)\1+$/.test(local)) {
    return { valid: false, normalized: "" };
  }

  const normalized = `+${dialDigits}${local}`;

  if (rule) {
    if (local.length < rule.min || local.length > rule.max) {
      return { valid: false, normalized };
    }
    if (rule.prefixRegex && !rule.prefixRegex.test(local)) {
      return { valid: false, normalized };
    }
    return { valid: true, normalized };
  }

  // E.164 generic fallback: 7–15 total digits, 6–14 local digits
  const totalDigits = dialDigits.length + local.length;
  const valid =
    local.length >= 6 &&
    local.length <= 14 &&
    totalDigits >= 7 &&
    totalDigits <= 15;

  return { valid, normalized };
}

export function pruneGuardState(
  state: BookingGuardState,
  nowMs: number
): BookingGuardState {
  const rateCutoff = nowMs - RATE_WINDOW_MS;
  const cooldownCutoff = nowMs - COOLDOWN_MS;

  const lastPhoneAt: Record<string, number> = {};
  for (const [k, ts] of Object.entries(state.lastPhoneAt || {})) {
    if (ts > cooldownCutoff) lastPhoneAt[k] = ts;
  }

  const lastEmailAt: Record<string, number> = {};
  for (const [k, ts] of Object.entries(state.lastEmailAt || {})) {
    if (ts > cooldownCutoff) lastEmailAt[k] = ts;
  }

  return {
    attempts: (state.attempts || []).filter((ts) => ts > rateCutoff),
    lastPhoneAt,
    lastEmailAt,
  };
}

export interface AntiBotEvaluation {
  allowed: boolean;
  requireHumanCheck: boolean;
  blockedMessageEn?: string;
  blockedMessageAr?: string;
}

const GENERIC_BLOCKED_EN =
  "Unable to process your request right now. Please try again later.";
const GENERIC_BLOCKED_AR =
  "تعذر إرسال الطلب حالياً. يرجى المحاولة لاحقاً.";

export function evaluateBookingAntiBot(opts: {
  honeypot: string;
  formMountedAtMs: number;
  nowMs: number;
  state: BookingGuardState;
  phoneKey: string;
  emailKey: string;
  humanCheckSolved: boolean;
}): AntiBotEvaluation {
  const cleanState = pruneGuardState(opts.state, opts.nowMs);
  const needsHumanCheck =
    cleanState.attempts.length >= HUMAN_CHECK_THRESHOLD;

  // 1. Honeypot check
  if (opts.honeypot.trim().length > 0) {
    return {
      allowed: false,
      requireHumanCheck: needsHumanCheck,
      blockedMessageEn: GENERIC_BLOCKED_EN,
      blockedMessageAr: GENERIC_BLOCKED_AR,
    };
  }

  // 2. Minimum fill time check
  if (opts.nowMs - opts.formMountedAtMs < MIN_FILL_TIME_MS) {
    return {
      allowed: false,
      requireHumanCheck: needsHumanCheck,
      blockedMessageEn: GENERIC_BLOCKED_EN,
      blockedMessageAr: GENERIC_BLOCKED_AR,
    };
  }

  // 3. Max attempts per device/hour
  if (cleanState.attempts.length >= MAX_ATTEMPTS_PER_HOUR) {
    return {
      allowed: false,
      requireHumanCheck: needsHumanCheck,
      blockedMessageEn: GENERIC_BLOCKED_EN,
      blockedMessageAr: GENERIC_BLOCKED_AR,
    };
  }

  // 4. Cooldown for same phone or email
  const phoneLast = cleanState.lastPhoneAt[opts.phoneKey];
  const emailLast = opts.emailKey ? cleanState.lastEmailAt[opts.emailKey] : undefined;
  if (
    (phoneLast && opts.nowMs - phoneLast < COOLDOWN_MS) ||
    (emailLast && opts.nowMs - emailLast < COOLDOWN_MS)
  ) {
    return {
      allowed: false,
      requireHumanCheck: needsHumanCheck,
      blockedMessageEn: GENERIC_BLOCKED_EN,
      blockedMessageAr: GENERIC_BLOCKED_AR,
    };
  }

  // 5. Human check required after repeated attempts
  if (needsHumanCheck && !opts.humanCheckSolved) {
    return {
      allowed: false,
      requireHumanCheck: true,
      blockedMessageEn: "Please complete the quick human verification check.",
      blockedMessageAr: "يرجى إتمام التحقق البشري السريع أولاً.",
    };
  }

  return {
    allowed: true,
    requireHumanCheck: needsHumanCheck,
  };
}

export function recordBookingAttempt(
  state: BookingGuardState,
  phoneKey: string,
  emailKey: string,
  nowMs: number
): BookingGuardState {
  const clean = pruneGuardState(state, nowMs);
  return {
    attempts: [...clean.attempts, nowMs],
    lastPhoneAt: {
      ...clean.lastPhoneAt,
      ...(phoneKey ? { [phoneKey]: nowMs } : {}),
    },
    lastEmailAt: {
      ...clean.lastEmailAt,
      ...(emailKey ? { [emailKey]: nowMs } : {}),
    },
  };
}
