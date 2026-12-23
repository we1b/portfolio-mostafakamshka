"use client";

import { AlertTriangle, CheckCircle2, Globe } from "lucide-react";
import type { CmsProject, CmsStoreData } from "@/types/cms";

export function SeoManagerPanel({
  store,
  onSelectProject,
}: {
  store: CmsStoreData;
  onSelectProject: (proj: CmsProject) => void;
}) {
  const gs = store.globalSettings;

  // Detect duplicate SEO titles
  const titleCounts = new Map<string, number>();
  store.projects.forEach((p) => {
    const t = (p.seoTitleEn || p.titleEn).trim().toLowerCase();
    titleCounts.set(t, (titleCounts.get(t) || 0) + 1);
  });

  const computeScore = (p: CmsProject) => {
    let score = 0;
    if (p.seoTitleEn || p.titleEn) score += 25;
    if (p.seoTitleAr || p.titleAr) score += 25;
    if (p.seoDescEn || p.summaryEn) score += 25;
    if (p.coverImageUrl || p.ogImageUrl) score += 25;
    return score;
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-widest text-brand-sky uppercase">
          Search & Social Optimization
        </p>
        <h1 className="mt-1 text-2xl font-bold">SEO Manager</h1>
      </div>

      {/* Google Search & Social Preview for Homepage */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-brand-white/12 bg-brand-white p-6 text-brand-charcoal">
          <p className="text-[10px] font-bold tracking-wider text-brand-indigo uppercase">
            Google Search Preview (Root)
          </p>
          <p className="mt-2 text-xs text-brand-charcoal/60">
            https://portfolio.mostafakamshka.online/en/
          </p>
          <h3 className="mt-1 text-lg font-bold text-[#1a0dab]">
            {gs.defaultSeoTitleEn}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#4d5156]">
            {gs.defaultSeoDescEn}
          </p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-brand-white/12 bg-brand-charcoal/80">
          {gs.defaultOgImageUrl && (
            <img
              src={gs.defaultOgImageUrl}
              alt="OG Preview"
              className="h-36 w-full object-cover object-top"
            />
          )}
          <div className="p-4">
            <p className="text-[10px] font-bold text-brand-sky uppercase">
              Open Graph Social Card
            </p>
            <p className="mt-1 text-sm font-bold text-brand-white">
              {gs.defaultSeoTitleEn}
            </p>
            <p className="mt-1 line-clamp-2 text-xs text-brand-white/70">
              {gs.defaultSeoDescEn}
            </p>
          </div>
        </div>
      </div>

      {/* Per-Project SEO Audit */}
      <div className="space-y-3 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-6">
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-brand-sky" />
          <h2 className="text-sm font-bold">
            Project SEO Completeness & Warnings ({store.projects.length})
          </h2>
        </div>

        {store.projects.length === 0 ? (
          <p className="text-xs text-brand-white/60">
            No projects yet. Create a project to audit its SEO metadata.
          </p>
        ) : (
          store.projects.map((p) => {
            const score = computeScore(p);
            const tKey = (p.seoTitleEn || p.titleEn).trim().toLowerCase();
            const isDup = (titleCounts.get(tKey) || 0) > 1;
            return (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-white/10 bg-brand-charcoal/70 p-4 text-xs"
              >
                <div>
                  <p className="font-bold text-brand-white">{p.titleEn}</p>
                  <p className="text-brand-white/60">/en/work/{p.slug}/</p>
                </div>

                <div className="flex items-center gap-3">
                  {isDup && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-orange/20 px-2.5 py-1 text-[11px] font-semibold text-brand-orange">
                      <AlertTriangle className="h-3 w-3" />
                      <span>Duplicate Title</span>
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 rounded-full bg-brand-indigo px-3 py-1 font-bold text-brand-sky">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>{score}% Complete</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectProject(p)}
                    className="rounded-lg border border-brand-electric/45 px-3 py-1.5 font-semibold text-brand-sky hover:bg-brand-electric hover:text-brand-white"
                  >
                    Edit SEO
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
