import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const SOURCE_IMAGE = path.join(ROOT, "Photo web", "Home.jpg");
const OUTPUT_DIR = path.join(ROOT, "public", "media", "hero");
const MANIFEST_PATH = path.join(ROOT, "src", "data", "hero-assets.json");

const TIERS = [
  { suffix: "828w", width: 828, quality: 84 },
  { suffix: "1280w", width: 1280, quality: 86 },
  { suffix: "1920w", width: 1920, quality: 88 },
  { suffix: "2560w", width: 2560, quality: 90 },
  { suffix: "3840w", width: 3840, quality: 91 },
];

async function main() {
  await fs.mkdir(OUTPUT_DIR, { recursive: true });
  await fs.mkdir(path.dirname(MANIFEST_PATH), { recursive: true });

  const meta = await sharp(SOURCE_IMAGE).metadata();
  console.log(
    `[prepare-hero-assets] Source verified (read-only): ${meta.width}x${meta.height} (${meta.format})`
  );

  // Generate compact blurred placeholder for instant LCP paint
  const blurBuffer = await sharp(SOURCE_IMAGE)
    .resize(32, 18, { fit: "cover" })
    .webp({ quality: 55 })
    .toBuffer();
  const blurDataURL = `data:image/webp;base64,${blurBuffer.toString("base64")}`;

  const variants = {};

  for (const tier of TIERS) {
    const webpFilename = `home-hero-${tier.suffix}.webp`;
    const webpPath = path.join(OUTPUT_DIR, webpFilename);

    const info = await sharp(SOURCE_IMAGE)
      .resize({ width: tier.width, withoutEnlargement: true })
      .webp({ quality: tier.quality, effort: 5 })
      .toFile(webpPath);

    variants[tier.suffix] = {
      url: `/media/hero/${webpFilename}`,
      width: info.width,
      height: info.height,
      bytes: info.size,
    };

    console.log(
      `  -> Generated ${webpFilename}: ${info.width}x${info.height} (${Math.round(
        info.size / 1024
      )} KB)`
    );
  }

  const manifest = {
    generatedAt: new Date().toISOString(),
    sourceWidth: meta.width,
    sourceHeight: meta.height,
    aspectRatio: "16/9",
    blurDataURL,
    defaultUrl: variants["1920w"].url,
    ultraUrl: variants["3840w"].url,
    mobileUrl: variants["1280w"].url,
    variants,
  };

  await fs.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2), "utf8");
  console.log(`[prepare-hero-assets] Wrote manifest to ${MANIFEST_PATH}`);
}

main().catch((err) => {
  console.error("[prepare-hero-assets] Failed:", err);
  process.exit(1);
});
