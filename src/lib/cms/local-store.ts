import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import enMessages from "@/i18n/messages/en.json";
import arMessages from "@/i18n/messages/ar.json";
import heroAssets from "@/data/hero-assets.json";
import { DEFAULT_HERO_EXPERIENCE } from "@/data/default-hero-config";
import { clampFloatingCardsList } from "@/lib/hero/floating-cards";
import {
  DEFAULT_AUTO_REPLY_CONFIG,
  DEFAULT_SERVICE_EMAIL_TEMPLATES,
  STUDIO_FROM_EMAIL,
  STUDIO_FROM_NAME,
} from "@/lib/email/service-templates";
import type { HeroExperienceConfig, HeroFloatingCardItem } from "@/types/hero";
import type {
  CmsActivityEntry,
  CmsBookingConfig,
  CmsCategory,
  CmsGlobalSettings,
  CmsMediaItem,
  CmsMethodologyStage,
  CmsProject,
  CmsStoreData,
  CmsWebsitePages,
  SystemIntegrationStatus,
} from "@/types/cms";

const CMS_STORAGE_DIR = path.join(process.cwd(), "content");
const CMS_DATA_PATH = path.join(CMS_STORAGE_DIR, "cms-data.json");
const CURRENT_SCHEMA_VERSION = 2;

function buildDefaultMethodologyStages(): CmsMethodologyStage[] {
  return [
    {
      id: "stage-1-brief",
      numberLabelEn: "01",
      numberLabelAr: "٠١",
      title: {
        en: "Brief & Media Plan Analysis",
        ar: "تحليل الملخص الإبداعي والخطة الإعلامية",
      },
      description: {
        en: "Deconstructing business objectives, campaign scope, media channels, and technical requirements to establish an accurate creative foundation before ideation begins.",
        ar: "تفكيك أهداف المشروع، ونطاق الحملة، والقنوات الإعلامية المستهدفة، والمتطلبات الفنية لتأسيس قاعدة إبداعية دقيقة قبل البدء في توليد الأفكار.",
      },
      deliverableNote: {
        en: "Clear problem definition, channel matrix & project parameters",
        ar: "تحديد دقيق للمشكلة التواصلية، مصفوفة القنوات، ومحددات المشروع",
      },
      imageUrl: "",
      sortOrder: 0,
    },
    {
      id: "stage-2-understanding",
      numberLabelEn: "02",
      numberLabelAr: "٠٢",
      title: {
        en: "Brand & Audience Understanding",
        ar: "فهم العلامة التجارية وتحليل الجمهور",
      },
      description: {
        en: "Studying brand personality, market positioning, cultural context, and audience psychology so every visual choice resonates with real people rather than surface trends.",
        ar: "دراسة شخصية العلامة التجارية، وتموضعها في السوق، وسياقها الثقافي، ودوافع جمهورها حتى يخاطب كل قرار بصري عقلاً ووجداناً حقيقياً بعيداً عن القوالب العابرة.",
      },
      deliverableNote: {
        en: "Audience insights, cultural cues & strategic positioning pillars",
        ar: "قراءة سلوك الجمهور، الإشارات الثقافية، وركائز التموضع الاستراتيجي",
      },
      imageUrl: "",
      sortOrder: 1,
    },
    {
      id: "stage-3-creative-direction",
      numberLabelEn: "03",
      numberLabelAr: "٠٣",
      title: {
        en: "Creative Direction",
        ar: "تحديد الاتجاه الإبداعي",
      },
      description: {
        en: "Translating strategic insights into a clear overarching creative narrative, tone of voice, and conceptual territory that guides all visual decisions.",
        ar: "تحويل الرؤى الاستراتيجية إلى سرد إبداعي ناظم، ونبرة تواصل واضحة، ومسار فكري موجِّه يقود جميع القرارات البصرية اللاحقة.",
      },
      deliverableNote: {
        en: "Core creative territory & narrative thesis",
        ar: "المسار الإبداعي الرئيسي والفكرة المحورية الموجهة",
      },
      imageUrl: "",
      sortOrder: 2,
    },
    {
      id: "stage-4-visual-concepts",
      numberLabelEn: "04",
      numberLabelAr: "٠٤",
      title: {
        en: "Visual Concepts",
        ar: "تطوير المفاهيم البصرية",
      },
      description: {
        en: "Exploring metaphors, visual symbols, and conceptual sketches that transform abstract ideas into distinctive, memorable visual hooks.",
        ar: "استكشاف الاستعارات البصرية والرموز والمسودات الفكرية التي تحوّل المعاني المجردة إلى مفاهيم بصرية مبتكرة راسخة في الذهن.",
      },
      deliverableNote: {
        en: "Concept territories, visual metaphors & idea boards",
        ar: "مسارات المفاهيم، الاستعارات البصرية، ولوحات الأفكار الأولية",
      },
      imageUrl: "",
      sortOrder: 3,
    },
    {
      id: "stage-5-art-direction",
      numberLabelEn: "05",
      numberLabelAr: "٠٥",
      title: {
        en: "Art Direction",
        ar: "الإخراج الفني",
      },
      description: {
        en: "Defining color architecture, typographic hierarchy, lighting mood, photography style, and texture rules to craft an unmistakable aesthetic signature.",
        ar: "ضبط معمارية الألوان، والهرمية التيبوغرافية، والمزاج الضوئي، وأسلوب التصوير والخامات لصياغة بصمة بصرية متفردة.",
      },
      deliverableNote: {
        en: "Typography pairing, color system & visual mood direction",
        ar: "نظام التيبوغرافيا، معمارية الألوان، وموجهات المزاج البصري",
      },
      imageUrl: "",
      sortOrder: 4,
    },
    {
      id: "stage-6-layout-experiments",
      numberLabelEn: "06",
      numberLabelAr: "٠٦",
      title: {
        en: "Layout Experiments",
        ar: "تجارب التكوين والتخطيط البصري",
      },
      description: {
        en: "Testing grid structures, negative space, visual tension, focal rhythm, and bilingual RTL/LTR balance to find the strongest compositional expression.",
        ar: "اختبار الشبكات الهندسية، والمساحات السلبية، والإيقاع البصري، وتوازن التكوين بين العربية والإنجليزية للوصول إلى أقوى بناء بصري.",
      },
      deliverableNote: {
        en: "Compositional studies, grid systems & typographic scales",
        ar: "دراسات التكوين، أنظمة الشبكات، وموازين الكتل والعناصر",
      },
      imageUrl: "",
      sortOrder: 5,
    },
    {
      id: "stage-7-execution-delivery",
      numberLabelEn: "07",
      numberLabelAr: "٠٧",
      title: {
        en: "Execution & Delivery",
        ar: "التنفيذ الدقيق والتسليم النهائي",
      },
      description: {
        en: "Refining every detail, producing final high-resolution assets, guidelines, and adaptable design systems ready for real-world deployment across print and digital media.",
        ar: "صقل أدق التفاصيل وإنتاج المخرجات النهائية عالية الدقة وأدلة الاستخدام والأنظمة البصرية الجاهزة للتطبيق الفعلي عبر الوسائط الرقمية والمطبوعة.",
      },
      deliverableNote: {
        en: "Production-ready artwork, brand systems & structured handover",
        ar: "مخرجات نهائية جاهزة للنشر، أنظمة هوية، وتسليم احترافي منظم",
      },
      imageUrl: "",
      sortOrder: 6,
    },
  ];
}

function buildDefaultGlobalSettings(): CmsGlobalSettings {
  return {
    studioNameEn: "Mustafa Kamshka Studio",
    studioNameAr: "استوديو مصطفى كمشكاة",
    brandTagEn: "Studio",
    brandTagAr: "استوديو",
    positioningEn:
      "Senior Graphic Designer | Creative Thinking | Brand Development | Art Direction",
    positioningAr:
      "مصمم جرافيك أول | تفكير إبداعي | تطوير العلامات التجارية | إخراج فني",
    philosophyEn: "Great design starts with understanding.",
    philosophyAr: "التصميم العظيم يبدأ بالفهم.",
    englishDisplayFont: "syne",
    primaryLogoUrl: "",
    monogramLogoUrl: "",
    faviconUrl: "",
    defaultOgImageUrl: heroAssets.defaultUrl,
    defaultSeoTitleEn: enMessages.Meta.defaultTitle,
    defaultSeoTitleAr: arMessages.Meta.defaultTitle,
    defaultSeoDescEn: enMessages.Meta.defaultDescription,
    defaultSeoDescAr: arMessages.Meta.defaultDescription,
    headerCtaLabelEn: enMessages.Nav.startConversation,
    headerCtaLabelAr: arMessages.Nav.startConversation,
    headerCtaHref: "/contact",
    navItems: [
      {
        id: "nav-home",
        href: "/",
        labelEn: enMessages.Nav.home,
        labelAr: arMessages.Nav.home,
        visible: true,
      },
      {
        id: "nav-work",
        href: "/work",
        labelEn: enMessages.Nav.work,
        labelAr: arMessages.Nav.work,
        visible: true,
      },
      {
        id: "nav-about",
        href: "/about",
        labelEn: enMessages.Nav.about,
        labelAr: arMessages.Nav.about,
        visible: true,
      },
      {
        id: "nav-methodology",
        href: "/methodology",
        labelEn: enMessages.Nav.methodology,
        labelAr: arMessages.Nav.methodology,
        visible: true,
      },
      {
        id: "nav-contact",
        href: "/contact",
        labelEn: enMessages.Nav.contact,
        labelAr: arMessages.Nav.contact,
        visible: true,
      },
    ],
    footerRightsEn: enMessages.Footer.rights,
    footerRightsAr: arMessages.Footer.rights,
    socialLinks: [
      {
        id: "soc-behance",
        platform: "Behance",
        labelEn: "Behance",
        labelAr: "بيهانس",
        url: "",
        enabled: true,
      },
      {
        id: "soc-instagram",
        platform: "Instagram",
        labelEn: "Instagram",
        labelAr: "إنستغرام",
        url: "",
        enabled: true,
      },
      {
        id: "soc-linkedin",
        platform: "LinkedIn",
        labelEn: "LinkedIn",
        labelAr: "لينكدإن",
        url: "",
        enabled: true,
      },
    ],
  };
}

function buildDefaultPages(): CmsWebsitePages {
  return {
    home: {
      hero: {
        positioningTag: {
          en: enMessages.Hero.positioningTag,
          ar: arMessages.Hero.positioningTag,
        },
        scrollCue: {
          en: enMessages.Hero.scrollCue,
          ar: arMessages.Hero.scrollCue,
        },
        act1Label: {
          en: enMessages.Hero.act1Label,
          ar: arMessages.Hero.act1Label,
        },
        act1Eyebrow: {
          en: enMessages.Hero.act1Eyebrow,
          ar: arMessages.Hero.act1Eyebrow,
        },
        act1Title: {
          en: enMessages.Hero.act1Title,
          ar: arMessages.Hero.act1Title,
        },
        act1Subtitle: {
          en: enMessages.Hero.act1Subtitle,
          ar: arMessages.Hero.act1Subtitle,
        },
        act2Label: {
          en: enMessages.Hero.act2Label,
          ar: arMessages.Hero.act2Label,
        },
        act2Eyebrow: {
          en: enMessages.Hero.act2Eyebrow,
          ar: arMessages.Hero.act2Eyebrow,
        },
        act2Title: {
          en: enMessages.Hero.act2Title,
          ar: arMessages.Hero.act2Title,
        },
        act2Subtitle: {
          en: enMessages.Hero.act2Subtitle,
          ar: arMessages.Hero.act2Subtitle,
        },
        act3Label: {
          en: enMessages.Hero.act3Label,
          ar: arMessages.Hero.act3Label,
        },
        act3Eyebrow: {
          en: enMessages.Hero.act3Eyebrow,
          ar: arMessages.Hero.act3Eyebrow,
        },
        act3Title: {
          en: enMessages.Hero.act3Title,
          ar: arMessages.Hero.act3Title,
        },
        act3Subtitle: {
          en: enMessages.Hero.act3Subtitle,
          ar: arMessages.Hero.act3Subtitle,
        },
        ctaPrimaryLabel: {
          en: enMessages.Hero.ctaPrimary,
          ar: arMessages.Hero.ctaPrimary,
        },
        ctaPrimaryHref: "/work",
        ctaSecondaryLabel: {
          en: enMessages.Hero.ctaSecondary,
          ar: arMessages.Hero.ctaSecondary,
        },
        ctaSecondaryHref: "/methodology",
      },
      intro: {
        label: {
          en: enMessages.Home.introLabel,
          ar: arMessages.Home.introLabel,
        },
        heading: {
          en: enMessages.Home.introHeading,
          ar: arMessages.Home.introHeading,
        },
        body: {
          en: enMessages.Home.introBody,
          ar: arMessages.Home.introBody,
        },
        philosophyCallout: {
          en: enMessages.Home.philosophyCallout,
          ar: arMessages.Home.philosophyCallout,
        },
      },
      showcase: {
        enabled: true,
        label: {
          en: "03 — Selected Works & Case Studies",
          ar: "٠٣ — أعمال مختارة ودراسات حالة",
        },
        heading: {
          en: "Selected Design & Art Direction",
          ar: "مختارات التصميم والإخراج الفني",
        },
        subheading: {
          en: "Strategic brand identities, visual concepts, and campaign systems crafted around deep understanding.",
          ar: "هويات بصرية ومفاهيم إبداعية وحملات مصممة انطلاقاً من الفهم العميق للعلامة والجمهور.",
        },
        viewAllLabel: {
          en: enMessages.Home.workViewAll,
          ar: arMessages.Home.workViewAll,
        },
        viewProjectLabel: {
          en: "Open Case Study",
          ar: "عرض دراسة الحالة",
        },
      },
      capabilities: {
        label: {
          en: enMessages.Home.positioningLabel,
          ar: arMessages.Home.positioningLabel,
        },
        heading: {
          en: enMessages.Home.positioningHeading,
          ar: arMessages.Home.positioningHeading,
        },
        note: {
          en: enMessages.Home.positioningNote,
          ar: arMessages.Home.positioningNote,
        },
        items: [
          {
            id: "cap-1",
            title: {
              en: enMessages.Home.capabilities.c1Title,
              ar: arMessages.Home.capabilities.c1Title,
            },
            description: {
              en: enMessages.Home.capabilities.c1Desc,
              ar: arMessages.Home.capabilities.c1Desc,
            },
          },
          {
            id: "cap-2",
            title: {
              en: enMessages.Home.capabilities.c2Title,
              ar: arMessages.Home.capabilities.c2Title,
            },
            description: {
              en: enMessages.Home.capabilities.c2Desc,
              ar: arMessages.Home.capabilities.c2Desc,
            },
          },
          {
            id: "cap-3",
            title: {
              en: enMessages.Home.capabilities.c3Title,
              ar: arMessages.Home.capabilities.c3Title,
            },
            description: {
              en: enMessages.Home.capabilities.c3Desc,
              ar: arMessages.Home.capabilities.c3Desc,
            },
          },
          {
            id: "cap-4",
            title: {
              en: enMessages.Home.capabilities.c4Title,
              ar: arMessages.Home.capabilities.c4Title,
            },
            description: {
              en: enMessages.Home.capabilities.c4Desc,
              ar: arMessages.Home.capabilities.c4Desc,
            },
          },
        ],
      },
      methodologyPreview: {
        label: {
          en: enMessages.Home.methodologyLabel,
          ar: arMessages.Home.methodologyLabel,
        },
        heading: {
          en: enMessages.Home.methodologyHeading,
          ar: arMessages.Home.methodologyHeading,
        },
        ctaLabel: {
          en: enMessages.Home.methodologyCta,
          ar: arMessages.Home.methodologyCta,
        },
      },
      contactBanner: {
        label: {
          en: enMessages.Home.contactLabel,
          ar: arMessages.Home.contactLabel,
        },
        heading: {
          en: enMessages.Home.contactHeading,
          ar: arMessages.Home.contactHeading,
        },
        subtitle: {
          en: enMessages.Home.contactSub,
          ar: arMessages.Home.contactSub,
        },
        ctaLabel: {
          en: enMessages.Home.contactCta,
          ar: arMessages.Home.contactCta,
        },
        ctaHref: "/contact",
      },
    },
    work: {
      eyebrow: {
        en: "Portfolio & Case Studies",
        ar: "معرض الأعمال ودراسات الحالة",
      },
      heading: {
        en: "Selected Works & Brand Systems",
        ar: "الأعمال المختارة وأنظمة الهوية",
      },
      description: {
        en: "Every project is approached as a strategic communication challenge — from research and creative concept to art direction and final execution.",
        ar: "يُبنى كل مشروع بوصفه تحدياً تواصلياً واستراتيجياً متكاملاً — من البحث وبناء الفكرة إلى الإخراج الفني والتنفيذ النهائي.",
      },
      allFilterLabel: {
        en: "All Works",
        ar: "جميع الأعمال",
      },
      showCategoryFilters: true,
      showInteractiveShowcase: true,
      emptyStateHeading: {
        en: "Curated Case Studies Coming Online",
        ar: "دراسات الحالة المختارة قيد النشر",
      },
      emptyStateBody: {
        en: "New brand identity, art direction, and visual campaign case studies are currently being prepared for publication.",
        ar: "يتم حالياً تجهيز ونشر دراسات الحالة الخاصة بمشاريع الهوية البصرية والإخراج الفني والحملات الإبداعية.",
      },
      headerVisual: {
        imageUrl: "/uploads/site/hero-editorial-1920w.webp",
        highResImageUrl: "/uploads/site/hero-editorial-2560w.webp",
        mobileImageUrl: "/uploads/site/hero-editorial-1280w.webp",
        altEn:
          "Mustafa Kamshka seated in his cobalt-blue studio beside brushed mustard calligraphy reading MUSTAFA and STRATEGIC VISUAL THINKER.",
        altAr:
          "مصطفى كمشكاة جالساً في الاستوديو الأزرق بجوار كتابة فنية لاسمه مصطفى كمفكر بصري استراتيجي.",
        focalX: 65,
        focalY: 22,
        mobileFocalY: 20,
        floatingCards: [],
        coverflowAnimation: {
          flipSpeedMs: 700,
          scrollDistanceVh: 135,
          pauseCooldownMs: 900,
        },
      },
    },
    about: {
      eyebrow: {
        en: "About Mustafa Kamshka",
        ar: "عن مصطفى كمشكاة",
      },
      heading: {
        en: "A Senior Graphic Designer driven by strategic understanding, conceptual clarity, and purposeful art direction.",
        ar: "مصمم جرافيك أول ينطلق من الفهم الاستراتيجي، ووضوح الفكرة، والإخراج الفني الهادف.",
      },
      lead: {
        en: enMessages.Home.introBody,
        ar: arMessages.Home.introBody,
      },
      biography: {
        en: "At Mustafa Kamshka Studio, visual design is never separated from thinking. Before choosing typography, form, or imagery, the work begins by decoding the brand’s core purpose, understanding audience perception, and establishing an unmistakable creative direction that gives every visual element a reason to exist.",
        ar: "في استوديو مصطفى كمشكاة لا ينفصل التصميم البصري عن التفكير؛ فقبل اختيار الخطوط أو الأشكال أو الصور، يبدأ العمل بتفكيك جوهر العلامة التجارية، وقراءة وعي الجمهور، وتأسيس اتجاه إبداعي أصيل يمنح كل عنصر بصري مبرراً واضحاً لوجوده.",
      },
      philosophyQuote: {
        en: "Great design starts with understanding.",
        ar: "التصميم العظيم يبدأ بالفهم.",
      },
      portraitImageUrl: heroAssets.defaultUrl,
      portraitAlt: {
        en: DEFAULT_HERO_EXPERIENCE.scenes[0].altEn,
        ar: DEFAULT_HERO_EXPERIENCE.scenes[0].altAr,
      },
      highlights: [
        {
          id: "hl-role",
          label: { en: "Positioning", ar: "التخصص المهني" },
          value: {
            en: "Senior Graphic Designer & Art Director",
            ar: "مصمم جرافيك أول ومخرج فني",
          },
        },
        {
          id: "hl-focus",
          label: { en: "Core Focus", ar: "التركيز الإبداعي" },
          value: {
            en: "Creative Thinking · Brand Development · Art Direction",
            ar: "التفكير الإبداعي · تطوير العلامات · الإخراج الفني",
          },
        },
        {
          id: "hl-philosophy",
          label: { en: "Studio Principle", ar: "مبدأ الاستوديو" },
          value: {
            en: "Understanding Before Execution",
            ar: "الفهم العميق قبل التنفيذ البصري",
          },
        },
      ],
      visualSections: [],
    },
    methodology: {
      eyebrow: {
        en: "Creative Methodology",
        ar: "المنهجية الإبداعية",
      },
      heading: {
        en: "Seven Deliberate Stages From Understanding to Visual Execution",
        ar: "سبع مراحل مدروسة من الفهم العميق إلى التنفيذ البصري",
      },
      introduction: {
        en: "Strong visual outcomes are never accidental. Every project moves through a structured seven-stage creative process designed to align business intent, audience insight, and distinctive art direction.",
        ar: "المخرجات البصرية القوية لا تولد بالمصادفة؛ بل يمر كل مشروع عبر منهجية إبداعية منظمة من سبع مراحل تربط بين هدف العلامة، وفهم الجمهور، والإخراج الفني المتميز.",
      },
      philosophyCallout: {
        en: "Great design starts with understanding.",
        ar: "التصميم العظيم يبدأ بالفهم.",
      },
      stages: buildDefaultMethodologyStages(),
    },
    contact: {
      eyebrow: {
        en: "Contact Studio",
        ar: "تواصل مع الاستوديو",
      },
      heading: {
        en: enMessages.Home.contactHeading,
        ar: arMessages.Home.contactHeading,
      },
      description: {
        en: enMessages.Home.contactSub,
        ar: arMessages.Home.contactSub,
      },
      email: "",
      phoneOrWhatsapp: "",
      location: {
        en: "Egypt — Available for Regional & International Projects",
        ar: "مصر — متاح للمشاريع الإقليمية والدولية",
      },
      availabilityBadge: {
        en: "Open for Selected Brand & Art Direction Collaborations",
        ar: "متاح للتعاون في مشاريع الهوية والإخراج الفني المختارة",
      },
      primaryCtaLabel: {
        en: "Send Direct Email",
        ar: "أرسل رسالة بريدية مباشرة",
      },
      directChannelsHeading: {
        en: "Direct Studio Channels",
        ar: "قنوات التواصل المباشر",
      },
      socialHeading: {
        en: "Creative Platforms & Networks",
        ar: "المنصات والشبكات المهنية",
      },
    },
  };
}

function buildDefaultCategories(): CmsCategory[] {
  return [
    {
      id: "cat-brand-identity",
      slug: "brand-identity",
      nameEn: "Brand Identity",
      nameAr: "الهوية البصرية",
      visible: true,
      sortOrder: 0,
    },
    {
      id: "cat-logo-design",
      slug: "logo-design",
      nameEn: "Logo Design",
      nameAr: "تصميم الشعارات",
      visible: true,
      sortOrder: 1,
    },
    {
      id: "cat-art-direction",
      slug: "art-direction",
      nameEn: "Art Direction",
      nameAr: "الإخراج الفني",
      visible: true,
      sortOrder: 2,
    },
    {
      id: "cat-social-media",
      slug: "social-media-design",
      nameEn: "Social Media Design",
      nameAr: "تصاميم التواصل الاجتماعي",
      visible: true,
      sortOrder: 3,
    },
    {
      id: "cat-visual-concepts",
      slug: "visual-concepts",
      nameEn: "Visual Concepts",
      nameAr: "المفاهيم البصرية",
      visible: true,
      sortOrder: 4,
    },
    {
      id: "cat-photo-manipulation",
      slug: "photo-manipulation",
      nameEn: "Photo Manipulation",
      nameAr: "الدمج والمعالجة البصرية",
      visible: true,
      sortOrder: 5,
    },
    {
      id: "cat-digital-design",
      slug: "digital-design",
      nameEn: "Digital Design",
      nameAr: "التصميم الرقمي",
      visible: true,
      sortOrder: 6,
    },
  ];
}

function buildInitialSeedData(): CmsStoreData {
  const now = new Date().toISOString();
  const heroSeed = {
    ...DEFAULT_HERO_EXPERIENCE,
    showTelemetryHud: false,
  };

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    updatedAt: now,
    globalSettings: buildDefaultGlobalSettings(),
    pages: buildDefaultPages(),
    heroConfig: heroSeed,
    categories: buildDefaultCategories(),
    projects: [],
    media: [
      {
        id: "media-home-hero-master",
        filename: "home-hero-1920w.webp (from Photo web/Home.jpg)",
        url: heroAssets.defaultUrl,
        mimeType: "image/webp",
        width: 1920,
        height: 1080,
        bytes: 215212,
        altEn: DEFAULT_HERO_EXPERIENCE.scenes[0].altEn,
        altAr: DEFAULT_HERO_EXPERIENCE.scenes[0].altAr,
        category: "hero",
        isSystemAsset: true,
        createdAt: now,
      },
    ],
    activity: [
      {
        id: crypto.randomUUID(),
        action: "CMS Initialized",
        detail:
          "Studio CMS initialized with 7-stage methodology, bilingual pages, and Home.jpg hero photography.",
        createdAt: now,
      },
    ],
  };
}

/**
 * Non-destructively upgrades v1 cms-data.json to v2 while preserving all user-saved values, media, and projects.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalizeAndMigrateStore(raw: any): CmsStoreData {
  const defaults = buildInitialSeedData();
  if (!raw || typeof raw !== "object") {
    return defaults;
  }

  const legacyBrand = raw.brandAssets || {};
  const legacyBi = raw.bilingualContent || {};

  const globalSettings: CmsGlobalSettings = {
    ...defaults.globalSettings,
    ...(raw.globalSettings || {}),
    studioNameEn:
      raw.globalSettings?.studioNameEn ||
      legacyBrand.studioNameEn ||
      defaults.globalSettings.studioNameEn,
    studioNameAr:
      raw.globalSettings?.studioNameAr ||
      legacyBrand.studioNameAr ||
      defaults.globalSettings.studioNameAr,
    positioningEn:
      raw.globalSettings?.positioningEn ||
      legacyBrand.positioningEn ||
      defaults.globalSettings.positioningEn,
    positioningAr:
      raw.globalSettings?.positioningAr ||
      legacyBrand.positioningAr ||
      defaults.globalSettings.positioningAr,
    philosophyEn:
      raw.globalSettings?.philosophyEn ||
      legacyBrand.philosophyEn ||
      defaults.globalSettings.philosophyEn,
    philosophyAr:
      raw.globalSettings?.philosophyAr ||
      legacyBrand.philosophyAr ||
      defaults.globalSettings.philosophyAr,
    primaryLogoUrl:
      raw.globalSettings?.primaryLogoUrl ??
      legacyBrand.primaryLogoUrl ??
      defaults.globalSettings.primaryLogoUrl,
    monogramLogoUrl:
      raw.globalSettings?.monogramLogoUrl ??
      legacyBrand.monogramLogoUrl ??
      defaults.globalSettings.monogramLogoUrl,
    defaultOgImageUrl:
      raw.globalSettings?.defaultOgImageUrl ||
      legacyBrand.defaultOgImageUrl ||
      defaults.globalSettings.defaultOgImageUrl,
  };

  const pages: CmsWebsitePages = {
    home: {
      ...defaults.pages.home,
      ...(raw.pages?.home || {}),
      hero: {
        ...defaults.pages.home.hero,
        ...(raw.pages?.home?.hero || {}),
        positioningTag:
          raw.pages?.home?.hero?.positioningTag ||
          legacyBi.hero?.positioningTag ||
          defaults.pages.home.hero.positioningTag,
        act1Title:
          raw.pages?.home?.hero?.act1Title ||
          legacyBi.hero?.act1Title ||
          defaults.pages.home.hero.act1Title,
        act1Subtitle:
          raw.pages?.home?.hero?.act1Subtitle ||
          legacyBi.hero?.act1Subtitle ||
          defaults.pages.home.hero.act1Subtitle,
        act2Title:
          raw.pages?.home?.hero?.act2Title ||
          legacyBi.hero?.act2Title ||
          defaults.pages.home.hero.act2Title,
        act2Subtitle:
          raw.pages?.home?.hero?.act2Subtitle ||
          legacyBi.hero?.act2Subtitle ||
          defaults.pages.home.hero.act2Subtitle,
        act3Title:
          raw.pages?.home?.hero?.act3Title ||
          legacyBi.hero?.act3Title ||
          defaults.pages.home.hero.act3Title,
        act3Subtitle:
          raw.pages?.home?.hero?.act3Subtitle ||
          legacyBi.hero?.act3Subtitle ||
          defaults.pages.home.hero.act3Subtitle,
        ctaPrimaryLabel:
          raw.pages?.home?.hero?.ctaPrimaryLabel ||
          legacyBi.hero?.ctaPrimary ||
          defaults.pages.home.hero.ctaPrimaryLabel,
        ctaSecondaryLabel:
          raw.pages?.home?.hero?.ctaSecondaryLabel ||
          legacyBi.hero?.ctaSecondary ||
          defaults.pages.home.hero.ctaSecondaryLabel,
      },
      intro: {
        ...defaults.pages.home.intro,
        ...(raw.pages?.home?.intro || {}),
        heading:
          raw.pages?.home?.intro?.heading ||
          legacyBi.homeIntro?.heading ||
          defaults.pages.home.intro.heading,
        body:
          raw.pages?.home?.intro?.body ||
          legacyBi.homeIntro?.body ||
          defaults.pages.home.intro.body,
        philosophyCallout:
          raw.pages?.home?.intro?.philosophyCallout ||
          legacyBi.homeIntro?.philosophyCallout ||
          defaults.pages.home.intro.philosophyCallout,
      },
      showcase: {
        ...defaults.pages.home.showcase,
        ...(raw.pages?.home?.showcase || {}),
      },
      capabilities: {
        ...defaults.pages.home.capabilities,
        ...(raw.pages?.home?.capabilities || {}),
        heading:
          raw.pages?.home?.capabilities?.heading ||
          legacyBi.capabilities?.heading ||
          defaults.pages.home.capabilities.heading,
        note:
          raw.pages?.home?.capabilities?.note ||
          legacyBi.capabilities?.note ||
          defaults.pages.home.capabilities.note,
        items:
          raw.pages?.home?.capabilities?.items ||
          legacyBi.capabilities?.items ||
          defaults.pages.home.capabilities.items,
      },
      methodologyPreview: {
        ...defaults.pages.home.methodologyPreview,
        ...(raw.pages?.home?.methodologyPreview || {}),
      },
      contactBanner: {
        ...defaults.pages.home.contactBanner,
        ...(raw.pages?.home?.contactBanner || {}),
        heading:
          raw.pages?.home?.contactBanner?.heading ||
          legacyBi.contact?.heading ||
          defaults.pages.home.contactBanner.heading,
        subtitle:
          raw.pages?.home?.contactBanner?.subtitle ||
          legacyBi.contact?.subtitle ||
          defaults.pages.home.contactBanner.subtitle,
        ctaLabel:
          raw.pages?.home?.contactBanner?.ctaLabel ||
          legacyBi.contact?.cta ||
          defaults.pages.home.contactBanner.ctaLabel,
      },
    },
    work: {
      ...defaults.pages.work,
      ...(raw.pages?.work || {}),
      headerVisual: (() => {
        const hv = raw.pages?.work?.headerVisual;
        const defHv = defaults.pages.work.headerVisual!;
        const rawCards = Array.isArray(hv?.floatingCards)
          ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (hv.floatingCards as any[])
              .filter(
                (c) => c && typeof c.imageUrl === "string" && c.imageUrl.trim()
              )
              .map(
                (c, idx: number): HeroFloatingCardItem => ({
                  id: String(c.id || `work-float-${idx}`),
                  sourceType:
                    c.sourceType === "project" || c.sourceType === "custom"
                      ? c.sourceType
                      : "design",
                  ...(c.sourceId ? { sourceId: String(c.sourceId) } : {}),
                  imageUrl: String(c.imageUrl).trim(),
                  titleEn: typeof c.titleEn === "string" ? c.titleEn : "",
                  titleAr: typeof c.titleAr === "string" ? c.titleAr : "",
                  ...(typeof c.subtitleEn === "string"
                    ? { subtitleEn: c.subtitleEn }
                    : {}),
                  ...(typeof c.subtitleAr === "string"
                    ? { subtitleAr: c.subtitleAr }
                    : {}),
                  ...(typeof c.href === "string" && c.href.trim()
                    ? { href: c.href.trim() }
                    : {}),
                  visible: typeof c.visible === "boolean" ? c.visible : true,
                  sortOrder: typeof c.sortOrder === "number" ? c.sortOrder : idx,
                })
              )
              .sort((a, b) => a.sortOrder - b.sortOrder)
          : defHv.floatingCards;
        return {
          ...defHv,
          ...(hv || {}),
          imageUrl:
            typeof hv?.imageUrl === "string" && hv.imageUrl.trim()
              ? hv.imageUrl.trim()
              : defHv.imageUrl,
          focalX: typeof hv?.focalX === "number" ? hv.focalX : defHv.focalX,
          focalY: typeof hv?.focalY === "number" ? hv.focalY : defHv.focalY,
          mobileFocalY:
            typeof hv?.mobileFocalY === "number"
              ? hv.mobileFocalY
              : defHv.mobileFocalY,
          floatingCards: clampFloatingCardsList(rawCards),
          coverflowAnimation: {
            flipSpeedMs:
              typeof hv?.coverflowAnimation?.flipSpeedMs === "number"
                ? Math.max(200, Math.min(2000, hv.coverflowAnimation.flipSpeedMs))
                : 700,
            scrollDistanceVh:
              typeof hv?.coverflowAnimation?.scrollDistanceVh === "number"
                ? Math.max(95, Math.min(260, hv.coverflowAnimation.scrollDistanceVh))
                : 135,
            pauseCooldownMs:
              typeof hv?.coverflowAnimation?.pauseCooldownMs === "number"
                ? Math.max(0, Math.min(4000, hv.coverflowAnimation.pauseCooldownMs))
                : 900,
          },
        };
      })(),
    },
    about: {
      ...defaults.pages.about,
      ...(raw.pages?.about || {}),
    },
    methodology: {
      ...defaults.pages.methodology,
      ...(raw.pages?.methodology || {}),
      stages:
        Array.isArray(raw.pages?.methodology?.stages) &&
        raw.pages.methodology.stages.length > 0
          ? raw.pages.methodology.stages
          : defaults.pages.methodology.stages,
    },
    contact: {
      ...defaults.pages.contact,
      ...(raw.pages?.contact || {}),
      email:
        raw.pages?.contact?.email ??
        legacyBrand.contactEmail ??
        defaults.pages.contact.email,
    },
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const migratedProjects: CmsProject[] = Array.isArray(raw.projects)
    ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
      raw.projects.map((p: any, index: number): CmsProject => ({
        id: p.id || crypto.randomUUID(),
        slug: p.slug || `project-${index + 1}`,
        status: p.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
        sortOrder: typeof p.sortOrder === "number" ? p.sortOrder : index,
        featured: Boolean(p.featured),
        inShowcase: typeof p.inShowcase === "boolean" ? p.inShowcase : true,
        showcaseOrder:
          typeof p.showcaseOrder === "number" ? p.showcaseOrder : index,
        showcaseImages: Array.isArray(p.showcaseImages) ? p.showcaseImages : [],
        year: p.year || new Date().getFullYear().toString(),
        categorySlug:
          p.categorySlug ||
          String(p.categoryEn || "brand-identity")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-"),
        categoryEn: p.categoryEn || "Brand Identity",
        categoryAr: p.categoryAr || "الهوية البصرية",
        clientEn: p.clientEn || "",
        clientAr: p.clientAr || "",
        industryEn: p.industryEn || "",
        industryAr: p.industryAr || "",
        titleEn: p.titleEn || "Untitled Project",
        titleAr: p.titleAr || "مشروع بدون عنوان",
        summaryEn: p.summaryEn || "",
        summaryAr: p.summaryAr || "",
        descriptionEn: p.descriptionEn || "",
        descriptionAr: p.descriptionAr || "",
        challengeEn: p.challengeEn || "",
        challengeAr: p.challengeAr || "",
        researchEn: p.researchEn || "",
        researchAr: p.researchAr || "",
        conceptEn: p.conceptEn || "",
        conceptAr: p.conceptAr || "",
        creativeDirectionEn: p.creativeDirectionEn || "",
        creativeDirectionAr: p.creativeDirectionAr || "",
        artDirectionEn: p.artDirectionEn || "",
        artDirectionAr: p.artDirectionAr || "",
        executionEn: p.executionEn || "",
        executionAr: p.executionAr || "",
        resultsEn: p.resultsEn || "",
        resultsAr: p.resultsAr || "",
        servicesEn: Array.isArray(p.servicesEn) ? p.servicesEn : [],
        servicesAr: Array.isArray(p.servicesAr) ? p.servicesAr : [],
        coverImageUrl: p.coverImageUrl || "",
        behanceUrl: p.behanceUrl || "",
        blocks: Array.isArray(p.blocks) ? p.blocks : [],
        seoTitleEn: p.seoTitleEn || "",
        seoTitleAr: p.seoTitleAr || "",
        seoDescEn: p.seoDescEn || "",
        seoDescAr: p.seoDescAr || "",
        ogImageUrl: p.ogImageUrl || "",
        createdAt: p.createdAt || defaults.updatedAt,
        updatedAt: p.updatedAt || defaults.updatedAt,
      }))
    : [];

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const migratedCategories: CmsCategory[] = Array.isArray(raw.categories)
    ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
      raw.categories.map((c: any, idx: number) => ({
        id: c.id || `cat-${idx}`,
        slug:
          c.slug ||
          String(c.nameEn || `category-${idx}`)
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-"),
        nameEn: c.nameEn || "Category",
        nameAr: c.nameAr || "تصنيف",
        visible: typeof c.visible === "boolean" ? c.visible : true,
        sortOrder: typeof c.sortOrder === "number" ? c.sortOrder : idx,
      }))
    : defaults.categories;

  const heroConfig = raw.heroConfig
    ? {
        ...defaults.heroConfig,
        ...raw.heroConfig,
        showTelemetryHud: false,
      }
    : defaults.heroConfig;

  const rawGf = raw.bookingConfig?.googleForm;
  const bookingConfig: CmsBookingConfig = {
    studioEmail:
      typeof raw.bookingConfig?.studioEmail === "string"
        ? raw.bookingConfig.studioEmail.trim()
        : "",
    bookingClosed: Boolean(raw.bookingConfig?.bookingClosed),
    slotDurationMinutes:
      raw.bookingConfig?.slotDurationMinutes === 60 ? 60 : 30,
    ...(raw.bookingConfig?.weeklySchedule
      ? { weeklySchedule: raw.bookingConfig.weeklySchedule }
      : {}),
    dateExceptions: Array.isArray(raw.bookingConfig?.dateExceptions)
      ? raw.bookingConfig.dateExceptions
      : [],
    blockedDates: Array.isArray(raw.bookingConfig?.blockedDates)
      ? raw.bookingConfig.blockedDates
      : [],
    blockedTimeSlots: Array.isArray(raw.bookingConfig?.blockedTimeSlots)
      ? raw.bookingConfig.blockedTimeSlots
      : [],
    googleForm: {
      formResponseUrl:
        typeof rawGf?.formResponseUrl === "string"
          ? rawGf.formResponseUrl.trim()
          : "",
      entryFullName:
        typeof rawGf?.entryFullName === "string"
          ? rawGf.entryFullName.trim()
          : "",
      entryWhatsapp:
        typeof rawGf?.entryWhatsapp === "string"
          ? rawGf.entryWhatsapp.trim()
          : "",
      entryServiceType:
        typeof rawGf?.entryServiceType === "string"
          ? rawGf.entryServiceType.trim()
          : "",
      entryBudget:
        typeof rawGf?.entryBudget === "string"
          ? rawGf.entryBudget.trim()
          : "",
      entryDayAndTime:
        typeof rawGf?.entryDayAndTime === "string"
          ? rawGf.entryDayAndTime.trim()
          : "",
      entryDescription:
        typeof rawGf?.entryDescription === "string"
          ? rawGf.entryDescription.trim()
          : "",
      entryClientEmail:
        typeof rawGf?.entryClientEmail === "string"
          ? rawGf.entryClientEmail.trim()
          : "",
      entrySiteLanguage:
        typeof rawGf?.entrySiteLanguage === "string"
          ? rawGf.entrySiteLanguage.trim()
          : "",
    },
  };

  const rawAr = raw.autoReplyConfig;
  const mergedTemplates = DEFAULT_SERVICE_EMAIL_TEMPLATES.map((defTpl) => {
    const existing = Array.isArray(rawAr?.templates)
      ? rawAr.templates.find(
          (t: { serviceId?: string }) => t?.serviceId === defTpl.serviceId
        )
      : undefined;
    if (!existing) return { ...defTpl };
    return {
      ...defTpl,
      subjectEn:
        typeof existing.subjectEn === "string"
          ? existing.subjectEn
          : defTpl.subjectEn,
      subjectAr:
        typeof existing.subjectAr === "string"
          ? existing.subjectAr
          : defTpl.subjectAr,
      bodyEn:
        typeof existing.bodyEn === "string" ? existing.bodyEn : defTpl.bodyEn,
      bodyAr:
        typeof existing.bodyAr === "string" ? existing.bodyAr : defTpl.bodyAr,
      headerImageUrl:
        typeof existing.headerImageUrl === "string"
          ? existing.headerImageUrl.trim()
          : "",
      overlayOpacity:
        typeof existing.overlayOpacity === "number"
          ? Math.max(0.3, Math.min(0.9, existing.overlayOpacity))
          : defTpl.overlayOpacity,
      enabled:
        typeof existing.enabled === "boolean" ? existing.enabled : true,
    };
  });

  const autoReplyConfig = {
    enabled: Boolean(rawAr?.enabled),
    endpointUrl:
      typeof rawAr?.endpointUrl === "string" ? rawAr.endpointUrl.trim() : "",
    fromEmail:
      typeof rawAr?.fromEmail === "string" && rawAr.fromEmail.trim()
        ? rawAr.fromEmail.trim()
        : STUDIO_FROM_EMAIL,
    fromName:
      typeof rawAr?.fromName === "string" && rawAr.fromName.trim()
        ? rawAr.fromName.trim()
        : STUDIO_FROM_NAME,
    templates: mergedTemplates.length
      ? mergedTemplates
      : DEFAULT_AUTO_REPLY_CONFIG.templates,
  };

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    updatedAt: raw.updatedAt || defaults.updatedAt,
    globalSettings,
    bookingConfig,
    autoReplyConfig,
    ...(raw.showcaseMotion ? { showcaseMotion: raw.showcaseMotion } : {}),
    ...(raw.interactionConfig ? { interactionConfig: raw.interactionConfig } : {}),
    ...(Array.isArray(raw.designs) ? { designs: raw.designs } : {}),
    ...(Array.isArray(raw.stackedCards)
      ? { stackedCards: raw.stackedCards }
      : {}),
    ...(Array.isArray(raw.mentors) ? { mentors: raw.mentors } : {}),
    ...(Array.isArray(raw.caseStudies) ? { caseStudies: raw.caseStudies } : {}),
    pages,
    heroConfig,
    categories: migratedCategories,
    projects: migratedProjects.sort((a, b) => a.sortOrder - b.sortOrder),
    media: Array.isArray(raw.media) && raw.media.length > 0 ? raw.media : defaults.media,
    activity:
      Array.isArray(raw.activity) && raw.activity.length > 0
        ? raw.activity
        : defaults.activity,
  };
}

export async function readCmsStore(): Promise<CmsStoreData> {
  try {
    const rawText = await fs.readFile(CMS_DATA_PATH, "utf8");
    const parsed = JSON.parse(rawText);
    const normalized = normalizeAndMigrateStore(parsed);
    if (parsed.schemaVersion !== CURRENT_SCHEMA_VERSION) {
      await writeCmsStore(normalized);
    }
    return normalized;
  } catch {
    const seed = buildInitialSeedData();
    await writeCmsStore(seed);
    return seed;
  }
}

export async function writeCmsStore(data: CmsStoreData): Promise<void> {
  await fs.mkdir(CMS_STORAGE_DIR, { recursive: true });
  const updated: CmsStoreData = {
    ...data,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
  };
  const tmpPath = `${CMS_DATA_PATH}.tmp.${crypto.randomBytes(3).toString("hex")}`;
  await fs.writeFile(tmpPath, JSON.stringify(updated, null, 2), "utf8");
  await fs.rename(tmpPath, CMS_DATA_PATH);
}

export function appendActivity(
  store: CmsStoreData,
  action: string,
  detail: string
): CmsActivityEntry[] {
  const entry: CmsActivityEntry = {
    id: crypto.randomUUID(),
    action,
    detail,
    createdAt: new Date().toISOString(),
  };
  return [entry, ...store.activity].slice(0, 30);
}

function sanitizeSlug(rawSlug: string, fallbackTitle: string): string {
  const base = (rawSlug || fallbackTitle || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || `project-${Date.now()}`;
}

export async function createCmsProject(
  input: Omit<CmsProject, "id" | "createdAt" | "updatedAt">
): Promise<CmsProject> {
  const store = await readCmsStore();
  const now = new Date().toISOString();
  const slugBase = sanitizeSlug(input.slug, input.titleEn);
  const duplicate = store.projects.some((p) => p.slug === slugBase);
  const uniqueSlug = duplicate
    ? `${slugBase}-${crypto.randomBytes(2).toString("hex")}`
    : slugBase;

  const project: CmsProject = {
    ...input,
    id: crypto.randomUUID(),
    slug: uniqueSlug,
    sortOrder:
      typeof input.sortOrder === "number"
        ? input.sortOrder
        : store.projects.length,
    showcaseOrder:
      typeof input.showcaseOrder === "number"
        ? input.showcaseOrder
        : store.projects.length,
    blocks: (input.blocks || []).map((b, idx) => ({ ...b, sortOrder: idx })),
    createdAt: now,
    updatedAt: now,
  };

  store.projects = [
    project,
    ...store.projects.map((p, i) => ({ ...p, sortOrder: i + 1 })),
  ];
  store.activity = appendActivity(
    store,
    "Project Created",
    `${project.titleEn} (${project.status})`
  );
  await writeCmsStore(store);
  return project;
}

export async function updateCmsProject(
  id: string,
  patch: Partial<Omit<CmsProject, "id" | "createdAt">>
): Promise<CmsProject | null> {
  const store = await readCmsStore();
  const idx = store.projects.findIndex((p) => p.id === id);
  if (idx === -1) return null;

  const current = store.projects[idx];
  let nextSlug = current.slug;
  if (typeof patch.slug === "string" && patch.slug.trim()) {
    const clean = sanitizeSlug(patch.slug, patch.titleEn || current.titleEn);
    const conflict = store.projects.some(
      (p) => p.id !== id && p.slug === clean
    );
    nextSlug = conflict
      ? `${clean}-${crypto.randomBytes(2).toString("hex")}`
      : clean;
  }

  const updated: CmsProject = {
    ...current,
    ...patch,
    id,
    slug: nextSlug,
    blocks: Array.isArray(patch.blocks)
      ? patch.blocks.map((b, i) => ({ ...b, sortOrder: i }))
      : current.blocks,
    updatedAt: new Date().toISOString(),
  };

  store.projects[idx] = updated;
  store.projects.sort((a, b) => a.sortOrder - b.sortOrder);
  store.activity = appendActivity(
    store,
    "Project Updated",
    `${updated.titleEn} (${updated.status})`
  );
  await writeCmsStore(store);
  return updated;
}

export async function duplicateCmsProject(
  id: string
): Promise<CmsProject | null> {
  const store = await readCmsStore();
  const source = store.projects.find((p) => p.id === id);
  if (!source) return null;

  const now = new Date().toISOString();
  const copySlug = `${source.slug}-copy-${crypto.randomBytes(2).toString("hex")}`;

  const duplicated: CmsProject = {
    ...structuredClone(source),
    id: crypto.randomUUID(),
    slug: copySlug,
    status: "DRAFT",
    titleEn: `${source.titleEn} (Copy)`,
    titleAr: `${source.titleAr} (نسخة)`,
    sortOrder: store.projects.length,
    showcaseOrder: store.projects.length,
    blocks: source.blocks.map((b, idx) => ({
      ...structuredClone(b),
      id: `block-${crypto.randomUUID().slice(0, 8)}`,
      sortOrder: idx,
    })),
    createdAt: now,
    updatedAt: now,
  };

  store.projects.push(duplicated);
  store.activity = appendActivity(
    store,
    "Project Duplicated",
    `${source.titleEn} → ${duplicated.titleEn}`
  );
  await writeCmsStore(store);
  return duplicated;
}

export async function reorderCmsProjects(
  orderedIds: string[],
  mode: "portfolio" | "showcase" = "portfolio"
): Promise<void> {
  const store = await readCmsStore();
  const orderMap = new Map(orderedIds.map((id, idx) => [id, idx]));

  store.projects = store.projects.map((proj) => {
    const nextIdx = orderMap.get(proj.id);
    if (typeof nextIdx !== "number") return proj;
    return mode === "showcase"
      ? { ...proj, showcaseOrder: nextIdx }
      : { ...proj, sortOrder: nextIdx };
  });

  store.projects.sort((a, b) => a.sortOrder - b.sortOrder);
  store.activity = appendActivity(
    store,
    "Projects Reordered",
    `Updated ${mode} display order.`
  );
  await writeCmsStore(store);
}

export async function deleteCmsProject(id: string): Promise<boolean> {
  const store = await readCmsStore();
  const target = store.projects.find((p) => p.id === id);
  if (!target) return false;

  store.projects = store.projects
    .filter((p) => p.id !== id)
    .map((p, idx) => ({ ...p, sortOrder: idx }));
  store.activity = appendActivity(store, "Project Deleted", target.titleEn);
  await writeCmsStore(store);
  return true;
}

export async function registerUploadedMedia(
  item: Omit<CmsMediaItem, "id" | "createdAt">
): Promise<CmsMediaItem> {
  const store = await readCmsStore();
  const created: CmsMediaItem = {
    ...item,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  store.media = [created, ...store.media];
  store.activity = appendActivity(
    store,
    "Media Uploaded",
    `${created.filename} (${created.category})`
  );
  await writeCmsStore(store);
  return created;
}

export function getSystemIntegrationStatus(): SystemIntegrationStatus {
  const dbUrl = process.env.DATABASE_URL || "";
  const postgresConfigured =
    dbUrl.startsWith("postgres://") ||
    (dbUrl.startsWith("postgresql://") &&
      !dbUrl.includes("USER:PASSWORD@HOST"));

  const cloudStorageConfigured = Boolean(
    process.env.STORAGE_DRIVER === "r2" &&
      process.env.R2_ACCOUNT_ID &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.R2_BUCKET_NAME
  );

  return {
    localStoreActive: true,
    localStorePath: "storage/cms/cms-data.json",
    localUploadsActive: true,
    postgresConfigured,
    cloudStorageConfigured,
    publicSiteBoundToCms: true,
  };
}
