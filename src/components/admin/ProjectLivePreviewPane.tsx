"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Monitor, Smartphone } from "lucide-react";
import { CaseStudyRenderer } from "@/components/case-study/CaseStudyRenderer";
import { useAdminLang } from "./AdminLangContext";
import { cn } from "@/lib/utils";
import type { CmsProject } from "@/types/cms";

export function ProjectLivePreviewPane({
  project,
}: {
  project: Omit<CmsProject, "id" | "createdAt" | "updatedAt">;
}) {
  const { isAr, t } = useAdminLang();
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const [previewLocale, setPreviewLocale] = useState<"en" | "ar">(() =>
    isAr ? "ar" : "en"
  );

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [mountNode, setMountNode] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    const syncDocument = () => {
      const doc = iframe.contentDocument;
      if (!doc) return;

      // Mirror font classes and direction on iframe <html>
      const parentHtml = document.documentElement;
      doc.documentElement.className = parentHtml.className;
      doc.documentElement.lang = previewLocale;
      doc.documentElement.dir = previewLocale === "ar" ? "rtl" : "ltr";
      const displayAttr = parentHtml.getAttribute("data-en-display");
      if (displayAttr) {
        doc.documentElement.setAttribute("data-en-display", displayAttr);
      }

      // Copy stylesheets once if head is empty
      if (doc.head.children.length === 0) {
        const nodes = document.head.querySelectorAll(
          'link[rel="stylesheet"], style'
        );
        nodes.forEach((node) => {
          doc.head.appendChild(node.cloneNode(true));
        });
      }

      doc.body.className =
        "bg-brand-charcoal text-brand-white antialiased m-0 p-0 overflow-x-hidden";
      setMountNode(doc.body);
    };

    if (iframe.contentDocument?.readyState === "complete") {
      syncDocument();
    } else {
      iframe.addEventListener("load", syncDocument);
      return () => iframe.removeEventListener("load", syncDocument);
    }
  }, [previewLocale]);

  const previewProject: CmsProject = {
    ...project,
    id: "preview-draft",
    createdAt: "",
    updatedAt: "",
  };

  return (
    <div className="flex flex-col rounded-2xl border border-brand-electric/35 bg-brand-charcoal/95 overflow-hidden">
      {/* Preview Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-white/12 bg-brand-indigo/30 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-brand-orange" />
          <span className="text-xs font-bold text-brand-white">
            {t("Live Visitor Preview (Unsaved Draft)", "معاينة حية كما يراها الزائر (مسودة غير محفوظة)")}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Desktop / Mobile Switch */}
          <div className="inline-flex rounded-full border border-brand-white/15 bg-brand-charcoal p-0.5">
            <button
              type="button"
              onClick={() => setViewport("desktop")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors",
                viewport === "desktop"
                  ? "bg-brand-electric text-brand-white"
                  : "text-brand-white/70 hover:text-brand-white"
              )}
            >
              <Monitor className="h-3.5 w-3.5" />
              <span>{t("Desktop", "ديسكتوب")}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewport("mobile")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors",
                viewport === "mobile"
                  ? "bg-brand-electric text-brand-white"
                  : "text-brand-white/70 hover:text-brand-white"
              )}
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>{t("Mobile", "موبايل")}</span>
            </button>
          </div>

          {/* English / Arabic Preview Toggle */}
          <div className="inline-flex rounded-full border border-brand-white/15 bg-brand-charcoal p-0.5">
            <button
              type="button"
              onClick={() => setPreviewLocale("en")}
              className={cn(
                "rounded-full px-3 py-1 text-[11px] font-semibold transition-colors",
                previewLocale === "en"
                  ? "bg-brand-orange text-brand-white"
                  : "text-brand-white/70 hover:text-brand-white"
              )}
            >
              EN (LTR)
            </button>
            <button
              type="button"
              onClick={() => setPreviewLocale("ar")}
              className={cn(
                "rounded-full px-3 py-1 text-[11px] font-semibold transition-colors",
                previewLocale === "ar"
                  ? "bg-brand-orange text-brand-white"
                  : "text-brand-white/70 hover:text-brand-white"
              )}
            >
              عربي (RTL)
            </button>
          </div>
        </div>
      </div>

      {/* Responsive Iframe Canvas */}
      <div className="flex justify-center bg-[#0f1116] p-3 sm:p-5">
        <div
          className={cn(
            "overflow-hidden bg-brand-charcoal transition-all duration-200",
            viewport === "mobile"
              ? "w-[390px] max-w-full rounded-[2rem] border-4 border-brand-white/20 shadow-2xl"
              : "w-full rounded-xl border border-brand-white/12"
          )}
        >
          <iframe
            ref={iframeRef}
            title="Live Project Preview"
            srcDoc="<!DOCTYPE html><html><head></head><body></body></html>"
            className="h-[72vh] min-h-[540px] w-full border-0 bg-brand-charcoal"
          />
          {mountNode &&
            createPortal(
              <CaseStudyRenderer
                project={previewProject}
                locale={previewLocale}
                isAdminInlinePreview
              />,
              mountNode
            )}
        </div>
      </div>
    </div>
  );
}
