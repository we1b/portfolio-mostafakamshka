"use client";

import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Plus,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import { BilingualField, TextInput } from "./BilingualField";
import { FieldHelp, useAdminLang } from "./AdminLangContext";
import { cn } from "@/lib/utils";
import type {
  CmsCategory,
  CmsGlobalSettings,
  CmsMediaCategory,
  CmsWebsitePages,
  EnglishDisplayFontOption,
} from "@/types/cms";

type PageSubTab =
  | "home"
  | "work"
  | "about"
  | "methodology"
  | "contact"
  | "global";

interface WebsitePagesEditorProps {
  pages: CmsWebsitePages;
  globalSettings: CmsGlobalSettings;
  categories: CmsCategory[];
  busy: boolean;
  onUploadSingle: (
    file: File,
    category: CmsMediaCategory
  ) => Promise<string | null>;
  onSaveSection: (
    section:
      | "globalSettings"
      | "pageHome"
      | "pageWork"
      | "pageAbout"
      | "pageMethodology"
      | "pageContact"
      | "categories",
    payload: unknown,
    label: string
  ) => Promise<void>;
  onOpenHeroPhotosTab: () => void;
}

export function WebsitePagesEditor({
  pages,
  globalSettings,
  categories,
  busy,
  onUploadSingle,
  onSaveSection,
  onOpenHeroPhotosTab,
}: WebsitePagesEditorProps) {
  const { t } = useAdminLang();
  const [subTab, setSubTab] = useState<PageSubTab>("home");

  const [homeForm, setHomeForm] = useState(pages.home);
  const [workForm, setWorkForm] = useState(pages.work);
  const [aboutForm, setAboutForm] = useState(pages.about);
  const [methodologyForm, setMethodologyForm] = useState(pages.methodology);
  const [contactForm, setContactForm] = useState(pages.contact);
  const [globalForm, setGlobalForm] = useState(globalSettings);
  const [categoriesForm, setCategoriesForm] = useState(categories);

  const tabs: Array<{ id: PageSubTab; label: string }> = [
    { id: "home", label: t("Home Page", "الصفحة الرئيسية") },
    { id: "work", label: t("Work & Categories", "الأعمال والتصنيفات") },
    { id: "about", label: t("About Page", "صفحة من أنا") },
    { id: "methodology", label: t("Methodology (7 Stages)", "المنهجية (٧ مراحل)") },
    { id: "contact", label: t("Contact Page", "صفحة التواصل") },
    { id: "global", label: t("Global Settings & Logos", "الإعدادات العامة والشعارات") },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
          {t("Complete Website Content Management", "إدارة محتوى صفحات الموقع بالكامل")}
        </p>
        <h1 className="mt-1 text-2xl font-bold text-brand-white">
          {t("Website Pages & Global Settings", "صفحات الموقع والإعدادات العامة")}
        </h1>
        <FieldHelp
          en="Edit bilingual text, sections, categories, social links, and global SEO settings across every public page."
          ar="عدّل النصوص والأقسام والتصنيفات وروابط السوشيال ميديا وإعدادات السيو لكل صفحات الموقع."
        />
      </div>

      {/* Page Selector Pills */}
      <div className="flex flex-wrap gap-2 border-b border-brand-white/12 pb-4">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={cn(
              "rounded-full px-4 py-2 text-xs font-semibold transition-colors",
              subTab === t.id
                ? "bg-brand-indigo text-brand-white ring-1 ring-brand-electric"
                : "bg-brand-white/[0.04] text-brand-white/75 hover:text-brand-white"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ====================================================================
          1. HOME PAGE EDITOR
          ==================================================================== */}
      {subTab === "home" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onOpenHeroPhotosTab}
              className="rounded-full border border-brand-electric/50 bg-brand-indigo/40 px-4 py-2 text-xs font-semibold text-brand-sky hover:bg-brand-electric hover:text-brand-white"
            >
              {t(
                "Manage Hero Photography & Image Sequence →",
                "إدارة صور الهيرو وتسلسل المشاهد ←"
              )}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() =>
                onSaveSection("pageHome", homeForm, t("Home Page Content", "محتوى الصفحة الرئيسية"))
              }
              className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-6 py-2.5 text-xs font-semibold text-brand-white hover:bg-brand-electric disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{t("Save Home Page", "حفظ الصفحة الرئيسية")}</span>
            </button>
          </div>

          {/* Hero Text & CTAs */}
          <div className="space-y-4 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-6">
            <h2 className="text-sm font-bold text-brand-sky">
              {t("Hero Headings, Scroll Acts & CTAs", "عناوين الهيرو ومشاهد التمرير والأزرار")}
            </h2>
            <FieldHelp
              en="Controls the main headlines, scroll-triggered story acts, and primary action buttons at the top of the home page."
              ar="يتحكم في العناوين الرئيسية ومشاهد التمرير وأزرار الإجراءات في أعلى الصفحة الرئيسية."
            />
            <BilingualField
              label="Top Positioning Strip"
              value={homeForm.hero.positioningTag}
              onChange={(v) =>
                setHomeForm((p) => ({
                  ...p,
                  hero: { ...p.hero, positioningTag: v },
                }))
              }
            />
            <BilingualField
              label="Scroll Cue Text"
              value={homeForm.hero.scrollCue}
              onChange={(v) =>
                setHomeForm((p) => ({
                  ...p,
                  hero: { ...p.hero, scrollCue: v },
                }))
              }
            />

            <div className="border-t border-brand-white/10 pt-4">
              <p className="mb-3 text-xs font-bold text-brand-white">
                Act 01 (Initial Fullscreen Scene)
              </p>
              <div className="space-y-3">
                <BilingualField
                  label="Act 01 Headline"
                  value={homeForm.hero.act1Title}
                  onChange={(v) =>
                    setHomeForm((p) => ({
                      ...p,
                      hero: { ...p.hero, act1Title: v },
                    }))
                  }
                />
                <BilingualField
                  label="Act 01 Description"
                  multiline
                  value={homeForm.hero.act1Subtitle}
                  onChange={(v) =>
                    setHomeForm((p) => ({
                      ...p,
                      hero: { ...p.hero, act1Subtitle: v },
                    }))
                  }
                />
              </div>
            </div>

            <div className="border-t border-brand-white/10 pt-4">
              <p className="mb-3 text-xs font-bold text-brand-white">
                Act 02 (Mid-Scroll Creative Direction)
              </p>
              <div className="space-y-3">
                <BilingualField
                  label="Act 02 Headline"
                  value={homeForm.hero.act2Title}
                  onChange={(v) =>
                    setHomeForm((p) => ({
                      ...p,
                      hero: { ...p.hero, act2Title: v },
                    }))
                  }
                />
                <BilingualField
                  label="Act 02 Description"
                  multiline
                  value={homeForm.hero.act2Subtitle}
                  onChange={(v) =>
                    setHomeForm((p) => ({
                      ...p,
                      hero: { ...p.hero, act2Subtitle: v },
                    }))
                  }
                />
              </div>
            </div>

            <div className="border-t border-brand-white/10 pt-4">
              <p className="mb-3 text-xs font-bold text-brand-white">
                Act 03 (Close-Up Portrait Scene)
              </p>
              <div className="space-y-3">
                <BilingualField
                  label="Act 03 Headline"
                  value={homeForm.hero.act3Title}
                  onChange={(v) =>
                    setHomeForm((p) => ({
                      ...p,
                      hero: { ...p.hero, act3Title: v },
                    }))
                  }
                />
                <BilingualField
                  label="Act 03 Description"
                  multiline
                  value={homeForm.hero.act3Subtitle}
                  onChange={(v) =>
                    setHomeForm((p) => ({
                      ...p,
                      hero: { ...p.hero, act3Subtitle: v },
                    }))
                  }
                />
              </div>
            </div>

            <div className="grid gap-4 border-t border-brand-white/10 pt-4 sm:grid-cols-2">
              <div className="space-y-3">
                <BilingualField
                  label="Primary CTA Label"
                  value={homeForm.hero.ctaPrimaryLabel}
                  onChange={(v) =>
                    setHomeForm((p) => ({
                      ...p,
                      hero: { ...p.hero, ctaPrimaryLabel: v },
                    }))
                  }
                />
                <TextInput
                  label="Primary CTA Destination"
                  value={homeForm.hero.ctaPrimaryHref}
                  onChange={(v) =>
                    setHomeForm((p) => ({
                      ...p,
                      hero: { ...p.hero, ctaPrimaryHref: v },
                    }))
                  }
                />
              </div>

              <div className="space-y-3">
                <BilingualField
                  label="Secondary CTA Label"
                  value={homeForm.hero.ctaSecondaryLabel}
                  onChange={(v) =>
                    setHomeForm((p) => ({
                      ...p,
                      hero: { ...p.hero, ctaSecondaryLabel: v },
                    }))
                  }
                />
                <TextInput
                  label="Secondary CTA Destination"
                  value={homeForm.hero.ctaSecondaryHref}
                  onChange={(v) =>
                    setHomeForm((p) => ({
                      ...p,
                      hero: { ...p.hero, ctaSecondaryHref: v },
                    }))
                  }
                />
              </div>
            </div>
          </div>

          {/* Personal Intro */}
          <div className="space-y-4 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-6">
            <h2 className="text-sm font-bold text-brand-sky">
              Personal Introduction Section
            </h2>
            <BilingualField
              label="Section Label"
              value={homeForm.intro.label}
              onChange={(v) =>
                setHomeForm((p) => ({
                  ...p,
                  intro: { ...p.intro, label: v },
                }))
              }
            />
            <BilingualField
              label="Main Heading"
              multiline
              value={homeForm.intro.heading}
              onChange={(v) =>
                setHomeForm((p) => ({
                  ...p,
                  intro: { ...p.intro, heading: v },
                }))
              }
            />
            <BilingualField
              label="Introduction Paragraph"
              multiline
              rows={4}
              value={homeForm.intro.body}
              onChange={(v) =>
                setHomeForm((p) => ({
                  ...p,
                  intro: { ...p.intro, body: v },
                }))
              }
            />
            <BilingualField
              label="Core Philosophy Quote"
              value={homeForm.intro.philosophyCallout}
              onChange={(v) =>
                setHomeForm((p) => ({
                  ...p,
                  intro: { ...p.intro, philosophyCallout: v },
                }))
              }
            />
          </div>

          {/* Interactive Showcase Copy */}
          <div className="space-y-4 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-brand-sky">
                Interactive Project Showcase Section
              </h2>
              <label className="inline-flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={homeForm.showcase.enabled}
                  onChange={(e) =>
                    setHomeForm((p) => ({
                      ...p,
                      showcase: { ...p.showcase, enabled: e.target.checked },
                    }))
                  }
                  className="accent-brand-orange"
                />
                <span>Enable on Homepage</span>
              </label>
            </div>
            <BilingualField
              label="Showcase Eyebrow"
              value={homeForm.showcase.label}
              onChange={(v) =>
                setHomeForm((p) => ({
                  ...p,
                  showcase: { ...p.showcase, label: v },
                }))
              }
            />
            <BilingualField
              label="Showcase Heading"
              value={homeForm.showcase.heading}
              onChange={(v) =>
                setHomeForm((p) => ({
                  ...p,
                  showcase: { ...p.showcase, heading: v },
                }))
              }
            />
            <BilingualField
              label="Showcase Subheading"
              multiline
              value={homeForm.showcase.subheading}
              onChange={(v) =>
                setHomeForm((p) => ({
                  ...p,
                  showcase: { ...p.showcase, subheading: v },
                }))
              }
            />
          </div>

          {/* Capabilities & Contact Banner */}
          <div className="space-y-4 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-6">
            <h2 className="text-sm font-bold text-brand-sky">
              Capabilities & Bottom Contact Invitation
            </h2>
            <BilingualField
              label="Capabilities Heading"
              value={homeForm.capabilities.heading}
              onChange={(v) =>
                setHomeForm((p) => ({
                  ...p,
                  capabilities: { ...p.capabilities, heading: v },
                }))
              }
            />
            {homeForm.capabilities.items.map((item, idx) => (
              <div
                key={item.id}
                className="space-y-3 rounded-xl border border-brand-white/10 bg-brand-charcoal/50 p-4"
              >
                <p className="text-xs font-bold text-brand-orange">
                  Capability #{idx + 1}
                </p>
                <BilingualField
                  label="Capability Title"
                  value={item.title}
                  onChange={(v) =>
                    setHomeForm((p) => ({
                      ...p,
                      capabilities: {
                        ...p.capabilities,
                        items: p.capabilities.items.map((c) =>
                          c.id === item.id ? { ...c, title: v } : c
                        ),
                      },
                    }))
                  }
                />
                <BilingualField
                  label="Capability Description"
                  multiline
                  value={item.description}
                  onChange={(v) =>
                    setHomeForm((p) => ({
                      ...p,
                      capabilities: {
                        ...p.capabilities,
                        items: p.capabilities.items.map((c) =>
                          c.id === item.id ? { ...c, description: v } : c
                        ),
                      },
                    }))
                  }
                />
              </div>
            ))}

            <div className="border-t border-brand-white/10 pt-4">
              <BilingualField
                label="Bottom Contact Heading"
                value={homeForm.contactBanner.heading}
                onChange={(v) =>
                  setHomeForm((p) => ({
                    ...p,
                    contactBanner: { ...p.contactBanner, heading: v },
                  }))
                }
              />
              <div className="mt-3">
                <BilingualField
                  label="Bottom Contact Subtitle"
                  multiline
                  value={homeForm.contactBanner.subtitle}
                  onChange={(v) =>
                    setHomeForm((p) => ({
                      ...p,
                      contactBanner: { ...p.contactBanner, subtitle: v },
                    }))
                  }
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          2. WORK PAGE & CATEGORIES MANAGER
          ==================================================================== */}
      {subTab === "work" && (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                onSaveSection("pageWork", workForm, "Work Page Settings")
              }
              className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-6 py-2.5 text-xs font-semibold text-brand-white hover:bg-brand-electric disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{t("Save Work Page", "حفظ صفحة الأعمال")}</span>
            </button>
          </div>

          <div className="space-y-4 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-6">
            <h2 className="text-sm font-bold text-brand-sky">
              {t("Work Archive Heading & Display Options", "عنوان صفحة الأعمال وخيارات العرض")}
            </h2>
            <FieldHelp
              en="Sets the title, intro, and filter button text for the public Work archive."
              ar="يحدد العنوان والوصف ونص زر تصفية الكل في صفحة الأعمال."
            />
            <BilingualField
              label="Eyebrow"
              value={workForm.eyebrow}
              onChange={(v) => setWorkForm((p) => ({ ...p, eyebrow: v }))}
            />
            <BilingualField
              label="Page Heading"
              value={workForm.heading}
              onChange={(v) => setWorkForm((p) => ({ ...p, heading: v }))}
            />
            <BilingualField
              label="Page Description"
              multiline
              value={workForm.description}
              onChange={(v) => setWorkForm((p) => ({ ...p, description: v }))}
            />
            <BilingualField
              label="“All” Filter Button Label"
              value={workForm.allFilterLabel}
              onChange={(v) =>
                setWorkForm((p) => ({ ...p, allFilterLabel: v }))
              }
            />

            <div className="flex flex-wrap gap-6 pt-2 text-xs">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={workForm.showCategoryFilters}
                  onChange={(e) =>
                    setWorkForm((p) => ({
                      ...p,
                      showCategoryFilters: e.target.checked,
                    }))
                  }
                  className="accent-brand-orange"
                />
                <span>Show Category Filter Tabs</span>
              </label>

              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={workForm.showInteractiveShowcase}
                  onChange={(e) =>
                    setWorkForm((p) => ({
                      ...p,
                      showInteractiveShowcase: e.target.checked,
                    }))
                  }
                  className="accent-brand-electric"
                />
                <span>Display Layered Interactive Showcase on Work Page</span>
              </label>
            </div>
          </div>

          {/* Project Categories Manager */}
          <div className="space-y-4 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-brand-sky">
                  Project Categories & Filters ({categoriesForm.length})
                </h2>
                <p className="text-xs text-brand-white/65">
                  Add, rename, reorder, or toggle visibility of portfolio
                  categories.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setCategoriesForm((prev) => [
                      ...prev,
                      {
                        id: `cat-${Date.now()}`,
                        slug: `category-${prev.length + 1}`,
                        nameEn: "New Category",
                        nameAr: "تصنيف جديد",
                        visible: true,
                        sortOrder: prev.length,
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-brand-electric px-4 py-2 text-xs font-semibold text-brand-sky hover:bg-brand-electric hover:text-brand-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Category</span>
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    onSaveSection(
                      "categories",
                      categoriesForm,
                      "Project Categories"
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-brand-electric px-4 py-2 text-xs font-semibold text-brand-white hover:bg-brand-orange"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Save Categories</span>
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {categoriesForm.map((cat, idx) => (
                <div
                  key={cat.id}
                  className="grid items-center gap-3 rounded-xl border border-brand-white/12 bg-brand-charcoal/70 p-3 sm:grid-cols-12"
                >
                  <input
                    type="text"
                    value={cat.nameEn}
                    onChange={(e) =>
                      setCategoriesForm((prev) =>
                        prev.map((c) =>
                          c.id === cat.id ? { ...c, nameEn: e.target.value } : c
                        )
                      )
                    }
                    placeholder="Category EN"
                    className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white sm:col-span-3"
                  />
                  <input
                    type="text"
                    dir="rtl"
                    value={cat.nameAr}
                    onChange={(e) =>
                      setCategoriesForm((prev) =>
                        prev.map((c) =>
                          c.id === cat.id ? { ...c, nameAr: e.target.value } : c
                        )
                      )
                    }
                    placeholder="التصنيف بالعربية"
                    className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white sm:col-span-3"
                  />
                  <input
                    type="text"
                    value={cat.slug}
                    onChange={(e) =>
                      setCategoriesForm((prev) =>
                        prev.map((c) =>
                          c.id === cat.id ? { ...c, slug: e.target.value } : c
                        )
                      )
                    }
                    placeholder="slug"
                    className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-sky sm:col-span-3"
                  />
                  <div className="flex items-center justify-end gap-2 sm:col-span-3">
                    <label className="inline-flex items-center gap-1 text-[11px]">
                      <input
                        type="checkbox"
                        checked={cat.visible}
                        onChange={(e) =>
                          setCategoriesForm((prev) =>
                            prev.map((c) =>
                              c.id === cat.id
                                ? { ...c, visible: e.target.checked }
                                : c
                            )
                          )
                        }
                        className="accent-brand-electric"
                      />
                      <span>Visible</span>
                    </label>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => {
                        const arr = [...categoriesForm];
                        [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
                        setCategoriesForm(
                          arr.map((c, i) => ({ ...c, sortOrder: i }))
                        );
                      }}
                      className="rounded p-1 hover:bg-brand-white/10 disabled:opacity-30"
                    >
                      <ChevronUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === categoriesForm.length - 1}
                      onClick={() => {
                        const arr = [...categoriesForm];
                        [arr[idx + 1], arr[idx]] = [arr[idx], arr[idx + 1]];
                        setCategoriesForm(
                          arr.map((c, i) => ({ ...c, sortOrder: i }))
                        );
                      }}
                      className="rounded p-1 hover:bg-brand-white/10 disabled:opacity-30"
                    >
                      <ChevronDown className="h-3.5 w-3.5" />
                    </button>
                    {categoriesForm.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setCategoriesForm((prev) =>
                            prev.filter((c) => c.id !== cat.id)
                          )
                        }
                        className="rounded p-1 text-brand-orange hover:bg-brand-orange/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          3. ABOUT PAGE EDITOR
          ==================================================================== */}
      {subTab === "about" && (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                onSaveSection("pageAbout", aboutForm, "About Page Content")
              }
              className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-6 py-2.5 text-xs font-semibold text-brand-white hover:bg-brand-electric disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{t("Save About Page", "حفظ صفحة من أنا")}</span>
            </button>
          </div>

          <div className="space-y-4 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-6">
            <BilingualField
              label="Eyebrow"
              value={aboutForm.eyebrow}
              onChange={(v) => setAboutForm((p) => ({ ...p, eyebrow: v }))}
            />
            <BilingualField
              label="Main Heading"
              multiline
              value={aboutForm.heading}
              onChange={(v) => setAboutForm((p) => ({ ...p, heading: v }))}
            />
            <BilingualField
              label="Lead Introduction"
              multiline
              rows={3}
              value={aboutForm.lead}
              onChange={(v) => setAboutForm((p) => ({ ...p, lead: v }))}
            />
            <BilingualField
              label="Full Biography"
              multiline
              rows={5}
              value={aboutForm.biography}
              onChange={(v) => setAboutForm((p) => ({ ...p, biography: v }))}
            />
            <BilingualField
              label="Philosophy Quote"
              value={aboutForm.philosophyQuote}
              onChange={(v) =>
                setAboutForm((p) => ({ ...p, philosophyQuote: v }))
              }
            />

            {/* Portrait Image */}
            <div className="rounded-xl border border-brand-white/12 bg-brand-charcoal/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-bold text-brand-sky">
                  About Portrait Photograph
                </p>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-brand-electric px-3 py-1.5 text-xs font-semibold text-brand-white hover:bg-brand-orange">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload Portrait</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (!f) return;
                      const url = await onUploadSingle(f, "general");
                      if (url) {
                        setAboutForm((p) => ({ ...p, portraitImageUrl: url }));
                      }
                    }}
                  />
                </label>
              </div>
              {aboutForm.portraitImageUrl && (
                <img
                  src={aboutForm.portraitImageUrl}
                  alt="About portrait"
                  className="mt-3 h-40 w-32 rounded-xl object-cover object-top"
                />
              )}
              <div className="mt-3">
                <BilingualField
                  label="Portrait Alt Text"
                  value={aboutForm.portraitAlt}
                  onChange={(v) =>
                    setAboutForm((p) => ({ ...p, portraitAlt: v }))
                  }
                />
              </div>
            </div>
          </div>

          {/* Visual Sections on About */}
          <div className="space-y-4 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-brand-sky">
                About Visual Sections ({aboutForm.visualSections.length})
              </h2>
              <button
                type="button"
                onClick={() =>
                  setAboutForm((p) => ({
                    ...p,
                    visualSections: [
                      ...p.visualSections,
                      {
                        id: `vsec-${Date.now()}`,
                        title: { en: "Studio Environment", ar: "بيئة الاستوديو" },
                        body: { en: "", ar: "" },
                        imageUrl: "",
                        imageAlt: { en: "", ar: "" },
                      },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-brand-electric px-4 py-1.5 text-xs font-semibold text-brand-sky hover:bg-brand-electric hover:text-brand-white"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Visual Section</span>
              </button>
            </div>

            {aboutForm.visualSections.map((sec) => (
              <div
                key={sec.id}
                className="space-y-3 rounded-xl border border-brand-white/12 bg-brand-charcoal/70 p-4"
              >
                <div className="flex items-center justify-between">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-brand-electric px-3 py-1.5 text-xs font-semibold text-brand-white hover:bg-brand-orange">
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload Section Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        e.target.value = "";
                        if (!f) return;
                        const url = await onUploadSingle(f, "general");
                        if (url) {
                          setAboutForm((p) => ({
                            ...p,
                            visualSections: p.visualSections.map((s) =>
                              s.id === sec.id ? { ...s, imageUrl: url } : s
                            ),
                          }));
                        }
                      }}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() =>
                      setAboutForm((p) => ({
                        ...p,
                        visualSections: p.visualSections.filter(
                          (s) => s.id !== sec.id
                        ),
                      }))
                    }
                    className="text-xs font-semibold text-brand-orange hover:underline"
                  >
                    Remove Section
                  </button>
                </div>

                {sec.imageUrl && (
                  <img
                    src={sec.imageUrl}
                    alt=""
                    className="h-36 rounded-lg object-cover"
                  />
                )}

                <BilingualField
                  label="Section Title"
                  value={sec.title}
                  onChange={(v) =>
                    setAboutForm((p) => ({
                      ...p,
                      visualSections: p.visualSections.map((s) =>
                        s.id === sec.id ? { ...s, title: v } : s
                      ),
                    }))
                  }
                />
                <BilingualField
                  label="Section Body"
                  multiline
                  rows={3}
                  value={sec.body}
                  onChange={(v) =>
                    setAboutForm((p) => ({
                      ...p,
                      visualSections: p.visualSections.map((s) =>
                        s.id === sec.id ? { ...s, body: v } : s
                      ),
                    }))
                  }
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ====================================================================
          4. CREATIVE METHODOLOGY PAGE (ALL 7 STAGES)
          ==================================================================== */}
      {subTab === "methodology" && (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                onSaveSection(
                  "pageMethodology",
                  methodologyForm,
                  "Creative Methodology (7 Stages)"
                )
              }
              className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-6 py-2.5 text-xs font-semibold text-brand-white hover:bg-brand-electric disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{t("Save Methodology Page", "حفظ صفحة المنهجية")}</span>
            </button>
          </div>

          <div className="space-y-4 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-6">
            <BilingualField
              label="Page Eyebrow"
              value={methodologyForm.eyebrow}
              onChange={(v) =>
                setMethodologyForm((p) => ({ ...p, eyebrow: v }))
              }
            />
            <BilingualField
              label="Page Heading"
              multiline
              value={methodologyForm.heading}
              onChange={(v) =>
                setMethodologyForm((p) => ({ ...p, heading: v }))
              }
            />
            <BilingualField
              label="Page Introduction"
              multiline
              rows={3}
              value={methodologyForm.introduction}
              onChange={(v) =>
                setMethodologyForm((p) => ({ ...p, introduction: v }))
              }
            />
          </div>

          {/* 7 Stages List */}
          <div className="space-y-4">
            {methodologyForm.stages.map((stage, idx) => (
              <div
                key={stage.id}
                className="space-y-4 rounded-2xl border border-brand-white/15 bg-brand-white/[0.03] p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-white/10 pb-3">
                  <span className="text-xs font-bold text-brand-orange">
                    Stage {stage.numberLabelEn} — {stage.title.en}
                  </span>

                  <div className="flex items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-brand-electric/45 px-2.5 py-1 text-[11px] font-semibold text-brand-sky hover:bg-brand-electric hover:text-brand-white">
                      <Upload className="h-3 w-3" />
                      <span>
                        {stage.imageUrl ? "Change Image" : "Add Stage Image"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          e.target.value = "";
                          if (!f) return;
                          const url = await onUploadSingle(f, "general");
                          if (url) {
                            setMethodologyForm((p) => ({
                              ...p,
                              stages: p.stages.map((s) =>
                                s.id === stage.id ? { ...s, imageUrl: url } : s
                              ),
                            }));
                          }
                        }}
                      />
                    </label>

                    {stage.imageUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setMethodologyForm((p) => ({
                            ...p,
                            stages: p.stages.map((s) =>
                              s.id === stage.id ? { ...s, imageUrl: "" } : s
                            ),
                          }))
                        }
                        className="text-[11px] text-brand-orange"
                      >
                        Clear Image
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => {
                        const arr = [...methodologyForm.stages];
                        [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
                        setMethodologyForm((p) => ({
                          ...p,
                          stages: arr.map((s, i) => ({ ...s, sortOrder: i })),
                        }));
                      }}
                      className="rounded border border-brand-white/15 p-1 disabled:opacity-30"
                    >
                      <ChevronUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === methodologyForm.stages.length - 1}
                      onClick={() => {
                        const arr = [...methodologyForm.stages];
                        [arr[idx + 1], arr[idx]] = [arr[idx], arr[idx + 1]];
                        setMethodologyForm((p) => ({
                          ...p,
                          stages: arr.map((s, i) => ({ ...s, sortOrder: i })),
                        }));
                      }}
                      className="rounded border border-brand-white/15 p-1 disabled:opacity-30"
                    >
                      <ChevronDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {stage.imageUrl && (
                  <img
                    src={stage.imageUrl}
                    alt={stage.title.en}
                    className="h-32 rounded-xl object-cover"
                  />
                )}

                <BilingualField
                  label="Stage Title"
                  value={stage.title}
                  onChange={(v) =>
                    setMethodologyForm((p) => ({
                      ...p,
                      stages: p.stages.map((s) =>
                        s.id === stage.id ? { ...s, title: v } : s
                      ),
                    }))
                  }
                />
                <BilingualField
                  label="Stage Description"
                  multiline
                  rows={3}
                  value={stage.description}
                  onChange={(v) =>
                    setMethodologyForm((p) => ({
                      ...p,
                      stages: p.stages.map((s) =>
                        s.id === stage.id ? { ...s, description: v } : s
                      ),
                    }))
                  }
                />
                <BilingualField
                  label="Key Deliverable / Output Note"
                  value={stage.deliverableNote}
                  onChange={(v) =>
                    setMethodologyForm((p) => ({
                      ...p,
                      stages: p.stages.map((s) =>
                        s.id === stage.id ? { ...s, deliverableNote: v } : s
                      ),
                    }))
                  }
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ====================================================================
          5. CONTACT PAGE EDITOR
          ==================================================================== */}
      {subTab === "contact" && (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                onSaveSection("pageContact", contactForm, "Contact Page")
              }
              className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-6 py-2.5 text-xs font-semibold text-brand-white hover:bg-brand-electric disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{t("Save Contact Page", "حفظ صفحة التواصل")}</span>
            </button>
          </div>

          <div className="space-y-4 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-6">
            <BilingualField
              label="Availability Badge"
              value={contactForm.availabilityBadge}
              onChange={(v) =>
                setContactForm((p) => ({ ...p, availabilityBadge: v }))
              }
            />
            <BilingualField
              label="Page Eyebrow"
              value={contactForm.eyebrow}
              onChange={(v) => setContactForm((p) => ({ ...p, eyebrow: v }))}
            />
            <BilingualField
              label="Contact Heading"
              multiline
              value={contactForm.heading}
              onChange={(v) => setContactForm((p) => ({ ...p, heading: v }))}
            />
            <BilingualField
              label="Contact Description"
              multiline
              rows={3}
              value={contactForm.description}
              onChange={(v) =>
                setContactForm((p) => ({ ...p, description: v }))
              }
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                label="Direct Studio Email"
                placeholder="hello@mustafakamshka.com"
                value={contactForm.email}
                onChange={(v) => setContactForm((p) => ({ ...p, email: v }))}
              />
              <TextInput
                label="Phone / WhatsApp (Optional)"
                placeholder="+20 ..."
                value={contactForm.phoneOrWhatsapp}
                onChange={(v) =>
                  setContactForm((p) => ({ ...p, phoneOrWhatsapp: v }))
                }
              />
            </div>

            <BilingualField
              label="Location Text"
              value={contactForm.location}
              onChange={(v) => setContactForm((p) => ({ ...p, location: v }))}
            />
            <BilingualField
              label="Primary Email CTA Button Label"
              value={contactForm.primaryCtaLabel}
              onChange={(v) =>
                setContactForm((p) => ({ ...p, primaryCtaLabel: v }))
              }
            />
          </div>
        </div>
      )}

      {/* ====================================================================
          6. GLOBAL WEBSITE SETTINGS (Logos, Nav, Footer, Socials, SEO)
          ==================================================================== */}
      {subTab === "global" && (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                onSaveSection(
                  "globalSettings",
                  globalForm,
                  "Global Website Settings"
                )
              }
              className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-6 py-2.5 text-xs font-semibold text-brand-white hover:bg-brand-electric disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{t("Save Global Settings", "حفظ الإعدادات العامة")}</span>
            </button>
          </div>

          {/* Studio Logos, Monogram, Favicon & Default Social Image */}
          <div className="space-y-4 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-6">
            <h2 className="text-sm font-bold text-brand-sky">
              {t("Studio Logo, Monogram, Favicon & Social Share Image", "شعار الاستوديو والأيقونة وصورة المشاركة")}
            </h2>
            <FieldHelp
              en="Global brand assets and default metadata used across all pages."
              ar="الأصول البصرية العامة وبيانات الميتا الافتراضية المستخدمة في كل صفحات الموقع."
            />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {(
                [
                  ["primaryLogoUrl", "Primary Studio Logo", "logo"],
                  ["monogramLogoUrl", "Monogram / Mark", "logo"],
                  ["faviconUrl", "Favicon Icon", "logo"],
                  ["defaultOgImageUrl", "Default Social OG Image", "general"],
                ] as const
              ).map(([field, title, cat]) => (
                <div
                  key={field}
                  className="space-y-3 rounded-xl border border-brand-white/12 bg-brand-charcoal/70 p-4"
                >
                  <p className="text-xs font-bold text-brand-white">{title}</p>
                  <div className="flex h-20 items-center justify-center overflow-hidden rounded-lg border border-brand-white/10 bg-brand-indigo/25 p-2">
                    {globalForm[field] ? (
                      <img
                        src={globalForm[field]}
                        alt={title}
                        className="max-h-full max-w-full object-contain"
                      />
                    ) : (
                      <span className="text-[11px] text-brand-white/45">
                        Default active
                      </span>
                    )}
                  </div>
                  <div className="flex gap-1.5">
                    <label className="flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg bg-brand-electric py-1.5 text-[11px] font-semibold text-brand-white hover:bg-brand-orange">
                      <Upload className="h-3 w-3" />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          e.target.value = "";
                          if (!f) return;
                          const url = await onUploadSingle(f, cat);
                          if (url) {
                            setGlobalForm((p) => ({ ...p, [field]: url }));
                          }
                        }}
                      />
                    </label>
                    {globalForm[field] && (
                      <button
                        type="button"
                        onClick={() =>
                          setGlobalForm((p) => ({ ...p, [field]: "" }))
                        }
                        className="rounded-lg border border-brand-white/15 px-2 text-[10px] text-brand-orange"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Brand Identity & English Display Typography */}
          <div className="space-y-4 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-6">
            <h2 className="text-sm font-bold text-brand-sky">
              Brand Identity, Footer & English Display Typeface
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                label="Studio Name (EN)"
                value={globalForm.studioNameEn}
                onChange={(v) =>
                  setGlobalForm((p) => ({ ...p, studioNameEn: v }))
                }
              />
              <TextInput
                label="اسم الاستوديو (AR)"
                dir="rtl"
                value={globalForm.studioNameAr}
                onChange={(v) =>
                  setGlobalForm((p) => ({ ...p, studioNameAr: v }))
                }
              />
              <TextInput
                label="Positioning Line (EN)"
                value={globalForm.positioningEn}
                onChange={(v) =>
                  setGlobalForm((p) => ({ ...p, positioningEn: v }))
                }
              />
              <TextInput
                label="سطر التموضع المهني (AR)"
                dir="rtl"
                value={globalForm.positioningAr}
                onChange={(v) =>
                  setGlobalForm((p) => ({ ...p, positioningAr: v }))
                }
              />
              <TextInput
                label="Footer Copyright Text (EN)"
                value={globalForm.footerRightsEn}
                onChange={(v) =>
                  setGlobalForm((p) => ({ ...p, footerRightsEn: v }))
                }
              />
              <TextInput
                label="نص حقوق النشر في الفوتر (AR)"
                dir="rtl"
                value={globalForm.footerRightsAr}
                onChange={(v) =>
                  setGlobalForm((p) => ({ ...p, footerRightsAr: v }))
                }
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-brand-sky">
                English Display Typeface (Applied Across Public Site)
              </label>
              <select
                value={globalForm.englishDisplayFont}
                onChange={(e) =>
                  setGlobalForm((p) => ({
                    ...p,
                    englishDisplayFont: e.target
                      .value as EnglishDisplayFontOption,
                  }))
                }
                className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2 text-xs text-brand-white sm:max-w-md"
              >
                <option value="syne">Syne (700–800 Contemporary Studio)</option>
                <option value="clash">Clash Display (600–700 Precision)</option>
                <option value="instrument">
                  Instrument Serif (Editorial Magazine)
                </option>
                <option value="archivo">
                  Archivo Display (800 Unified Modernist)
                </option>
              </select>
            </div>
          </div>

          {/* Header Navigation */}
          <div className="space-y-3 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-6">
            <h2 className="text-sm font-bold text-brand-sky">
              Header Navigation Links
            </h2>
            {globalForm.navItems.map((nav) => (
              <div
                key={nav.id}
                className="grid items-center gap-3 rounded-xl border border-brand-white/10 bg-brand-charcoal/70 p-3 sm:grid-cols-12"
              >
                <input
                  type="text"
                  value={nav.labelEn}
                  onChange={(e) =>
                    setGlobalForm((p) => ({
                      ...p,
                      navItems: p.navItems.map((n) =>
                        n.id === nav.id ? { ...n, labelEn: e.target.value } : n
                      ),
                    }))
                  }
                  className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white sm:col-span-4"
                />
                <input
                  type="text"
                  dir="rtl"
                  value={nav.labelAr}
                  onChange={(e) =>
                    setGlobalForm((p) => ({
                      ...p,
                      navItems: p.navItems.map((n) =>
                        n.id === nav.id ? { ...n, labelAr: e.target.value } : n
                      ),
                    }))
                  }
                  className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white sm:col-span-4"
                />
                <span className="text-xs text-brand-sky sm:col-span-2">
                  {nav.href}
                </span>
                <label className="inline-flex items-center justify-end gap-1.5 text-xs sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={nav.visible}
                    onChange={(e) =>
                      setGlobalForm((p) => ({
                        ...p,
                        navItems: p.navItems.map((n) =>
                          n.id === nav.id
                            ? { ...n, visible: e.target.checked }
                            : n
                        ),
                      }))
                    }
                    className="accent-brand-electric"
                  />
                  <span>Visible</span>
                </label>
              </div>
            ))}
          </div>

          {/* Social Media Links */}
          <div className="space-y-3 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-brand-sky">
                Social Media & Creative Platform Links
              </h2>
              <button
                type="button"
                onClick={() =>
                  setGlobalForm((p) => ({
                    ...p,
                    socialLinks: [
                      ...p.socialLinks,
                      {
                        id: `soc-${Date.now()}`,
                        platform: "Platform",
                        labelEn: "Behance",
                        labelAr: "بيهانس",
                        url: "",
                        enabled: true,
                      },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1 rounded-full border border-brand-electric px-3 py-1 text-xs text-brand-sky"
              >
                <Plus className="h-3 w-3" />
                <span>Add Link</span>
              </button>
            </div>

            {globalForm.socialLinks.map((soc) => (
              <div
                key={soc.id}
                className="grid items-center gap-3 rounded-xl border border-brand-white/10 bg-brand-charcoal/70 p-3 sm:grid-cols-12"
              >
                <input
                  type="text"
                  placeholder="Label EN"
                  value={soc.labelEn}
                  onChange={(e) =>
                    setGlobalForm((p) => ({
                      ...p,
                      socialLinks: p.socialLinks.map((s) =>
                        s.id === soc.id ? { ...s, labelEn: e.target.value } : s
                      ),
                    }))
                  }
                  className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white sm:col-span-2"
                />
                <input
                  type="text"
                  dir="rtl"
                  placeholder="الاسم بالعربية"
                  value={soc.labelAr}
                  onChange={(e) =>
                    setGlobalForm((p) => ({
                      ...p,
                      socialLinks: p.socialLinks.map((s) =>
                        s.id === soc.id ? { ...s, labelAr: e.target.value } : s
                      ),
                    }))
                  }
                  className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white sm:col-span-2"
                />
                <input
                  type="url"
                  placeholder="https://www.behance.net/..."
                  value={soc.url}
                  onChange={(e) =>
                    setGlobalForm((p) => ({
                      ...p,
                      socialLinks: p.socialLinks.map((s) =>
                        s.id === soc.id ? { ...s, url: e.target.value } : s
                      ),
                    }))
                  }
                  className="rounded-lg border border-brand-white/15 bg-brand-charcoal px-3 py-1.5 text-xs text-brand-white sm:col-span-6"
                />
                <div className="flex items-center justify-end gap-2 sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={soc.enabled}
                    onChange={(e) =>
                      setGlobalForm((p) => ({
                        ...p,
                        socialLinks: p.socialLinks.map((s) =>
                          s.id === soc.id
                            ? { ...s, enabled: e.target.checked }
                            : s
                        ),
                      }))
                    }
                    className="accent-brand-electric"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setGlobalForm((p) => ({
                        ...p,
                        socialLinks: p.socialLinks.filter(
                          (s) => s.id !== soc.id
                        ),
                      }))
                    }
                    className="text-brand-orange"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Default SEO */}
          <div className="space-y-4 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-6">
            <h2 className="text-sm font-bold text-brand-sky">
              Default SEO Settings
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                label="Default SEO Title (EN)"
                value={globalForm.defaultSeoTitleEn}
                onChange={(v) =>
                  setGlobalForm((p) => ({ ...p, defaultSeoTitleEn: v }))
                }
              />
              <TextInput
                label="عنوان SEO الافتراضي (AR)"
                dir="rtl"
                value={globalForm.defaultSeoTitleAr}
                onChange={(v) =>
                  setGlobalForm((p) => ({ ...p, defaultSeoTitleAr: v }))
                }
              />
              <div>
                <label className="block text-[11px] font-semibold text-brand-sky">
                  Default Meta Description (EN)
                </label>
                <textarea
                  rows={3}
                  value={globalForm.defaultSeoDescEn}
                  onChange={(e) =>
                    setGlobalForm((p) => ({
                      ...p,
                      defaultSeoDescEn: e.target.value,
                    }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2 text-xs text-brand-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-brand-sky">
                  الوصف التعريفي الافتراضي (AR)
                </label>
                <textarea
                  rows={3}
                  dir="rtl"
                  value={globalForm.defaultSeoDescAr}
                  onChange={(e) =>
                    setGlobalForm((p) => ({
                      ...p,
                      defaultSeoDescAr: e.target.value,
                    }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-brand-white/20 bg-brand-charcoal px-3.5 py-2 text-xs text-brand-white"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
