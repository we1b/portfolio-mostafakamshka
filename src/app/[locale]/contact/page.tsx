import { setRequestLocale } from "next-intl/server";
import { readCmsStore } from "@/lib/cms/local-store";
import { EditorialReveal } from "@/components/motion/EditorialReveal";
import { HomeBookingSection } from "@/components/booking/HomeBookingSection";

export const dynamic = "force-static";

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

  return (
    <section className="min-h-[82vh] bg-brand-charcoal pt-36 pb-24 text-brand-white lg:pt-44 lg:pb-32">
      <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
        <EditorialReveal className="max-w-4xl">
          {(store.globalSettings.lightLogoUrl ||
            store.globalSettings.primaryLogoUrl) && (
            <img
              src={
                store.globalSettings.lightLogoUrl ||
                store.globalSettings.primaryLogoUrl
              }
              alt={
                isRtl
                  ? store.globalSettings.studioNameAr
                  : store.globalSettings.studioNameEn
              }
              className="mb-5 h-9 w-auto max-w-[200px] object-contain"
            />
          )}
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

        <div className="mt-16">
          <HomeBookingSection
            locale={locale}
            socialLinks={store.globalSettings.socialLinks}
            bookingConfig={store.bookingConfig}
            autoReplyConfig={store.autoReplyConfig}
            embedded
          />
        </div>
      </div>
    </section>
  );
}
