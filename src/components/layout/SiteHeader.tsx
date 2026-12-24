"use client";

import { useEffect, useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Globe, Menu, X } from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { Magnetic } from "@/components/motion/Magnetic";
import { cn } from "@/lib/utils";
import type { CmsGlobalSettings } from "@/types/cms";

interface SiteHeaderProps {
  globalSettings?: CmsGlobalSettings;
}

export function SiteHeader({ globalSettings }: SiteHeaderProps) {
  const t = useTranslations("Nav");
  const locale = useLocale();
  const isRtl = locale === "ar";
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname, locale]);

  const navItems = globalSettings?.navItems?.length
    ? globalSettings.navItems
        .filter((item) => item.visible)
        .map((item) => ({
          href: item.href,
          label: isRtl ? item.labelAr : item.labelEn,
        }))
    : [
        { href: "/", label: t("home") },
        { href: "/work", label: t("work") },
        { href: "/about", label: t("about") },
        { href: "/methodology", label: t("methodology") },
        { href: "/contact", label: t("contact") },
      ];

  const studioTitle = globalSettings
    ? isRtl
      ? globalSettings.studioNameAr
      : globalSettings.studioNameEn
    : t("brandName");

  const brandTag = globalSettings
    ? isRtl
      ? globalSettings.brandTagAr
      : globalSettings.brandTagEn
    : t("brandTag");

  const headerCtaLabel = globalSettings
    ? isRtl
      ? globalSettings.headerCtaLabelAr
      : globalSettings.headerCtaLabelEn
    : t("startConversation");

  const headerCtaHref = globalSettings?.headerCtaHref || "/contact";

  const switchLanguage = () => {
    const nextLocale = locale === "en" ? "ar" : "en";
    startTransition(() => {
      router.replace(pathname, { locale: nextLocale, scroll: false });
    });
  };

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-40 transition-all duration-300",
        scrolled
          ? "border-b border-brand-white/12 bg-brand-charcoal/85 py-3.5 backdrop-blur-xl"
          : "bg-transparent py-5"
      )}
    >
      <div className="mx-auto flex max-w-[1440px] items-center justify-between px-6 sm:px-10 lg:px-16">
        {/* Studio Brand Identity Mark (Supports uploaded Primary Logo / Monogram from CMS) */}
        <Link
          href="/"
          className="group inline-flex items-center gap-3 text-brand-white"
        >
          {globalSettings?.lightLogoUrl || globalSettings?.primaryLogoUrl ? (
            <img
              src={globalSettings.lightLogoUrl || globalSettings.primaryLogoUrl}
              alt={studioTitle}
              style={{ height: `${globalSettings.headerLogoHeightPx || 36}px` }}
              className="w-auto max-w-[200px] object-contain"
            />
          ) : (
            <>
              {globalSettings?.monogramLogoUrl ? (
                <img
                  src={globalSettings.monogramLogoUrl}
                  alt={studioTitle}
                  className="h-9 w-9 rounded-full object-contain"
                />
              ) : (
                <span className="flex h-9 w-9 items-center justify-center rounded-full border border-brand-electric/50 bg-brand-indigo text-xs font-bold tracking-tighter text-brand-white transition-colors group-hover:border-brand-orange group-hover:bg-brand-orange">
                  MK
                </span>
              )}
              <div className="flex flex-col">
                <span className="font-display-active text-sm font-bold tracking-tight text-brand-white sm:text-base">
                  {studioTitle}
                </span>
                {brandTag && (
                  <span className="text-[10px] font-semibold tracking-widest text-brand-sky uppercase">
                    {brandTag}
                  </span>
                )}
              </div>
            </>
          )}
        </Link>

        {/* Desktop Primary Navigation */}
        <nav
          aria-label={isRtl ? "التنقل الرئيسي" : "Primary Navigation"}
          className="hidden items-center gap-1 rounded-full border border-brand-white/12 bg-brand-charcoal/65 px-2 py-1.5 backdrop-blur-md lg:flex"
        >
          {navItems.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-full px-4 py-1.5 text-xs font-semibold transition-colors",
                  isActive
                    ? "bg-brand-indigo text-brand-white"
                    : "text-brand-white/75 hover:text-brand-white"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Language Switcher + CTA */}
        <div className="flex items-center gap-2.5">
          <Magnetic strength={0.2}>
            <button
              type="button"
              onClick={switchLanguage}
              disabled={isPending}
              aria-label={t("switchLangAria")}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border border-brand-white/20 bg-brand-charcoal/70 px-3.5 py-2 text-xs font-semibold text-brand-white backdrop-blur-md transition-colors hover:border-brand-electric hover:text-brand-sky",
                isPending && "opacity-60"
              )}
            >
              <Globe className="h-3.5 w-3.5 text-brand-electric" />
              <span>{t("switchLangLabel")}</span>
            </button>
          </Magnetic>

          <div className="hidden sm:block">
            <Magnetic strength={0.22}>
              <Link
                href={headerCtaHref}
                className="inline-flex items-center rounded-full bg-brand-electric px-4 py-2 text-xs font-semibold text-brand-white transition-colors hover:bg-brand-orange"
              >
                {headerCtaLabel}
              </Link>
            </Magnetic>
          </div>

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? t("menuClose") : t("menuOpen")}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-brand-white/20 bg-brand-charcoal/80 text-brand-white lg:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Editorial Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-brand-white/15 bg-brand-charcoal/98 px-6 py-8 backdrop-blur-2xl lg:hidden">
          <nav className="flex flex-col gap-3">
            {navItems.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "font-display-active rounded-xl px-4 py-3 text-2xl font-bold transition-colors",
                    isActive
                      ? "bg-brand-indigo text-brand-white"
                      : "text-brand-white/80 hover:bg-brand-white/5 hover:text-brand-white"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-6 border-t border-brand-white/15 pt-6">
            <Link
              href={headerCtaHref}
              className="flex w-full items-center justify-center rounded-full bg-brand-orange py-3.5 text-sm font-semibold text-brand-white"
            >
              {headerCtaLabel}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
