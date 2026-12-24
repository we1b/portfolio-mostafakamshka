import crypto from "node:crypto";

const DEFAULT_ALLOWED_ORIGINS = [
  "https://portfolio.mostafakamshka.online",
  "https://mostafakamshka.online",
  "https://www.mostafakamshka.online",
];

export function getAllowedOrigins(): string[] {
  const envOrigins = (process.env.ALLOWED_ORIGINS || process.env.SITE_URL || "")
    .split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  if (envOrigins.length > 0) {
    return Array.from(new Set(envOrigins));
  }
  return DEFAULT_ALLOWED_ORIGINS;
}

export function resolveCorsOrigin(req: Request): string | null {
  const origin = req.headers.get("origin")?.trim().replace(/\/+$/, "");
  if (!origin) return null;

  const allowed = getAllowedOrigins();
  if (allowed.includes(origin)) {
    return origin;
  }

  // Allow localhost only when explicitly running in local/test mode
  if (
    process.env.ALLOW_LOCALHOST_CORS === "true" &&
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
  ) {
    return origin;
  }

  return null;
}

export function buildCorsHeaders(req: Request): Record<string, string> {
  const matchedOrigin = resolveCorsOrigin(req);
  const headers: Record<string, string> = {
    Vary: "Origin",
    "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store",
  };

  if (matchedOrigin) {
    headers["Access-Control-Allow-Origin"] = matchedOrigin;
  }

  return headers;
}

export function handleCorsPreflight(req: Request): Response | null {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") {
    if (origin && !resolveCorsOrigin(req)) {
      return jsonResponse(req, 403, { error: "Origin not allowed" });
    }
    return new Response(null, {
      status: 204,
      headers: buildCorsHeaders(req),
    });
  }

  if (origin && !resolveCorsOrigin(req)) {
    return jsonResponse(req, 403, { error: "Origin not allowed" });
  }

  return null;
}

export function jsonResponse(
  req: Request,
  status: number,
  body: unknown,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...buildCorsHeaders(req),
      ...extraHeaders,
    },
  });
}

export async function parseJsonBody<T = unknown>(
  req: Request,
  maxBytes = 64 * 1024
): Promise<{ ok: true; data: T } | { ok: false; status: number; error: string }> {
  const contentLength = Number(req.headers.get("content-length") || 0);
  if (contentLength > maxBytes) {
    return { ok: false, status: 413, error: "Request payload too large" };
  }

  try {
    const text = await req.text();
    if (Buffer.byteLength(text, "utf8") > maxBytes) {
      return { ok: false, status: 413, error: "Request payload too large" };
    }
    if (!text.trim()) {
      return { ok: false, status: 400, error: "Empty request body" };
    }
    const data = JSON.parse(text) as T;
    return { ok: true, data };
  } catch {
    return { ok: false, status: 400, error: "Invalid JSON body" };
  }
}

export function getClientIp(req: Request): string {
  const nfIp = req.headers.get("x-nf-client-connection-ip");
  if (nfIp) return nfIp.trim();
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return "unknown";
}

export function hashIp(ip: string): string {
  const salt = process.env.AUTH_SECRET || "studio-ip-salt";
  return crypto.createHmac("sha256", salt).update(ip).digest("hex").slice(0, 32);
}
