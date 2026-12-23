import fs from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { getVerifiedAdminSession } from "@/lib/auth/admin-auth";
import {
  appendActivity,
  readCmsStore,
  writeCmsStore,
} from "@/lib/cms/local-store";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getVerifiedAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = (await req.json().catch(() => ({}))) as {
    altEn?: string;
    altAr?: string;
  };

  const store = await readCmsStore();
  const idx = store.media.findIndex((m) => m.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: "Media item not found" }, { status: 404 });
  }

  store.media[idx] = {
    ...store.media[idx],
    altEn:
      typeof body.altEn === "string"
        ? body.altEn.trim().slice(0, 300)
        : store.media[idx].altEn,
    altAr:
      typeof body.altAr === "string"
        ? body.altAr.trim().slice(0, 300)
        : store.media[idx].altAr,
  };

  store.activity = appendActivity(
    store,
    "Media Alt Text Updated",
    store.media[idx].filename
  );
  await writeCmsStore(store);

  return NextResponse.json({ ok: true, store });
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
  const store = await readCmsStore();
  const item = store.media.find((m) => m.id === id);

  if (!item) {
    return NextResponse.json({ error: "Media item not found" }, { status: 404 });
  }

  if (item.isSystemAsset) {
    return NextResponse.json(
      { error: "Protected system hero asset cannot be deleted." },
      { status: 400 }
    );
  }

  if (item.url.startsWith("/media/uploads/")) {
    const safeFilename = path.basename(item.url);
    const diskPath = path.join(
      process.cwd(),
      "public",
      "media",
      "uploads",
      safeFilename
    );
    await fs.unlink(diskPath).catch(() => undefined);
  }

  store.media = store.media.filter((m) => m.id !== id);
  store.activity = appendActivity(store, "Media Deleted", item.filename);
  await writeCmsStore(store);

  return NextResponse.json({ ok: true, store });
}
