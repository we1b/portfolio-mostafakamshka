import heroAssets from "./hero-assets.json";
import type { HeroExperienceConfig } from "@/types/hero";

export const DEFAULT_HERO_EXPERIENCE: HeroExperienceConfig = {
  scrollDistanceVh: 320,
  scrubSmoothness: 0.85,
  transitionMode: "CROSSFADE_ZOOM",
  showTelemetryHud: true,
  scenes: [
    {
      id: "scene-standing-master",
      title: "Studio Standing Tableau (Home.jpg)",
      poseType: "STANDING",
      imageUrl: heroAssets.defaultUrl,
      highResImageUrl: heroAssets.ultraUrl,
      mobileImageUrl: heroAssets.mobileUrl,
      blurDataURL: heroAssets.blurDataURL || undefined,
      altEn:
        "Mustafa Kamshka standing in his creative studio surrounded by vintage CRT monitors and yellow concept direction tape reading IDEA, CREATIVE DIRECTION, and ART DIRECTION.",
      altAr:
        "مصطفى كمشكاة في الاستوديو الإبداعي محاطاً بشاشات كلاسيكية وأشرطة مفاهيمية تحمل عبارات الفكرة والتوجيه الإبداعي والإخراج الفني.",
      enabled: true,
      isInitial: true,
      sortOrder: 0,
      scrollStart: 0,
      scrollEnd: 1,
      zoomFrom: 1.0,
      zoomTo: 2.95,
      transitionDuration: 0.22,
      // English LTR: Subject pans smoothly toward the RIGHT (+18%) while headlines reveal on the LEFT
      compositionEn: {
        focalX: 50,
        focalY: 14.5,
        panXPercent: 18,
        panYPercent: 3,
        mobileFocalY: 16,
        textSide: "start",
      },
      // Arabic RTL: Subject pans smoothly toward the LEFT (-18%) WITHOUT mirroring photograph!
      compositionAr: {
        focalX: 50,
        focalY: 14.5,
        panXPercent: -18,
        panYPercent: 3,
        mobileFocalY: 16,
        textSide: "start",
      },
    },
  ],
  textBeats: [
    {
      id: "beat-1",
      scrollStart: 0.0,
      scrollEnd: 0.33,
      labelEn: "01 / Studio Presence",
      labelAr: "٠١ / حضور الاستوديو",
      eyebrowEn: "Mustafa Kamshka Studio",
      eyebrowAr: "استوديو مصطفى كمشكاة",
      titleEn: "Great design starts with understanding.",
      titleAr: "التصميم العظيم يبدأ بالفهم.",
      subtitleEn:
        "Transforming deep audience research and strategic clarity into unmistakable visual systems.",
      subtitleAr:
        "نحوّل التحليل العميق للجمهور والوضوح الاستراتيجي إلى أنظمة بصرية أصيلة لا تُخطئها العين.",
    },
    {
      id: "beat-2",
      scrollStart: 0.34,
      scrollEnd: 0.67,
      labelEn: "02 / Creative Direction",
      labelAr: "٠٢ / التوجيه الإبداعي",
      eyebrowEn: "Beyond Surface Aesthetics",
      eyebrowAr: "ما وراء القشرة الجمالية",
      titleEn: "Every visual decision carries strategic intent.",
      titleAr: "كل قرار بصري يحمل قصداً استراتيجياً واضحاً.",
      subtitleEn:
        "Before a mark is drawn or a color is chosen, we decode what a brand stands for, whom it speaks to, and why it deserves attention.",
      subtitleAr:
        "قبل رسم أي خط أو اختيار أي لون، نفكّك جوهر العلامة، ونقرأ جمهورها، ونحدد لماذا تستحق أن تُرى وتُتذكَّر.",
    },
    {
      id: "beat-3",
      scrollStart: 0.68,
      scrollEnd: 1.0,
      labelEn: "03 / The Thinking Mind",
      labelAr: "٠٣ / العقلية الإبداعية",
      eyebrowEn: "Art Direction & Brand Development",
      eyebrowAr: "الإخراج الفني وتطوير العلامات",
      titleEn: "Ideas structured to endure.",
      titleAr: "أفكار مصاغة لتدوم.",
      subtitleEn:
        "From foundational brand architecture to expressive visual campaigns — crafted with clarity, purpose, and distinct personality.",
      subtitleAr:
        "من البنية التأسيسية للهوية البصرية إلى الحملات الإبداعية المعبرة — بصياغة متزنة، ورسالة واضحة، وشخصية متفردة.",
    },
  ],
};
