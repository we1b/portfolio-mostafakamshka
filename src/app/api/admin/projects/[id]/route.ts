import { NextRequest, NextResponse } from "next/server";
import { getVerifiedAdminSession } from "@/lib/auth/admin-auth";
import {
  deleteCmsProject,
  duplicateCmsProject,
  readCmsStore,
  updateCmsProject,
} from "@/lib/cms/local-store";
import { projectInputSchema } from "@/lib/validations/cms";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getVerifiedAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = (await req.json().catch(() => ({}))) as { action?: string };

  if (body.action === "duplicate") {
    const copy = await duplicateCmsProject(id);
    if (!copy) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }
    const store = await readCmsStore();
    return NextResponse.json({ ok: true, project: copy, store }, { status: 201 });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getVerifiedAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = projectInputSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid project update" },
      { status: 400 }
    );
  }

  const updated = await updateCmsProject(id, parsed.data);
  if (!updated) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  const store = await readCmsStore();
  return NextResponse.json({ ok: true, project: updated, store });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getVerifiedAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const deleted = await deleteCmsProject(id);
  if (!deleted) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  const store = await readCmsStore();
  return NextResponse.json({ ok: true, store });
}
