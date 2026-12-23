import localFont from "next/font/local";
import {
  Archivo,
  Instrument_Serif,
  Noto_Sans_Arabic,
  Readex_Pro,
  Syne,
} from "next/font/google";

/**
 * APPROVED ARABIC DISPLAY: Lyon Arabic Display (Self-hosted from brand library)
 */
export const lyonArabicDisplay = localFont({
  src: [
    {
      path: "../assets/fonts/lyon/Lyon-Arabic-Display-Light.ttf",
      weight: "300",
      style: "normal",
    },
    {
      path: "../assets/fonts/lyon/Lyon-Arabic-Display-Regular.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../assets/fonts/lyon/Lyon-Arabic-Display-Medium.ttf",
      weight: "500",
      style: "normal",
    },
    {
      path: "../assets/fonts/lyon/Lyon-Arabic-Display-Bold.ttf",
      weight: "700",
      style: "normal",
    },
    {
      path: "../assets/fonts/lyon/Lyon-Arabic-Display-Black.ttf",
      weight: "900",
      style: "normal",
    },
  ],
  variable: "--font-lyon-arabic",
  display: "swap",
});

/**
 * APPROVED ARABIC DISPLAY ACCENT: Palsam Arabic Medium Cursive
 */
export const palsamArabicCursive = localFont({
  src: [
    {
      path: "../assets/fonts/palsam/Palsam-Arabic-Medium-Cursive.ttf",
      weight: "500",
      style: "normal",
    },
  ],
  variable: "--font-palsam-arabic",
  display: "swap",
});

/**
 * APPROVED ARABIC BODY & UI: Readex Pro + Noto Sans Arabic
 */
export const readexPro = Readex_Pro({
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-readex-pro",
  display: "swap",
});

export const notoSansArabic = Noto_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-arabic",
  display: "swap",
});

/**
 * APPROVED ENGLISH BODY & UI: Archivo (Regular 400, Medium 500, SemiBold 600, Bold 700 + 800 for Display review)
 */
export const archivo = Archivo({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-archivo",
  display: "swap",
});

/**
 * ENGLISH DISPLAY REVIEW CANDIDATES (Phase 2 Interactive Evaluation — Not silently finalized)
 */
export const synePreview = Syne({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-preview-syne",
  display: "swap",
});

export const instrumentSerifPreview = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-preview-instrument",
  display: "swap",
});

export const brandFontVariables = [
  lyonArabicDisplay.variable,
  palsamArabicCursive.variable,
  readexPro.variable,
  notoSansArabic.variable,
  archivo.variable,
  synePreview.variable,
  instrumentSerifPreview.variable,
].join(" ");
