import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DEFAULT_SERVICE_EMAIL_TEMPLATES,
  findServiceTemplate,
  renderServiceAutoReplyEmail,
  resolveHeaderImageUrl,
  STUDIO_FROM_EMAIL,
} from "./service-templates.ts";

describe("Per-Service Auto-Reply Email Templates", () => {
  it("provides ready bilingual templates for all 8 studio services", () => {
    const ids = DEFAULT_SERVICE_EMAIL_TEMPLATES.map((t) => t.serviceId);
    assert.deepEqual(ids, [
      "consultation",
      "course",
      "brand-identity",
      "social-media",
      "logo-design",
      "art-direction",
      "web-design",
      "other",
    ]);
    for (const tpl of DEFAULT_SERVICE_EMAIL_TEMPLATES) {
      assert.ok(tpl.subjectEn.trim().length > 0);
      assert.ok(tpl.subjectAr.trim().length > 0);
      assert.ok(tpl.bodyEn.includes("{{name}}"));
      assert.ok(tpl.bodyAr.includes("{{name}}"));
    }
  });

  it("renders matching English LTR and Arabic RTL HTML with header image overlay and studio sender", () => {
    const tpl = {
      ...findServiceTemplate(DEFAULT_SERVICE_EMAIL_TEMPLATES, "consultation"),
      headerImageUrl: "/uploads/site/hero-editorial-1920w.webp",
      overlayOpacity: 0.7,
    };

    const enEmail = renderServiceAutoReplyEmail({
      template: tpl,
      locale: "en",
      vars: {
        name: "Sara Mansour",
        service: "Consultation",
        dateTime: "Sunday, Dec 27 - 7:00 PM (Africa/Cairo)",
        budget: "25,000 EGP",
        whatsapp: "+20 1001234567",
      },
    });
    assert.ok(enEmail.subject.includes("consultation"));
    assert.ok(enEmail.htmlBody.includes('dir="ltr"'));
    assert.ok(enEmail.htmlBody.includes("Sara Mansour"));
    assert.ok(enEmail.htmlBody.includes("https://portfolio.mostafakamshka.online/uploads/site/hero-editorial-1920w.webp"));
    assert.ok(enEmail.htmlBody.includes(STUDIO_FROM_EMAIL));

    const arEmail = renderServiceAutoReplyEmail({
      template: tpl,
      locale: "ar",
      vars: {
        name: "أحمد علي",
        service: "استشارة إبداعية",
        dateTime: "الأحد، ٢٧ ديسمبر - ٧:٠٠ م (Africa/Cairo)",
        budget: "15000 جنيه",
        whatsapp: "+20 1019876543",
      },
    });
    assert.ok(arEmail.htmlBody.includes('dir="rtl"'));
    assert.ok(arEmail.htmlBody.includes("أحمد علي"));
    assert.ok(arEmail.htmlBody.includes("استشارة إبداعية"));
    assert.ok(arEmail.htmlBody.includes(STUDIO_FROM_EMAIL));
  });

  it("resolves relative image paths to absolute URLs for email clients", () => {
    assert.equal(
      resolveHeaderImageUrl("/uploads/site/bg.webp", "https://portfolio.mostafakamshka.online"),
      "https://portfolio.mostafakamshka.online/uploads/site/bg.webp"
    );
    assert.equal(
      resolveHeaderImageUrl("https://cdn.example.com/header.png"),
      "https://cdn.example.com/header.png"
    );
    assert.equal(resolveHeaderImageUrl(""), "");
  });
});
