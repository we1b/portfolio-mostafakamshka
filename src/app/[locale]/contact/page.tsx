import { setRequestLocale } from "next-intl/server";
import { Mail, MapPin, ArrowUpLeft, ArrowUpRight, MessageSquare } from "lucide-react";
import { readCmsStore } from "@/lib/cms/local-store";
import { EditorialReveal } from "@/components/motion/EditorialReveal";
import { Magnetic } from "@/components/motion/Magnetic";

export const dynamic = "force-dynamic";

export default async function ContactPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const isRtl = locale === "ar";

  const store = await readCmsStore();
  const contact = store.pages.contact;
  const activeSocials = (store.globalSettings.socialLinks || []).filter(
    (s) => s.enabled && Boolean(s.url && s.url.trim())
  );

  const ArrowIcon = isRtl ? ArrowUpLeft : ArrowUpRight;

  return (
    <section className="min-h-[82vh] bg-brand-charcoal pt-36 pb-24 text-brand-white lg:pt-44 lg:pb-32">
      <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
        <EditorialReveal className="max-w-4xl">
          <div className="inline-flex items-center gap-2.5 rounded-full border border-brand-electric/45 bg-brand-indigo/60 px-4 py-1.5 text-xs font-semibold text-brand-sky">
            <span className="h-2 w-2 rounded-full bg-brand-orange" />
            <span>
              {isRtl
                ? contact.availabilityBadge.ar
                : contact.availabilityBadge.en}
            </span>
          </div>

          <p className="mt-6 text-xs font-semibold tracking-widest text-brand-sky uppercase">
            {isRtl ? contact.eyebrow.ar : contact.eyebrow.en}
          </p>

          <h1 className="font-display-active mt-3 text-4xl font-bold sm:text-6xl lg:text-[4.25rem]">
            {isRtl ? contact.heading.ar : contact.heading.en}
          </h1>

          <p className="font-body-active mt-5 max-w-2xl text-base text-brand-white/78 sm:text-xl">
            {isRtl ? contact.description.ar : contact.description.en}
          </p>
        </EditorialReveal>

        <div className="mt-16 grid gap-8 lg:grid-cols-12">
          {/* Direct Channels Card */}
          <EditorialReveal className="lg:col-span-7" delay={0.06}>
            <div className="space-y-8 rounded-3xl border border-brand-white/15 bg-brand-indigo/30 p-8 sm:p-12">
              <h2 className="font-display-active text-2xl font-bold text-brand-white">
                {isRtl
                  ? contact.directChannelsHeading.ar
                  : contact.directChannelsHeading.en}
              </h2>

              <div className="space-y-5">
                {contact.email && (
                  <div className="flex items-start gap-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-indigo text-brand-sky">
                      <Mail className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold tracking-wider text-brand-sky uppercase">
                        {isRtl ? "البريد الإلكتروني" : "Direct Email"}
                      </p>
                      <a
                        href={`mailto:${contact.email}`}
                        className="mt-1 inline-block text-lg font-bold text-brand-white hover:text-brand-orange sm:text-xl"
                      >
                        {contact.email}
                      </a>
                    </div>
                  </div>
                )}

                {contact.phoneOrWhatsapp && (
                  <div className="flex items-start gap-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-indigo text-brand-sky">
                      <MessageSquare className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold tracking-wider text-brand-sky uppercase">
                        {isRtl ? "الهاتف / واتساب" : "Phone / WhatsApp"}
                      </p>
                      <p
                        dir="ltr"
                        className="mt-1 text-lg font-bold text-brand-white"
                      >
                        {contact.phoneOrWhatsapp}
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-indigo text-brand-sky">
                    <MapPin className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold tracking-wider text-brand-sky uppercase">
                      {isRtl ? "الموقع والتعاون" : "Studio Location"}
                    </p>
                    <p className="mt-1 text-base font-medium text-brand-white/85">
                      {isRtl ? contact.location.ar : contact.location.en}
                    </p>
                  </div>
                </div>
              </div>

              {contact.email && (
                <div className="pt-2">
                  <Magnetic>
                    <a
                      href={`mailto:${contact.email}`}
                      data-cursor="open"
                      className="inline-flex items-center gap-2.5 rounded-full bg-brand-orange px-7 py-3.5 text-sm font-semibold text-brand-white transition-colors hover:bg-brand-electric"
                    >
                      <span>
                        {isRtl
                          ? contact.primaryCtaLabel.ar
                          : contact.primaryCtaLabel.en}
                      </span>
                      <ArrowIcon className="h-4 w-4" />
                    </a>
                  </Magnetic>
                </div>
              )}
            </div>
          </EditorialReveal>

          {/* Creative Networks & Social Links */}
          <EditorialReveal className="lg:col-span-5" delay={0.12}>
            <div className="flex h-full flex-col justify-between rounded-3xl border border-brand-white/12 bg-brand-white/[0.03] p-8 sm:p-10">
              <div>
                <h2 className="font-display-active text-2xl font-bold text-brand-white">
                  {isRtl ? contact.socialHeading.ar : contact.socialHeading.en}
                </h2>
                <p className="font-body-active mt-2 text-sm text-brand-white/70">
                  {isRtl
                    ? store.globalSettings.positioningAr
                    : store.globalSettings.positioningEn}
                </p>

                {activeSocials.length > 0 ? (
                  <div className="mt-8 space-y-3">
                    {activeSocials.map((soc) => (
                      <a
                        key={soc.id}
                        href={soc.url}
                        target="_blank"
                        rel="noreferrer"
                        data-cursor="open"
                        className="flex items-center justify-between rounded-2xl border border-brand-white/12 bg-brand-charcoal/80 px-5 py-4 text-sm font-semibold text-brand-white transition-colors hover:border-brand-electric hover:text-brand-sky"
                      >
                        <span>{isRtl ? soc.labelAr : soc.labelEn}</span>
                        <ArrowIcon className="h-4 w-4 text-brand-orange" />
                      </a>
                    ))}
                  </div>
                ) : (
                  <p className="mt-8 rounded-2xl border border-brand-white/10 bg-brand-charcoal/60 p-5 text-xs text-brand-white/60">
                    {isRtl
                      ? "يمكنك تفعيل روابط المنصات المهنية (Behance، Instagram، LinkedIn) من إعدادات الموقع في لوحة التحكم."
                      : "Professional platform links (Behance, Instagram, LinkedIn) can be activated from Global Settings in the CMS dashboard."}
                  </p>
                )}
              </div>

              <div className="mt-10 border-t border-brand-white/10 pt-6">
                <p
                  className={
                    isRtl
                      ? "font-arabic-cursive text-2xl text-brand-sky"
                      : "font-display-active text-xl font-bold text-brand-sky"
                  }
                >
                  “
                  {isRtl
                    ? store.globalSettings.philosophyAr
                    : store.globalSettings.philosophyEn}
                  ”
                </p>
              </div>
            </div>
          </EditorialReveal>
        </div>
      </div>
    </section>
  );
}
