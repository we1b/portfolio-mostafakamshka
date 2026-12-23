import { NextRequest, NextResponse } from "next/server";
import { getVerifiedAdminSession } from "@/lib/auth/admin-auth";
import {
  createCmsProject,
  readCmsStore,
  reorderCmsProjects,
} from "@/lib/cms/local-store";
import { projectInputSchema } from "@/lib/validations/cms";

export async function POST(req: NextRequest) {
  const session = await getVerifiedAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = projectInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid project fields" },
      { status: 400 }
    );
  }

  const created = await createCmsProject(parsed.data);
  const store = await readCmsStore();

  return NextResponse.json(
    { ok: true, project: created, store },
    { status: 201 }
  );
}

export async function PUT(req: NextRequest) {
  const session = await getVerifiedAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { orderedIds?: string[]; mode?: "portfolio" | "showcase" };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  if (!Array.isArray(body.orderedIds)) {
    return NextResponse.json(
      { error: "orderedIds array is required" },
      { status: 400 }
    );
  }

  await reorderCmsProjects(body.orderedIds, body.mode || "portfolio");
  const store = await readCmsStore();
  return NextResponse.json({ ok: true, store });
}
