import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { brandFontVariables } from "@/lib/fonts";
import { readCmsStore } from "@/lib/cms/local-store";
import { SmoothScrollProvider } from "@/components/motion/SmoothScrollProvider";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { GoogleAnalytics } from "@/components/analytics/GoogleAnalytics";
import "@/styles/globals.css";

const GA_MEASUREMENT_ID =
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "G-6QSW247VF5";
const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://portfolio.mostafakamshka.online";

export const dynamic = "force-static";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const validLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;
  const isRtl = validLocale === "ar";
  const store = await readCmsStore();
  const gs = store.globalSettings;

  const baseUrl = SITE_URL;

  const siteName = isRtl ? gs.studioNameAr : gs.studioNameEn;
  const defaultTitle = isRtl ? gs.defaultSeoTitleAr : gs.defaultSeoTitleEn;
  const defaultDescription = isRtl ? gs.defaultSeoDescAr : gs.defaultSeoDescEn;

  return {
    metadataBase: new URL(baseUrl),
    title: {
      default: defaultTitle,
      template: `%s | ${siteName}`,
    },
    description: defaultDescription,
    icons: gs.faviconUrl
      ? {
          icon: gs.faviconUrl,
          shortcut: gs.faviconUrl,
          apple: gs.faviconUrl,
        }
      : undefined,
    verification: {
      google: "QTcvasnMi-twPndCniYLq_2KSNBYBJFqjbVFV8rrbA8",
    },
    alternates: {
      canonical: validLocale === "en" ? "/en/" : "/ar/",
      languages: {
        en: "/en/",
        ar: "/ar/",
        "x-default": "/en/",
      },
    },
    openGraph: {
      title: defaultTitle,
      description: defaultDescription,
      siteName,
      locale: validLocale === "ar" ? "ar_EG" : "en_US",
      type: "website",
      images: gs.defaultOgImageUrl ? [{ url: gs.defaultOgImageUrl }] : undefined,
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();
  const store = await readCmsStore();
  const dir = locale === "ar" ? "rtl" : "ltr";

  return (
    <html
      lang={locale}
      dir={dir}
      data-en-display={store.globalSettings.englishDisplayFont || "syne"}
      className={brandFontVariables}
      suppressHydrationWarning
    >
      <body className="public-site-cursor min-h-screen bg-brand-charcoal text-brand-white antialiased selection:bg-brand-orange selection:text-brand-white">
        <GoogleAnalytics measurementId={GA_MEASUREMENT_ID} />
        <NextIntlClientProvider locale={locale} messages={messages}>
          <SmoothScrollProvider>
            <SiteHeader globalSettings={store.globalSettings} />
            <main id="main-content" className="relative">
              {children}
            </main>
            <SiteFooter globalSettings={store.globalSettings} />
          </SmoothScrollProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
