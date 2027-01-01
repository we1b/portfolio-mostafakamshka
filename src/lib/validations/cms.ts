import { z } from "zod";

export const adminLoginSchema = z.object({
  email: z.string().trim().email("Enter a valid administrator email"),
  password: z.string().min(6, "Password is required"),
});

export const bilingualPairSchema = z.object({
  en: z.string().max(12000),
  ar: z.string().max(12000),
});

export const caseStudyBlockImageSchema = z.object({
  id: z.string().min(1),
  url: z.string().min(1).max(800),
  altEn: z.string().max(400).default(""),
  altAr: z.string().max(400).default(""),
  captionEn: z.string().max(600).optional(),
  captionAr: z.string().max(600).optional(),
});

export const projectBlockSchema = z.object({
  id: z.string().min(1),
  type: z.enum([
    "LARGE_IMAGE",
    "FULL_WIDTH_IMAGE",
    "IMAGE_GALLERY",
    "MULTI_IMAGE_ARRANGEMENT",
    "SIDE_BY_SIDE_IMAGES",
    "TEXT_SECTION",
    "HEADING_SUBHEADING",
    "VIDEO_EMBED",
    "IMAGE_AND_TEXT",
    "BACKGROUND_SECTION",
  ]),
  sortOrder: z.number().int().min(0),
  surfaceTheme: z.enum(["charcoal", "indigo", "white"]).default("charcoal"),
  spacing: z.enum(["seamless", "compact", "normal"]).default("normal"),
  mediaSide: z.enum(["start", "end"]).optional(),
  columns: z.union([z.literal(2), z.literal(3)]).optional(),
  eyebrowEn: z.string().max(240).optional(),
  eyebrowAr: z.string().max(240).optional(),
  headingEn: z.string().max(500).optional(),
  headingAr: z.string().max(500).optional(),
  subheadingEn: z.string().max(1000).optional(),
  subheadingAr: z.string().max(1000).optional(),
  bodyEn: z.string().max(16000).optional(),
  bodyAr: z.string().max(16000).optional(),
  videoUrl: z.string().max(800).optional(),
  videoPosterUrl: z.string().max(800).optional(),
  autoplayLoop: z.boolean().optional(),
  images: z.array(caseStudyBlockImageSchema).default([]),
});

export const projectInputSchema = z.object({
  slug: z.string().trim().min(1).max(180),
  status: z.enum(["DRAFT", "PUBLISHED"]),
  sortOrder: z.number().int().min(0).default(0),
  featured: z.boolean().default(false),
  inShowcase: z.boolean().default(true),
  showcaseOrder: z.number().int().min(0).default(0),
  showcaseImages: z.array(z.string().trim().max(800)).default([]),
  year: z.string().trim().min(2).max(30),
  categorySlug: z.string().trim().max(120).default("brand-identity"),
  categoryEn: z.string().trim().min(1).max(140),
  categoryAr: z.string().trim().min(1).max(140),
  clientEn: z.string().trim().max(200).default(""),
  clientAr: z.string().trim().max(200).default(""),
  industryEn: z.string().trim().max(200).default(""),
  industryAr: z.string().trim().max(200).default(""),
  titleEn: z
    .string()
    .trim()
    .min(1, "English project title is required")
    .max(240),
  titleAr: z
    .string()
    .trim()
    .min(1, "Arabic project title is required")
    .max(240),
  summaryEn: z.string().trim().max(2000).default(""),
  summaryAr: z.string().trim().max(2000).default(""),
  descriptionEn: z.string().trim().max(16000).default(""),
  descriptionAr: z.string().trim().max(16000).default(""),
  challengeEn: z.string().trim().max(12000).default(""),
  challengeAr: z.string().trim().max(12000).default(""),
  researchEn: z.string().trim().max(12000).default(""),
  researchAr: z.string().trim().max(12000).default(""),
  conceptEn: z.string().trim().max(12000).default(""),
  conceptAr: z.string().trim().max(12000).default(""),
  creativeDirectionEn: z.string().trim().max(12000).default(""),
  creativeDirectionAr: z.string().trim().max(12000).default(""),
  artDirectionEn: z.string().trim().max(12000).default(""),
  artDirectionAr: z.string().trim().max(12000).default(""),
  executionEn: z.string().trim().max(12000).default(""),
  executionAr: z.string().trim().max(12000).default(""),
  resultsEn: z.string().trim().max(12000).default(""),
  resultsAr: z.string().trim().max(12000).default(""),
  servicesEn: z.array(z.string().trim().max(160)).default([]),
  servicesAr: z.array(z.string().trim().max(160)).default([]),
  coverImageUrl: z.string().trim().max(800).default(""),
  coverFocalX: z.number().min(0).max(100).optional(),
  coverFocalY: z.number().min(0).max(100).optional(),
  blocks: z.array(projectBlockSchema).default([]),
  seoTitleEn: z.string().trim().max(200).default(""),
  seoTitleAr: z.string().trim().max(200).default(""),
  seoDescEn: z.string().trim().max(400).default(""),
  seoDescAr: z.string().trim().max(400).default(""),
  ogImageUrl: z.string().trim().max(800).optional(),
});

export const localeCompositionSchema = z.object({
  focalX: z.number().min(0).max(100),
  focalY: z.number().min(0).max(100),
  panXPercent: z.number().min(-45).max(45),
  panYPercent: z.number().min(-45).max(45),
  mobileFocalY: z.number().min(0).max(100),
  textSide: z.enum(["start", "end", "center"]),
});

export const heroSceneSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1).max(200),
  poseType: z.enum([
    "FULL_BODY",
    "STANDING",
    "MEDIUM_PORTRAIT",
    "CLOSE_UP",
    "SEATED",
    "CUSTOM",
  ]),
  imageUrl: z.string().min(1),
  highResImageUrl: z.string().optional(),
  mobileImageUrl: z.string().optional(),
  blurDataURL: z.string().optional(),
  altEn: z.string().max(400),
  altAr: z.string().max(400),
  enabled: z.boolean(),
  isInitial: z.boolean().optional(),
  sortOrder: z.number().int().min(0),
  scrollStart: z.number().min(0).max(1),
  scrollEnd: z.number().min(0).max(1),
  zoomFrom: z.number().min(0.8).max(3.5),
  zoomTo: z.number().min(1.0).max(4.0),
  transitionDuration: z.number().min(0.05).max(0.6),
  compositionEn: localeCompositionSchema,
  compositionAr: localeCompositionSchema,
});

export const heroConfigUpdateSchema = z.object({
  scrollDistanceVh: z.number().min(150).max(600),
  scrubSmoothness: z.number().min(0.1).max(2.5),
  transitionMode: z.enum(["CAMERA_ZOOM", "CROSSFADE_ZOOM", "EDITORIAL_WIPE"]),
  showTelemetryHud: z.boolean().default(false),
  scenes: z.array(heroSceneSchema).min(1),
});

export const categorySchema = z.object({
  id: z.string().min(1),
  slug: z.string().trim().min(1).max(120),
  nameEn: z.string().trim().min(1).max(140),
  nameAr: z.string().trim().min(1).max(140),
  visible: z.boolean().default(true),
  sortOrder: z.number().int().min(0).default(0),
});
