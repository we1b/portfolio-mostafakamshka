import type { HeroExperienceConfig, HeroFloatingCardItem } from "./hero";
import type { AutoReplyConfig } from "@/lib/email/service-templates";

export type ProjectPublishStatus = "DRAFT" | "PUBLISHED";

export type EnglishDisplayFontOption =
  | "syne"
  | "clash"
  | "instrument"
  | "archivo";

export interface BilingualPair {
  en: string;
  ar: string;
}

export type CaseStudyBlockType =
  | "LARGE_IMAGE"
  | "FULL_WIDTH_IMAGE"
  | "IMAGE_GALLERY"
  | "MULTI_IMAGE_ARRANGEMENT"
  | "SIDE_BY_SIDE_IMAGES"
  | "TEXT_SECTION"
  | "HEADING_SUBHEADING"
  | "VIDEO_EMBED"
  | "IMAGE_AND_TEXT"
  | "BACKGROUND_SECTION";

export type BlockSurfaceTheme = "charcoal" | "indigo" | "white";
export type BlockSpacingMode = "seamless" | "compact" | "normal";

export interface CaseStudyBlockImage {
  id: string;
  url: string;
  altEn: string;
  altAr: string;
  captionEn?: string;
  captionAr?: string;
}

export interface CmsProjectBlock {
  id: string;
  type: CaseStudyBlockType;
  sortOrder: number;
  surfaceTheme: BlockSurfaceTheme;
  spacing: BlockSpacingMode;
  mediaSide?: "start" | "end";
  columns?: 2 | 3;
  eyebrowEn?: string;
  eyebrowAr?: string;
  headingEn?: string;
  headingAr?: string;
  subheadingEn?: string;
  subheadingAr?: string;
  bodyEn?: string;
  bodyAr?: string;
  videoUrl?: string;
  videoPosterUrl?: string;
  autoplayLoop?: boolean;
  images: CaseStudyBlockImage[];
}

export interface CmsProject {
  id: string;
  slug: string;
  status: ProjectPublishStatus;
  sortOrder: number;
  featured: boolean;
  inShowcase: boolean;
  showcaseOrder: number;
  showcaseImages: string[];
  year: string;
  categorySlug: string;
  categoryEn: string;
  categoryAr: string;
  clientEn: string;
  clientAr: string;
  industryEn: string;
  industryAr: string;
  titleEn: string;
  titleAr: string;
  summaryEn: string;
  summaryAr: string;
  descriptionEn: string;
  descriptionAr: string;
  challengeEn: string;
  challengeAr: string;
  researchEn: string;
  researchAr: string;
  conceptEn: string;
  conceptAr: string;
  creativeDirectionEn: string;
  creativeDirectionAr: string;
  artDirectionEn: string;
  artDirectionAr: string;
  executionEn: string;
  executionAr: string;
  resultsEn: string;
  resultsAr: string;
  servicesEn: string[];
  servicesAr: string[];
  coverImageUrl: string;
  coverFocalX?: number;
  coverFocalY?: number;
  behanceUrl?: string;
  blocks: CmsProjectBlock[];
  seoTitleEn: string;
  seoTitleAr: string;
  seoDescEn: string;
  seoDescAr: string;
  ogImageUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CmsSocialLink {
  id: string;
  platform: string;
  labelEn: string;
  labelAr: string;
  url: string;
  enabled: boolean;
}

export interface CmsNavItem {
  id: string;
  href: string;
  labelEn: string;
  labelAr: string;
  visible: boolean;
}

export interface CmsGlobalSettings {
  studioNameEn: string;
  studioNameAr: string;
  brandTagEn: string;
  brandTagAr: string;
  positioningEn: string;
  positioningAr: string;
  philosophyEn: string;
  philosophyAr: string;
  englishDisplayFont: EnglishDisplayFontOption;
  primaryLogoUrl: string;
  lightLogoUrl?: string;
  darkLogoUrl?: string;
  headerLogoHeightPx?: number;
  monogramLogoUrl: string;
  faviconUrl: string;
  defaultOgImageUrl: string;
  defaultSeoTitleEn: string;
  defaultSeoTitleAr: string;
  defaultSeoDescEn: string;
  defaultSeoDescAr: string;
  headerCtaLabelEn: string;
  headerCtaLabelAr: string;
  headerCtaHref: string;
  navItems: CmsNavItem[];
  footerRightsEn: string;
  footerRightsAr: string;
  socialLinks: CmsSocialLink[];
}

export interface CmsHomePageContent {
  hero: {
    positioningTag: BilingualPair;
    scrollCue: BilingualPair;
    act1Label: BilingualPair;
    act1Eyebrow: BilingualPair;
    act1Title: BilingualPair;
    act1Subtitle: BilingualPair;
    act2Label: BilingualPair;
    act2Eyebrow: BilingualPair;
    act2Title: BilingualPair;
    act2Subtitle: BilingualPair;
    act3Label: BilingualPair;
    act3Eyebrow: BilingualPair;
    act3Title: BilingualPair;
    act3Subtitle: BilingualPair;
    ctaPrimaryLabel: BilingualPair;
    ctaPrimaryHref: string;
    ctaSecondaryLabel: BilingualPair;
    ctaSecondaryHref: string;
  };
  intro: {
    label: BilingualPair;
    heading: BilingualPair;
    body: BilingualPair;
    philosophyCallout: BilingualPair;
  };
  showcase: {
    enabled: boolean;
    label: BilingualPair;
    heading: BilingualPair;
    subheading: BilingualPair;
    viewAllLabel: BilingualPair;
    viewProjectLabel: BilingualPair;
  };
  capabilities: {
    label: BilingualPair;
    heading: BilingualPair;
    note: BilingualPair;
    items: Array<{
      id: string;
      title: BilingualPair;
      description: BilingualPair;
    }>;
  };
  methodologyPreview: {
    label: BilingualPair;
    heading: BilingualPair;
    ctaLabel: BilingualPair;
  };
  contactBanner: {
    label: BilingualPair;
    heading: BilingualPair;
    subtitle: BilingualPair;
    ctaLabel: BilingualPair;
    ctaHref: string;
  };
}

export interface CmsWorkCoverflowAnimationConfig {
  flipSpeedMs: number;
  scrollDistanceVh: number;
  pauseCooldownMs: number;
}

export interface CmsWorkHeaderVisualConfig {
  imageUrl: string;
  highResImageUrl?: string;
  mobileImageUrl?: string;
  blurDataURL?: string;
  altEn: string;
  altAr: string;
  focalX: number;
  focalY: number;
  mobileFocalY: number;
  floatingCards: HeroFloatingCardItem[];
  coverflowAnimation?: CmsWorkCoverflowAnimationConfig;
}

export interface CmsWorkPageContent {
  eyebrow: BilingualPair;
  heading: BilingualPair;
  description: BilingualPair;
  allFilterLabel: BilingualPair;
  showCategoryFilters: boolean;
  showInteractiveShowcase: boolean;
  emptyStateHeading: BilingualPair;
  emptyStateBody: BilingualPair;
  headerVisual?: CmsWorkHeaderVisualConfig;
}

export interface CmsAboutPageContent {
  eyebrow: BilingualPair;
  heading: BilingualPair;
  lead: BilingualPair;
  biography: BilingualPair;
  philosophyQuote: BilingualPair;
  portraitImageUrl: string;
  portraitAlt: BilingualPair;
  highlights: Array<{
    id: string;
    label: BilingualPair;
    value: BilingualPair;
  }>;
  visualSections: Array<{
    id: string;
    title: BilingualPair;
    body: BilingualPair;
    imageUrl: string;
    imageAlt: BilingualPair;
  }>;
}

export interface CmsMethodologyStage {
  id: string;
  numberLabelEn: string;
  numberLabelAr: string;
  title: BilingualPair;
  description: BilingualPair;
  deliverableNote: BilingualPair;
  imageUrl: string;
  sortOrder: number;
}

export interface CmsMethodologyPageContent {
  eyebrow: BilingualPair;
  heading: BilingualPair;
  introduction: BilingualPair;
  philosophyCallout: BilingualPair;
  stages: CmsMethodologyStage[];
}

export interface CmsContactPageContent {
  eyebrow: BilingualPair;
  heading: BilingualPair;
  description: BilingualPair;
  email: string;
  phoneOrWhatsapp: string;
  location: BilingualPair;
  availabilityBadge: BilingualPair;
  primaryCtaLabel: BilingualPair;
  directChannelsHeading: BilingualPair;
  socialHeading: BilingualPair;
}

export interface CmsWebsitePages {
  home: CmsHomePageContent;
  work: CmsWorkPageContent;
  about: CmsAboutPageContent;
  methodology: CmsMethodologyPageContent;
  contact: CmsContactPageContent;
}

export interface CmsCategory {
  id: string;
  slug: string;
  nameEn: string;
  nameAr: string;
  coverImageUrl?: string;
  folderColor?: CmsFolderColor;
  visible: boolean;
  sortOrder: number;
}

export type CmsMediaCategory = "hero" | "logo" | "project" | "general";

export interface CmsMediaItem {
  id: string;
  filename: string;
  url: string;
  mimeType: string;
  width: number;
  height: number;
  bytes: number;
  altEn: string;
  altAr: string;
  category: CmsMediaCategory;
  isSystemAsset?: boolean;
  createdAt: string;
}

export interface CmsActivityEntry {
  id: string;
  action: string;
  detail: string;
  createdAt: string;
}

export interface CmsBlockedTimeSlot {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm in Africa/Cairo (e.g. "20:00", "20:30", "21:00", "21:30")
}

export type CmsWeekdayKey = "0" | "1" | "2" | "3" | "4" | "5" | "6";

export interface CmsWeeklyDayRule {
  enabled: boolean;
  start: string; // "HH:mm" (e.g. "00:00")
  end: string;   // "HH:mm" (e.g. "24:00")
}

export interface CmsDateException {
  id: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD (same as startDate for single day)
  mode: "CLOSED" | "OPEN_CUSTOM";
  startTime?: string; // "HH:mm" when mode === "OPEN_CUSTOM"
  endTime?: string;   // "HH:mm" when mode === "OPEN_CUSTOM"
  label?: string;
}

export interface CmsGoogleFormConfig {
  formResponseUrl: string;
  entryFullName: string;
  entryWhatsapp: string;
  entryServiceType: string;
  entryBudget: string;
  entryDayAndTime: string;
  entryDescription: string;
  entryClientEmail: string;
  entrySiteLanguage: string;
}

export interface CmsBookingConfig {
  studioEmail?: string;
  bookingClosed: boolean;
  slotDurationMinutes?: 30 | 60;
  weeklySchedule?: Record<CmsWeekdayKey, CmsWeeklyDayRule>;
  dateExceptions?: CmsDateException[];
  blockedDates: string[]; // YYYY-MM-DD
  blockedTimeSlots: CmsBlockedTimeSlot[];
  googleForm?: CmsGoogleFormConfig;
}

export interface CmsDesignItem {
  id: string;
  imageUrl: string;
  titleEn: string;
  titleAr: string;
  categoryEn: string;
  categoryAr: string;
  visible: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface CmsStackedCardItem {
  id: string;
  imageUrl: string;
  titleEn: string;
  titleAr: string;
  subtitleEn: string;
  subtitleAr: string;
  href: string;
  visible: boolean;
  sortOrder: number;
}

export interface CmsMentorItem {
  id: string;
  imageUrl: string;
  nameEn: string;
  nameAr: string;
  lessonEn: string;
  lessonAr: string;
  visible: boolean;
  sortOrder: number;
}

export interface CmsShowcaseMotionConfig {
  posterCycleMs: number;
  posterFanDurationMs: number;
  servicesHoverMs: number;
}

export interface CmsInteractionConfig {
  enabled: boolean;
  provider?: "firebase" | "apps-script";
  endpointUrl: string;
  firebaseProjectId?: string;
  firebaseApiKey?: string;
  botProtectionEnabled: boolean;
  cooldownSeconds: number;
}

export type CmsFolderColor =
  | "orange"
  | "sky"
  | "electric"
  | "indigo"
  | "sunset"
  | "charcoal";

export interface CmsCaseStudyEntry {
  id: string;
  titleEn: string;
  titleAr: string;
  categoryEn: string;
  categoryAr: string;
  coverImageUrl: string;
  folderColor?: CmsFolderColor;
  problemEn: string;
  problemAr: string;
  thinkingEn: string;
  thinkingAr: string;
  solutionEn: string;
  solutionAr: string;
  resultEn: string;
  resultAr: string;
  projectSlug?: string;
  visible: boolean;
  sortOrder: number;
}

export interface CmsStoreData {
  schemaVersion: number;
  updatedAt: string;
  globalSettings: CmsGlobalSettings;
  bookingConfig?: CmsBookingConfig;
  autoReplyConfig?: AutoReplyConfig;
  showcaseMotion?: CmsShowcaseMotionConfig;
  interactionConfig?: CmsInteractionConfig;
  designs?: CmsDesignItem[];
  stackedCards?: CmsStackedCardItem[];
  mentors?: CmsMentorItem[];
  caseStudies?: CmsCaseStudyEntry[];
  pages: CmsWebsitePages;
  heroConfig: HeroExperienceConfig;
  categories: CmsCategory[];
  projects: CmsProject[];
  media: CmsMediaItem[];
  activity: CmsActivityEntry[];
}

export interface SystemIntegrationStatus {
  localStoreActive: boolean;
  localStorePath: string;
  localUploadsActive: boolean;
  postgresConfigured: boolean;
  cloudStorageConfigured: boolean;
  publicSiteBoundToCms: boolean;
}
