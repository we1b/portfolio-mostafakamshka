import localFont from "next/font/local";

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
 * APPROVED ARABIC DISPLAY: Palestine Typeface
 */
export const palestineArabic = localFont({
  src: [
    {
      path: "../assets/fonts/palestine/Palestine_Typeface_Regular.ttf",
      weight: "400",
      style: "normal",
    },
  ],
  variable: "--font-palestine-arabic",
  display: "swap",
});

/**
 * Google Fonts (Readex Pro, Noto Sans Arabic, Archivo, Syne, Instrument Serif)
 * are loaded via CSS @import in src/styles/globals.css so static builds on CI
 * do not fail on next/font/google network/parser errors.
 */
export const brandFontVariables = [
  lyonArabicDisplay.variable,
  palsamArabicCursive.variable,
  palestineArabic.variable,
].join(" ");
