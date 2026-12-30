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
          <div className="flex items-center gap-2.5">
            <span className="h-2 w-2 rounded-full bg-brand-orange" />
            <span className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
              {isRtl ? "أعمال شخصية بيدي" : "Handmade Personal Artworks"}
            </span>
          </div>
          <h1 className="font-display-active mt-3 text-4xl font-bold sm:text-6xl">
            {isRtl ? "خواطر بصرية" : "Visual Reflections"}
          </h1>
          <p className="font-body-active mt-4 max-w-2xl text-base text-brand-white/75 sm:text-lg">
            {isRtl
              ? "مساحة خاصة لأعمال صنعتها بيدي للتعبير عما بداخلي — بعيداً عن قيود الأعمال التجارية."
              : "A dedicated space for personal handmade visuals expressing what is inside me."}
          </p>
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
