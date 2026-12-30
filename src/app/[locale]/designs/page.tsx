import { setRequestLocale } from "next-intl/server";
import { readCmsStore } from "@/lib/cms/local-store";
import { PosterFanShowcase } from "@/components/work/PosterFanShowcase";
import { DesignsMasonrySection } from "@/components/work/DesignsMasonrySection";

export const dynamic = "force-static";

export default async function DesignsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const isRtl = locale === "ar";

  const store = await readCmsStore();
  const designs = store.designs || [];

  return (
    <div className="min-h-[80vh] bg-brand-charcoal pt-28 text-brand-white lg:pt-36">
      <section className="pb-6">
        <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
          <span className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
            {isRtl ? "معرض البوسترات والتصاميم" : "Poster & Visual Designs"}
          </span>
          <h1 className="font-display-active mt-3 text-4xl font-bold sm:text-6xl">
            {isRtl ? "تصاميمي المختارة" : "Selected Poster Designs"}
          </h1>
        </div>
      </section>

      <PosterFanShowcase
        designs={designs}
        locale={locale}
        motionConfig={store.showcaseMotion}
      />

      <DesignsMasonrySection
        designs={designs}
        locale={locale}
        interactionConfig={store.interactionConfig}
      />
    </div>
  );
}
