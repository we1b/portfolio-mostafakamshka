import { setRequestLocale } from "next-intl/server";
import { ArrowUpLeft, ArrowUpRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { readCmsStore } from "@/lib/cms/local-store";
import { EditorialReveal } from "@/components/motion/EditorialReveal";

export const dynamic = "force-static";

export default async function MethodologyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const isRtl = locale === "ar";

  const store = await readCmsStore();
  const methodology = store.pages.methodology;
  const ArrowIcon = isRtl ? ArrowUpLeft : ArrowUpRight;

  return (
    <div className="bg-brand-charcoal text-brand-white">
      {/* Short, Confident Methodology Summary */}
      <section className="pt-36 pb-20 lg:pt-44 lg:pb-28">
        <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
          <EditorialReveal className="max-w-4xl">
            <span className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
              {isRtl ? methodology.eyebrow.ar : methodology.eyebrow.en}
            </span>
            <h1 className="font-display-active mt-4 text-4xl font-bold sm:text-6xl lg:text-[4.25rem]">
              {isRtl ? methodology.heading.ar : methodology.heading.en}
            </h1>
            <p className="font-body-active mt-6 max-w-2xl text-base text-brand-white/80 sm:text-xl">
              {isRtl
                ? methodology.introduction.ar
                : methodology.introduction.en}
            </p>
          </EditorialReveal>
        </div>
      </section>

      {/* Core Philosophy Closing Callout */}
      <section className="bg-brand-indigo py-20 text-brand-white lg:py-24">
        <div className="mx-auto max-w-[1440px] px-6 text-center sm:px-10 lg:px-16">
          <p
            className={
              isRtl
                ? "font-arabic-palestine text-3xl text-brand-white sm:text-5xl"
                : "font-display-active text-3xl font-bold text-brand-white sm:text-5xl"
            }
          >
            “
            {isRtl
              ? methodology.philosophyCallout.ar
              : methodology.philosophyCallout.en}
            ”
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/work"
              data-cursor="explore"
              className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-7 py-3.5 text-sm font-semibold text-brand-white transition-colors hover:bg-brand-electric"
            >
              <span>{isRtl ? "استكشف الأعمال" : "Explore Work"}</span>
              <ArrowIcon className="h-4 w-4" />
            </Link>
            <Link
              href="/contact"
              data-cursor="open"
              className="inline-flex items-center gap-2 rounded-full border border-brand-white/25 px-7 py-3.5 text-sm font-semibold text-brand-white transition-colors hover:border-brand-sky hover:text-brand-sky"
            >
              <span>{isRtl ? "احجز موعدك" : "Book a Session"}</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
