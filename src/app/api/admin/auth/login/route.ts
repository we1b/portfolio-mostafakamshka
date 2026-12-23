import { NextRequest, NextResponse } from "next/server";
import { adminLoginSchema } from "@/lib/validations/cms";
import {
  checkLoginRateLimit,
  clearLoginFailures,
  createAdminSession,
  isAdminEnvConfigured,
  recordLoginFailure,
  verifyAdminCredentials,
} from "@/lib/auth/admin-auth";

export async function POST(req: NextRequest) {
  if (!isAdminEnvConfigured()) {
    return NextResponse.json(
      {
        error:
          "Server admin environment variables (AUTH_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD_SALT, ADMIN_PASSWORD_HASH) are not configured in .env.",
      },
      { status: 503 }
    );
  }

  const clientIp =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const limit = checkLoginRateLimit(clientIp);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Too many failed sign-in attempts. Try again in ${Math.ceil(
          limit.retryAfterSeconds / 60
        )} minutes.`,
      },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = adminLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid credentials format" },
      { status: 400 }
    );
  }

  const isValid = verifyAdminCredentials(
    parsed.data.email,
    parsed.data.password
  );

  if (!isValid) {
    recordLoginFailure(clientIp);
    return NextResponse.json(
      { error: "Invalid administrator email or password." },
      { status: 401 }
    );
  }

  clearLoginFailures(clientIp);
  await createAdminSession(parsed.data.email);

  return NextResponse.json({ ok: true });
}
