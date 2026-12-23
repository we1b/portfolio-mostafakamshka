import { setRequestLocale } from "next-intl/server";
import { StartProjectClient } from "@/components/inquiry/StartProjectClient";

export const dynamic = "force-static";

export default async function StartAProjectPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const isRtl = locale === "ar";
  const apiBaseUrl = process.env.NEXT_PUBLIC_STUDIO_API_URL || "";

  return (
    <section className="min-h-screen bg-brand-charcoal pt-36 pb-24 text-brand-white lg:pt-44">
      <div className="mx-auto max-w-[1100px] px-6 sm:px-10">
        <span className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
          {isRtl ? "ابدأ مشروعك" : "Start a Project"}
        </span>
        <h1 className="font-display-active mt-3 text-4xl font-bold sm:text-6xl">
          {isRtl
            ? "أخبرنا عن علامتك التجارية وتحدي التصميم"
            : "Tell Us About Your Brand & Design Challenge"}
        </h1>
        <p className="font-body-active mt-4 max-w-2xl text-base text-brand-white/75">
          {isRtl
            ? "املأ النموذج التالي لنفهم مشروعك بشكل دقيق، ويمكنك أيضاً حجز موعد اجتماع مباشرة."
            : "Share your project goals below. You can also book a discovery meeting directly."}
        </p>

        <div className="mt-12">
          <StartProjectClient apiBaseUrl={apiBaseUrl} />
        </div>
      </div>
    </section>
  );
}
