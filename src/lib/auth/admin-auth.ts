import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { cookies } from "next/headers";

export const ADMIN_SESSION_COOKIE = "mk_admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours
const SESSIONS_FILE = path.join(
  process.cwd(),
  "storage",
  "cms",
  "sessions.json"
);

interface StoredAdminSession {
  jti: string;
  email: string;
  createdAt: number;
  expiresAt: number;
}

// In-memory rate-limit map per IP/identifier (5 failed attempts -> 15 min cooldown)
const loginAttempts = new Map<
  string,
  { count: number; lockedUntil: number }
>();

const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

export function isAdminEnvConfigured(): boolean {
  const secret = process.env.AUTH_SECRET || "";
  const email = process.env.ADMIN_EMAIL || "";
  const salt = process.env.ADMIN_PASSWORD_SALT || "";
  const hash = process.env.ADMIN_PASSWORD_HASH || "";

  return (
    secret.length >= 32 &&
    email.includes("@") &&
    salt.length >= 16 &&
    hash.length === 128 &&
    !secret.startsWith("replace-with-")
  );
}

export function checkLoginRateLimit(clientKey: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const record = loginAttempts.get(clientKey);
  if (!record) return { allowed: true, retryAfterSeconds: 0 };

  const now = Date.now();
  if (record.lockedUntil > now) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((record.lockedUntil - now) / 1000),
    };
  }

  if (record.lockedUntil !== 0 && record.lockedUntil <= now) {
    loginAttempts.delete(clientKey);
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordLoginFailure(clientKey: string): void {
  const current = loginAttempts.get(clientKey) || {
    count: 0,
    lockedUntil: 0,
  };
  const nextCount = current.count + 1;
  loginAttempts.set(clientKey, {
    count: nextCount,
    lockedUntil: nextCount >= MAX_ATTEMPTS ? Date.now() + LOCKOUT_MS : 0,
  });
}

export function clearLoginFailures(clientKey: string): void {
  loginAttempts.delete(clientKey);
}

export function verifyAdminCredentials(
  emailInput: string,
  passwordInput: string
): boolean {
  if (!isAdminEnvConfigured()) return false;

  const expectedEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const salt = process.env.ADMIN_PASSWORD_SALT || "";
  const expectedHashHex = process.env.ADMIN_PASSWORD_HASH || "";

  const normalizedEmail = emailInput.trim().toLowerCase();

  // Always compute scrypt hash to prevent timing enumeration on email check
  const derivedHash = crypto.scryptSync(passwordInput, salt, 64);
  const expectedHash = Buffer.from(expectedHashHex, "hex");

  if (derivedHash.length !== expectedHash.length) {
    return false;
  }

  const passwordMatches = crypto.timingSafeEqual(derivedHash, expectedHash);
  const emailBufA = Buffer.from(normalizedEmail, "utf8");
  const emailBufB = Buffer.from(expectedEmail, "utf8");
  const emailMatches =
    emailBufA.length === emailBufB.length &&
    crypto.timingSafeEqual(emailBufA, emailBufB);

  return emailMatches && passwordMatches;
}

async function readSessions(): Promise<StoredAdminSession[]> {
  try {
    const raw = await fs.readFile(SESSIONS_FILE, "utf8");
    const parsed = JSON.parse(raw) as StoredAdminSession[];
    const now = Date.now();
    return Array.isArray(parsed)
      ? parsed.filter((s) => s.expiresAt > now)
      : [];
  } catch {
    return [];
  }
}

async function writeSessions(sessions: StoredAdminSession[]): Promise<void> {
  const dir = path.dirname(SESSIONS_FILE);
  await fs.mkdir(dir, { recursive: true });
  const tmpPath = `${SESSIONS_FILE}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(sessions, null, 2), "utf8");
  await fs.rename(tmpPath, SESSIONS_FILE);
}

function signPayload(payloadBase64Url: string): string {
  const secret = process.env.AUTH_SECRET || "";
  return crypto
    .createHmac("sha256", secret)
    .update(payloadBase64Url)
    .digest("base64url");
}

export async function createAdminSession(email: string): Promise<string> {
  const now = Date.now();
  const expiresAt = now + SESSION_TTL_MS;
  const jti = crypto.randomUUID();

  const existing = await readSessions();
  existing.push({
    jti,
    email: email.trim().toLowerCase(),
    createdAt: now,
    expiresAt,
  });
  await writeSessions(existing);

  const payload = Buffer.from(
    JSON.stringify({ jti, email: email.trim().toLowerCase(), exp: expiresAt }),
    "utf8"
  ).toString("base64url");

  const signature = signPayload(payload);
  const token = `${payload}.${signature}`;

  const cookieStore = await cookies();
  cookieStore.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(expiresAt),
  });

  return token;
}

export async function getVerifiedAdminSession(): Promise<{
  email: string;
  jti: string;
  expiresAt: number;
} | null> {
  if (!isAdminEnvConfigured()) return null;

  const cookieStore = await cookies();
  const rawToken = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!rawToken || !rawToken.includes(".")) return null;

  const [payloadB64, sigB64] = rawToken.split(".");
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = signPayload(payloadB64);
  const sigBufA = Buffer.from(sigB64, "utf8");
  const sigBufB = Buffer.from(expectedSig, "utf8");
  if (
    sigBufA.length !== sigBufB.length ||
    !crypto.timingSafeEqual(sigBufA, sigBufB)
  ) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as { jti: string; email: string; exp: number };

    if (!decoded.jti || !decoded.email || decoded.exp <= Date.now()) {
      return null;
    }

    const sessions = await readSessions();
    const active = sessions.find((s) => s.jti === decoded.jti);
    if (!active) return null;

    return {
      email: active.email,
      jti: active.jti,
      expiresAt: active.expiresAt,
    };
  } catch {
    return null;
  }
}

export async function destroyAdminSession(): Promise<void> {
  const cookieStore = await cookies();
  const current = await getVerifiedAdminSession();

  if (current) {
    const sessions = await readSessions();
    await writeSessions(sessions.filter((s) => s.jti !== current.jti));
  }

  cookieStore.delete(ADMIN_SESSION_COOKIE);
}
