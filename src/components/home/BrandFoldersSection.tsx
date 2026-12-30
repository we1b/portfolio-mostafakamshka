"use client";

import { useMemo } from "react";
import { ArrowUpLeft, ArrowUpRight, Building2, Sparkles } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { EditorialReveal } from "@/components/motion/EditorialReveal";
import { cn } from "@/lib/utils";
import type { CmsCategory } from "@/types/cms";

interface BrandFoldersSectionProps {
  categories: CmsCategory[];
  locale: string;
  eyebrow: string;
  heading: string;
  note?: string;
}

const FOLDER_THEMES = [
  {
    tab: "bg-[#18276B] border-brand-electric/45",
    back: "bg-[#18276B]",
    front: "bg-gradient-to-br from-[#18276B] to-[#111b4d] border-brand-electric/50",
    accent: "text-brand-sky",
    badge: "bg-brand-electric/20 text-brand-sky",
  },
  {
    tab: "bg-[#1E8BFC] border-brand-sky/50",
    back: "bg-[#156bc7]",
    front: "bg-gradient-to-br from-[#1E8BFC] to-[#18276B] border-brand-sky/60",
    accent: "text-brand-white",
    badge: "bg-brand-charcoal/40 text-brand-white",
  },
  {
    tab: "bg-[#F77635] border-brand-orange/60",
    back: "bg-[#c75820]",
    front: "bg-gradient-to-br from-[#F77635] to-[#b84a16] border-brand-white/25",
    accent: "text-brand-white",
    badge: "bg-brand-charcoal/35 text-brand-white",
  },
  {
    tab: "bg-[#181A21] border-brand-sky/40",
    back: "bg-[#111319]",
    front: "bg-gradient-to-br from-[#181A21] to-[#18276B]/90 border-brand-sky/40",
    accent: "text-brand-sky",
    badge: "bg-brand-orange/20 text-brand-orange",
  },
];

export function BrandFoldersSection({
  categories,
  locale,
  eyebrow,
  heading,
  note,
}: BrandFoldersSectionProps) {
  const isRtl = locale === "ar";
  const ArrowIcon = isRtl ? ArrowUpLeft : ArrowUpRight;

  const { coreFolders, mediaBuyingFolder } = useMemo(() => {
    const visible = (categories || [])
      .filter((c) => c.visible)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    const mediaIdx = visible.findIndex(
      (c) =>
        c.slug.toLowerCase().includes("media-buying") ||
        c.nameEn.toLowerCase().includes("media buying")
    );

    let partner: CmsCategory;
    let core: CmsCategory[];

    if (mediaIdx !== -1) {
      partner = visible[mediaIdx];
      core = visible.filter((_, i) => i !== mediaIdx).slice(0, 3);
    } else {
      core = visible.slice(0, 3);
      partner = {
        id: "cat-media-buying-partner",
        slug: "media-buying",
        nameEn: "Media Buying",
        nameAr: "شراء المساحات الإعلانية (Media Buying)",
        coverImageUrl: "",
        visible: true,
        sortOrder: 99,
      };
    }

    return { coreFolders: core, mediaBuyingFolder: partner };
  }, [categories]);

  const formatNum = (idx: number) => {
    const s = String(idx + 1).padStart(2, "0");
    return isRtl ? s.replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]) : s;
  };

  return (
    <section className="bg-brand-indigo py-24 text-brand-white lg:py-32">
      <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
        {/* Section Header */}
        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-brand-white/15 pb-10">
          <EditorialReveal className="max-w-2xl space-y-3">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-4 w-4 text-brand-orange" />
              <span className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
                {eyebrow}
              </span>
            </div>
            <h2 className="font-display-active text-3xl font-bold sm:text-5xl">
              {heading}
            </h2>
          </EditorialReveal>

          {note && (
            <EditorialReveal className="max-w-md">
              <p className="font-body-active text-sm text-brand-white/75">
                {note}
              </p>
            </EditorialReveal>
          )}
        </div>

        {/* 3 Core Brand-Color Folders */}
        <div className="mt-16 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {coreFolders.map((cat, idx) => {
            const theme = FOLDER_THEMES[idx % 3];
            const title = isRtl ? cat.nameAr : cat.nameEn;

            return (
              <EditorialReveal key={cat.id} delay={idx * 0.07}>
                <Link
                  href={`/work?category=${encodeURIComponent(cat.slug)}`}
                  data-cursor="open"
                  className="group relative block pt-6 focus:outline-none"
                  style={{ perspective: "1000px" }}
                >
                  {/* Folder Top Tab */}
                  <div
                    className={cn(
                      "relative z-10 h-7 w-32 rounded-t-2xl border-x border-t transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1",
                      theme.tab
                    )}
                  />

                  {/* Folder Back Body */}
                  <div
                    className={cn(
                      "relative h-[290px] w-full rounded-b-3xl rounded-tr-3xl shadow-2xl",
                      isRtl && "rounded-tl-3xl rounded-tr-none",
                      theme.back
                    )}
                  >
                    {/* Inner Category Cover Sheet (Rises out smoothly on hover) */}
                    <div className="absolute inset-x-4 top-3 bottom-10 z-20 overflow-hidden rounded-2xl border border-brand-white/20 bg-brand-charcoal shadow-xl transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-8 group-hover:scale-[1.03]">
                      {cat.coverImageUrl ? (
                        <img
                          src={cat.coverImageUrl}
                          alt={title}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-brand-charcoal via-brand-indigo/60 to-brand-charcoal p-5 text-center">
                          <span className="flex h-11 w-11 items-center justify-center rounded-full border border-brand-electric/45 bg-brand-indigo/80 text-xs font-bold text-brand-sky">
                            MK
                          </span>
                          <span className="mt-2.5 text-xs font-semibold text-brand-white/75">
                            {title}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Folder Front Flap (Opens forward slightly on hover) */}
                    <div
                      className={cn(
                        "absolute inset-x-0 bottom-0 z-30 flex h-[175px] origin-bottom flex-col justify-between rounded-3xl border p-6 shadow-[0_-12px_30px_rgba(0,0,0,0.35)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-1 group-hover:[transform:rotateX(-16deg)]",
                        theme.front
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={cn(
                            "rounded-full px-3 py-1 font-mono text-xs font-bold",
                            theme.badge
                          )}
                        >
                          {formatNum(idx)}
                        </span>
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-brand-white/25 bg-brand-charcoal/35 text-brand-white transition-transform duration-300 group-hover:scale-110">
                          <ArrowIcon className="h-4 w-4" />
                        </span>
                      </div>

                      <div>
                        <h3 className="font-display-active text-2xl font-bold text-brand-white">
                          {title}
                        </h3>
                        <p className={cn("mt-1 text-xs font-semibold", theme.accent)}>
                          {isRtl ? "افتح المجلد وشاهد الأعمال" : "Open folder & view work"}
                        </p>
                      </div>
                    </div>
                  </div>
                </Link>
              </EditorialReveal>
            );
          })}
        </div>

        {/* 4th Folder Set Apart: Media Buying — Specialized Partner Company */}
        <EditorialReveal className="mt-10" delay={0.18}>
          <Link
            href={`/work?category=${encodeURIComponent(mediaBuyingFolder.slug)}`}
            data-cursor="open"
            className="group relative block overflow-hidden rounded-3xl border border-brand-sky/35 bg-brand-charcoal/85 p-6 shadow-2xl transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 hover:border-brand-orange sm:p-8"
          >
            <div className="grid items-center gap-6 md:grid-cols-12">
              <div className="space-y-3 md:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-full border border-brand-orange/50 bg-brand-orange/15 px-3.5 py-1 text-[11px] font-bold tracking-wider text-brand-orange uppercase">
                  <Building2 className="h-3.5 w-3.5" />
                  <span>
                    {isRtl
                      ? "شركة شريكة متخصصة"
                      : "Specialized Partner Company"}
                  </span>
                </div>
                <h3 className="font-display-active text-2xl font-bold text-brand-white sm:text-3xl">
                  {isRtl ? mediaBuyingFolder.nameAr : mediaBuyingFolder.nameEn}
                </h3>
                <p className="font-body-active max-w-xl text-sm text-brand-white/75">
                  {isRtl
                    ? "يُقدَّم شراء المساحات الإعلانية وإدارة الحملات الممولة بالتعاون مع شركة شريكة متخصصة لتحقيق أعلى عائد مع الحفاظ على تكامل الهوية البصرية."
                    : "Media buying and paid campaign scaling are delivered in partnership with a dedicated partner company to maximize ROAS alongside cohesive brand visuals."}
                </p>
              </div>

              <div className="relative md:col-span-5">
                <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-brand-white/15 bg-brand-indigo/40">
                  {mediaBuyingFolder.coverImageUrl ? (
                    <img
                      src={mediaBuyingFolder.coverImageUrl}
                      alt={
                        isRtl
                          ? mediaBuyingFolder.nameAr
                          : mediaBuyingFolder.nameEn
                      }
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-indigo to-brand-charcoal">
                      <span className="text-xs font-bold tracking-widest text-brand-sky uppercase">
                        {isRtl ? "شريك Media Buying" : "Media Buying Partner"}
                      </span>
                    </div>
                  )}
                  <span className="absolute right-3 bottom-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-brand-orange text-brand-white transition-colors group-hover:bg-brand-electric">
                    <ArrowIcon className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </div>
          </Link>
        </EditorialReveal>
      </div>
    </section>
  );
}
