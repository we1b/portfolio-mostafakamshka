import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { getVerifiedAdminSession } from "@/lib/auth/admin-auth";
import { readCmsStore, registerUploadedMedia } from "@/lib/cms/local-store";
import type { CmsMediaCategory } from "@/types/cms";

const MAX_IMAGE_BYTES = 25 * 1024 * 1024; // 25 MB
const MAX_VIDEO_BYTES = 60 * 1024 * 1024; // 60 MB
const ALLOWED_IMAGE_FORMATS = new Set(["jpeg", "png", "webp", "avif"]);

function isValidVideoBuffer(buf: Buffer): "mp4" | "webm" | null {
  if (buf.length >= 12 && buf.subarray(4, 8).toString("ascii") === "ftyp") {
    return "mp4";
  }
  if (
    buf.length >= 4 &&
    buf[0] === 0x1a &&
    buf[1] === 0x45 &&
    buf[2] === 0xdf &&
    buf[3] === 0xa3
  ) {
    return "webm";
  }
  return null;
}

export async function POST(req: NextRequest) {
  const session = await getVerifiedAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart/form-data upload" },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No media file provided" }, { status: 400 });
  }

  const rawCategory = String(formData.get("category") || "general");
  const category: CmsMediaCategory = ["hero", "logo", "project", "general"].includes(
    rawCategory
  )
    ? (rawCategory as CmsMediaCategory)
    : "general";

  const altEn = String(formData.get("altEn") || "").trim().slice(0, 300);
  const altAr = String(formData.get("altAr") || "").trim().slice(0, 300);

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const cleanBase =
    path
      .parse(file.name)
      .name.toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "asset";
  const uniqueSuffix = crypto.randomBytes(4).toString("hex");
  const uploadDir = path.join(process.cwd(), "public", "media", "uploads");
  await fs.mkdir(uploadDir, { recursive: true });

  // Check if valid MP4/WebM video for Case Study video blocks
  const videoKind = isValidVideoBuffer(buffer);
  if (videoKind) {
    if (file.size <= 0 || file.size > MAX_VIDEO_BYTES) {
      return NextResponse.json(
        { error: "Video size must be under 60 MB." },
        { status: 400 }
      );
    }
    const outputFilename = `${cleanBase}-${uniqueSuffix}.${videoKind}`;
    const outputPath = path.join(uploadDir, outputFilename);
    await fs.writeFile(outputPath, buffer);

    const mediaItem = await registerUploadedMedia({
      filename: outputFilename,
      url: `/media/uploads/${outputFilename}`,
      mimeType: videoKind === "mp4" ? "video/mp4" : "video/webm",
      width: 1920,
      height: 1080,
      bytes: buffer.length,
      altEn: altEn || file.name,
      altAr: altAr || file.name,
      category,
    });

    const store = await readCmsStore();
    return NextResponse.json(
      { ok: true, media: mediaItem, store },
      { status: 201 }
    );
  }

  // Otherwise verify real raster image via Sharp
  if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
    return NextResponse.json(
      { error: "Image size must be between 1 byte and 25 MB." },
      { status: 400 }
    );
  }

  let metadata: sharp.Metadata;
  try {
    metadata = await sharp(buffer).metadata();
  } catch {
    return NextResponse.json(
      { error: "Uploaded file is not a valid image or MP4/WebM video." },
      { status: 400 }
    );
  }

  if (
    !metadata.format ||
    !ALLOWED_IMAGE_FORMATS.has(metadata.format) ||
    !metadata.width ||
    !metadata.height
  ) {
    return NextResponse.json(
      {
        error:
          "Unsupported format. Upload JPG, PNG, WebP, AVIF, MP4, or WebM.",
      },
      { status: 400 }
    );
  }

  const outputFilename = `${cleanBase}-${uniqueSuffix}.webp`;
  const maxWidth =
    category === "hero" ? 3840 : category === "logo" ? 1600 : 2560;
  const outputPath = path.join(uploadDir, outputFilename);

  const outputInfo = await sharp(buffer)
    .rotate()
    .resize({ width: maxWidth, withoutEnlargement: true })
    .webp({
      quality: category === "logo" ? 95 : 89,
      alphaQuality: 100,
      effort: 4,
    })
    .toFile(outputPath);

  const mediaItem = await registerUploadedMedia({
    filename: outputFilename,
    url: `/media/uploads/${outputFilename}`,
    mimeType: "image/webp",
    width: outputInfo.width,
    height: outputInfo.height,
    bytes: outputInfo.size,
    altEn: altEn || file.name,
    altAr: altAr || file.name,
    category,
  });

  const store = await readCmsStore();
  return NextResponse.json(
    { ok: true, media: mediaItem, store },
    { status: 201 }
  );
}
