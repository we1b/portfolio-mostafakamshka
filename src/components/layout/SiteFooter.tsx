import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { CmsGlobalSettings } from "@/types/cms";

interface SiteFooterProps {
  globalSettings?: CmsGlobalSettings;
}

export function SiteFooter({ globalSettings }: SiteFooterProps) {
  const t = useTranslations("Footer");
  const tNav = useTranslations("Nav");
  const locale = useLocale();
  const isRtl = locale === "ar";
  const year = new Date().getFullYear();

  const studioName = globalSettings
    ? isRtl
      ? globalSettings.studioNameAr
      : globalSettings.studioNameEn
    : t("studio");

  const philosophy = globalSettings
    ? isRtl
      ? `«${globalSettings.philosophyAr}»`
      : `“${globalSettings.philosophyEn}”`
    : t("philosophy");

  const positioning = globalSettings
    ? isRtl
      ? globalSettings.positioningAr
      : globalSettings.positioningEn
    : t("positioning");

  const rights = globalSettings
    ? isRtl
      ? globalSettings.footerRightsAr
      : globalSettings.footerRightsEn
    : t("rights");

  const navItems = globalSettings?.navItems?.length
    ? globalSettings.navItems.filter((n) => n.visible)
    : [
        { id: "home", href: "/", labelEn: tNav("home"), labelAr: tNav("home") },
        {
          id: "work",
          href: "/work",
          labelEn: tNav("work"),
          labelAr: tNav("work"),
        },
        {
          id: "about",
          href: "/about",
          labelEn: tNav("about"),
          labelAr: tNav("about"),
        },
        {
          id: "methodology",
          href: "/methodology",
          labelEn: tNav("methodology"),
          labelAr: tNav("methodology"),
        },
        {
          id: "contact",
          href: "/contact",
          labelEn: tNav("contact"),
          labelAr: tNav("contact"),
        },
      ];

  const activeSocials = (globalSettings?.socialLinks || []).filter(
    (s) => s.enabled && Boolean(s.url && s.url.trim())
  );

  return (
    <footer className="border-t border-brand-white/12 bg-brand-charcoal text-brand-white">
      <div className="mx-auto max-w-[1440px] px-6 py-16 sm:px-10 lg:px-16 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            {(globalSettings?.lightLogoUrl || globalSettings?.primaryLogoUrl) ? (
              <img
                src={globalSettings.lightLogoUrl || globalSettings.primaryLogoUrl}
                alt={studioName}
                className="h-9 w-auto max-w-[200px] object-contain"
              />
            ) : (
              <div className="inline-flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-brand-orange" />
                <span className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
                  {studioName}
                </span>
              </div>
            )}

            <p
              className={
                isRtl
                  ? "font-arabic-palestine text-3xl text-brand-white sm:text-4xl"
                  : "font-display-active text-3xl font-bold text-brand-white sm:text-4xl"
              }
            >
              {philosophy}
            </p>

            <p className="font-body-active max-w-2xl text-sm text-brand-white/70">
              {positioning}
            </p>

            {activeSocials.length > 0 && (
              <div className="flex flex-wrap items-center gap-3 pt-2">
                {activeSocials.map((soc) => (
                  <a
                    key={soc.id}
                    href={soc.url}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full border border-brand-white/15 bg-brand-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-brand-white/85 transition-colors hover:border-brand-electric hover:text-brand-sky"
                  >
                    {isRtl ? soc.labelAr : soc.labelEn}
                  </a>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 lg:flex lg:justify-end">
            <div className="space-y-3">
              <p className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
                {t("navigation")}
              </p>
              <ul className="grid grid-cols-2 gap-x-10 gap-y-2.5 text-sm text-brand-white/80">
                {navItems.map((item) => (
                  <li key={item.id}>
                    <Link href={item.href} className="hover:text-brand-orange">
                      {isRtl ? item.labelAr : item.labelEn}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-brand-white/12 pt-8 text-xs text-brand-white/55">
          <p>
            © {year} {studioName}. {rights}
          </p>
          <div className="flex items-center gap-3">
            <span className="inline-block h-2 w-2 rounded-full bg-brand-indigo" />
            <span className="inline-block h-2 w-2 rounded-full bg-brand-electric" />
            <span className="inline-block h-2 w-2 rounded-full bg-brand-sky" />
            <span className="inline-block h-2 w-2 rounded-full bg-brand-orange" />
          </div>
        </div>
      </div>
    </footer>
  );
}
