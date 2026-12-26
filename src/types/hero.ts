export type HeroPoseCategory =
  | "FULL_BODY"
  | "STANDING"
  | "MEDIUM_PORTRAIT"
  | "CLOSE_UP"
  | "SEATED"
  | "CUSTOM";

export type HeroTransitionMode =
  | "CAMERA_ZOOM"
  | "CROSSFADE_ZOOM"
  | "EDITORIAL_WIPE";

export type TextAlignmentSide = "start" | "end" | "center";

export interface LocaleSceneComposition {
  /** Focal origin X percentage (0 - 100) for camera transform-origin / object-position */
  focalX: number;
  /** Focal origin Y percentage (0 - 100) for camera transform-origin / object-position */
  focalY: number;
  /** Horizontal camera translation percentage at scene end (-35 to +35) — avoids mirroring photos! */
  panXPercent: number;
  /** Vertical camera translation percentage at scene end (-35 to +35) */
  panYPercent: number;
  /** Mobile-specific focal Y percentage so portrait screens frame face/torso cleanly */
  mobileFocalY: number;
  /** Which side the editorial text column occupies in this language */
  textSide: TextAlignmentSide;
}

export interface HeroTextBeat {
  id: string;
  scrollStart: number; // 0.0 to 1.0
  scrollEnd: number;   // 0.0 to 1.0
  labelEn: string;
  labelAr: string;
  eyebrowEn: string;
  eyebrowAr: string;
  titleEn: string;
  titleAr: string;
  subtitleEn: string;
  subtitleAr: string;
}

export interface HeroSceneConfig {
  id: string;
  title: string;
  poseType: HeroPoseCategory;
  imageUrl: string;
  highResImageUrl?: string;
  mobileImageUrl?: string;
  blurDataURL?: string;
  altEn: string;
  altAr: string;
  enabled: boolean;
  isInitial?: boolean;
  sortOrder: number;
  /** Normalized scroll range [0..1] when multiple scenes are active */
  scrollStart: number;
  scrollEnd: number;
  /** Starting scale factor (e.g. 1.0) */
  zoomFrom: number;
  /** Target scale factor at end of scene (e.g. 2.95) */
  zoomTo: number;
  /** Smooth transition overlap ratio (0.08 - 0.35) */
  transitionDuration: number;
  /** Separate non-mirrored English LTR composition */
  compositionEn: LocaleSceneComposition;
  /** Separate non-mirrored Arabic RTL composition */
  compositionAr: LocaleSceneComposition;
}

export interface HeroFloatingCardItem {
  id: string;
  sourceType: "design" | "project" | "custom";
  sourceId?: string;
  imageUrl: string;
  titleEn: string;
  titleAr: string;
  subtitleEn?: string;
  subtitleAr?: string;
  href?: string;
  visible: boolean;
  sortOrder: number;
}

export interface HeroExperienceConfig {
  scrollDistanceVh: number;
  scrubSmoothness: number;
  transitionMode: HeroTransitionMode;
  showTelemetryHud: boolean;
  scenes: HeroSceneConfig[];
  textBeats: HeroTextBeat[];
  floatingCards?: HeroFloatingCardItem[];
}
