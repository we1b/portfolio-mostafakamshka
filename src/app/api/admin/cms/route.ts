import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getVerifiedAdminSession } from "@/lib/auth/admin-auth";
import {
  appendActivity,
  getSystemIntegrationStatus,
  readCmsStore,
  writeCmsStore,
} from "@/lib/cms/local-store";
import {
  categorySchema,
  heroConfigUpdateSchema,
} from "@/lib/validations/cms";
import type {
  CmsAboutPageContent,
  CmsContactPageContent,
  CmsGlobalSettings,
  CmsHomePageContent,
  CmsMethodologyPageContent,
  CmsWorkPageContent,
} from "@/types/cms";

export async function GET() {
  const session = await getVerifiedAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const store = await readCmsStore();
  const status = getSystemIntegrationStatus();

  return NextResponse.json({
    session: { email: session.email, expiresAt: session.expiresAt },
    store,
    status,
  });
}

export async function PATCH(req: NextRequest) {
  const session = await getVerifiedAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: {
    section?:
      | "globalSettings"
      | "pageHome"
      | "pageWork"
      | "pageAbout"
      | "pageMethodology"
      | "pageContact"
      | "heroConfig"
      | "categories";
    payload?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const store = await readCmsStore();

  switch (body.section) {
    case "globalSettings": {
      const nextGlobal = body.payload as CmsGlobalSettings | undefined;
      if (!nextGlobal || !nextGlobal.studioNameEn || !nextGlobal.studioNameAr) {
        return NextResponse.json(
          { error: "Studio name in both English and Arabic is required." },
          { status: 400 }
        );
      }
      store.globalSettings = nextGlobal;
      store.activity = appendActivity(
        store,
        "Global Settings Saved",
        "Updated header navigation, footer, logos, social links, and default SEO."
      );
      await writeCmsStore(store);
      return NextResponse.json({ ok: true, store });
    }

    case "pageHome": {
      const home = body.payload as CmsHomePageContent | undefined;
      if (!home || !home.hero || !home.intro || !home.showcase) {
        return NextResponse.json(
          { error: "Invalid Home page content structure." },
          { status: 400 }
        );
      }
      store.pages.home = home;
      // Keep heroConfig textBeats synchronized with Home Hero copy
      if (store.heroConfig.textBeats.length >= 3) {
        store.heroConfig.textBeats[0] = {
          ...store.heroConfig.textBeats[0],
          labelEn: home.hero.act1Label.en,
          labelAr: home.hero.act1Label.ar,
          eyebrowEn: home.hero.act1Eyebrow.en,
          eyebrowAr: home.hero.act1Eyebrow.ar,
          titleEn: home.hero.act1Title.en,
          titleAr: home.hero.act1Title.ar,
          subtitleEn: home.hero.act1Subtitle.en,
          subtitleAr: home.hero.act1Subtitle.ar,
        };
        store.heroConfig.textBeats[1] = {
          ...store.heroConfig.textBeats[1],
          labelEn: home.hero.act2Label.en,
          labelAr: home.hero.act2Label.ar,
          eyebrowEn: home.hero.act2Eyebrow.en,
          eyebrowAr: home.hero.act2Eyebrow.ar,
          titleEn: home.hero.act2Title.en,
          titleAr: home.hero.act2Title.ar,
          subtitleEn: home.hero.act2Subtitle.en,
          subtitleAr: home.hero.act2Subtitle.ar,
        };
        store.heroConfig.textBeats[2] = {
          ...store.heroConfig.textBeats[2],
          labelEn: home.hero.act3Label.en,
          labelAr: home.hero.act3Label.ar,
          eyebrowEn: home.hero.act3Eyebrow.en,
          eyebrowAr: home.hero.act3Eyebrow.ar,
          titleEn: home.hero.act3Title.en,
          titleAr: home.hero.act3Title.ar,
          subtitleEn: home.hero.act3Subtitle.en,
          subtitleAr: home.hero.act3Subtitle.ar,
        };
      }
      store.activity = appendActivity(
        store,
        "Home Page Updated",
        "Saved bilingual Home hero, showcase, capabilities, and sections."
      );
      await writeCmsStore(store);
      return NextResponse.json({ ok: true, store });
    }

    case "pageWork": {
      const work = body.payload as CmsWorkPageContent | undefined;
      if (!work || !work.heading) {
        return NextResponse.json(
          { error: "Invalid Work page payload." },
          { status: 400 }
        );
      }
      store.pages.work = work;
      store.activity = appendActivity(
        store,
        "Work Page Updated",
        "Saved Work archive headings, filter settings, and showcase visibility."
      );
      await writeCmsStore(store);
      return NextResponse.json({ ok: true, store });
    }

    case "pageAbout": {
      const about = body.payload as CmsAboutPageContent | undefined;
      if (!about || !about.heading) {
        return NextResponse.json(
          { error: "Invalid About page payload." },
          { status: 400 }
        );
      }
      store.pages.about = about;
      store.activity = appendActivity(
        store,
        "About Page Updated",
        "Saved bilingual biography, portrait, highlights, and visual sections."
      );
      await writeCmsStore(store);
      return NextResponse.json({ ok: true, store });
    }

    case "pageMethodology": {
      const methodology = body.payload as CmsMethodologyPageContent | undefined;
      if (!methodology || !Array.isArray(methodology.stages)) {
        return NextResponse.json(
          { error: "Invalid Methodology page payload." },
          { status: 400 }
        );
      }
      store.pages.methodology = {
        ...methodology,
        stages: methodology.stages.map((st, idx) => ({
          ...st,
          sortOrder: idx,
        })),
      };
      store.activity = appendActivity(
        store,
        "Methodology Page Updated",
        `Saved ${methodology.stages.length} creative methodology stages.`
      );
      await writeCmsStore(store);
      return NextResponse.json({ ok: true, store });
    }

    case "pageContact": {
      const contact = body.payload as CmsContactPageContent | undefined;
      if (!contact || !contact.heading) {
        return NextResponse.json(
          { error: "Invalid Contact page payload." },
          { status: 400 }
        );
      }
      store.pages.contact = contact;
      store.activity = appendActivity(
        store,
        "Contact Page Updated",
        "Saved bilingual Contact copy, email, and availability status."
      );
      await writeCmsStore(store);
      return NextResponse.json({ ok: true, store });
    }

    case "heroConfig": {
      const parsed = heroConfigUpdateSchema.safeParse(body.payload);
      if (!parsed.success) {
        return NextResponse.json(
          {
            error:
              parsed.error.issues[0]?.message || "Invalid hero configuration",
          },
          { status: 400 }
        );
      }
      store.heroConfig = {
        ...store.heroConfig,
        ...parsed.data,
        showTelemetryHud: false,
      };
      store.activity = appendActivity(
        store,
        "Hero Photography Updated",
        `Saved ${parsed.data.scenes.length} hero photograph scene(s).`
      );
      await writeCmsStore(store);
      return NextResponse.json({ ok: true, store });
    }

    case "categories": {
      const parsed = z.array(categorySchema).safeParse(body.payload);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Invalid categories list" },
          { status: 400 }
        );
      }
      store.categories = parsed.data.map((c, idx) => ({
        ...c,
        sortOrder: idx,
      }));
      store.activity = appendActivity(
        store,
        "Project Categories Updated",
        `Saved ${parsed.data.length} project categories.`
      );
      await writeCmsStore(store);
      return NextResponse.json({ ok: true, store });
    }

    default:
      return NextResponse.json(
        { error: "Unknown CMS update section" },
        { status: 400 }
      );
  }
}
