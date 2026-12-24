import crypto from "node:crypto";

export interface AdminSessionPayload {
  email: string;
  iat: number;
  exp: number;
}

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET is not configured (requires >= 32 chars).");
  }
  return secret;
}

export function verifyAdminCredentials(email: string, password: string): boolean {
  const expectedEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const salt = process.env.ADMIN_PASSWORD_SALT || "";
  const expectedHash = process.env.ADMIN_PASSWORD_HASH || "";

  if (!expectedEmail || !salt || !expectedHash) {
    return false;
  }

  if (email.trim().toLowerCase() !== expectedEmail) {
    return false;
  }

  try {
    const derived = crypto.scryptSync(password, salt, 64).toString("hex");
    const a = Buffer.from(derived, "hex");
    const b = Buffer.from(expectedHash, "hex");
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function signAdminToken(email: string, ttlSeconds = 60 * 60 * 12): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: AdminSessionPayload = {
    email: email.trim().toLowerCase(),
    iat: now,
    exp: now + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyAdminToken(token: string): AdminSessionPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    if (!encoded || !sig) return null;

    const expectedSig = crypto
      .createHmac("sha256", getAuthSecret())
      .update(encoded)
      .digest("base64url");

    const a = Buffer.from(sig, "utf8");
    const b = Buffer.from(expectedSig, "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }

    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as AdminSessionPayload;

    const now = Math.floor(Date.now() / 1000);
    if (!payload.email || typeof payload.exp !== "number" || payload.exp < now) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.get("authorization");
  if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export function requireAdmin(
  req: Request
): { ok: true; session: AdminSessionPayload } | { ok: false; status: number; error: string } {
  const token = extractBearerToken(req);
  if (!token) {
    return { ok: false, status: 401, error: "Authentication required" };
  }
  const session = verifyAdminToken(token);
  if (!session) {
    return { ok: false, status: 401, error: "Invalid or expired admin token" };
  }
  return { ok: true, session };
}

export function generateManageToken(): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(24).toString("base64url");
  const tokenHash = hashManageToken(rawToken);
  return { rawToken, tokenHash };
}

export function hashManageToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}
