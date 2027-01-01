import type { ReactNode } from "react";
import { ArrowLeft, ArrowRight, ArrowUpLeft, ArrowUpRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { EditorialReveal } from "@/components/motion/EditorialReveal";
import { InteractionCounterBar } from "@/components/interactions/InteractionCounterBar";
import { cn } from "@/lib/utils";
import type { CmsInteractionConfig, CmsProject, CmsProjectBlock } from "@/types/cms";

interface CaseStudyRendererProps {
  project: CmsProject;
  locale: string;
  nextProject?: CmsProject | null;
  prevProject?: CmsProject | null;
  interactionConfig?: CmsInteractionConfig;
  isPreviewMode?: boolean;
  isAdminInlinePreview?: boolean;
}

function getEmbedIframeUrl(rawUrl: string): string | null {
  try {
    const u = new URL(rawUrl);
    if (u.hostname.includes("youtube.com") && u.searchParams.get("v")) {
      return `https://www.youtube-nocookie.com/embed/${u.searchParams.get("v")}`;
    }
    if (u.hostname === "youtu.be" && u.pathname.length > 1) {
      return `https://www.youtube-nocookie.com/embed/${u.pathname.slice(1)}`;
    }
    if (u.hostname.includes("vimeo.com")) {
      const id = u.pathname.split("/").filter(Boolean)[0];
      if (id && /^\d+$/.test(id)) {
        return `https://player.vimeo.com/video/${id}`;
      }
    }
  } catch {
    return null;
  }
  return null;
}

function surfaceClasses(surface: CmsProjectBlock["surfaceTheme"]) {
  if (surface === "white") {
    return "bg-brand-white text-brand-charcoal";
  }
  if (surface === "indigo") {
    return "bg-brand-indigo text-brand-white";
  }
  return "bg-brand-charcoal text-brand-white";
}

function spacingClasses(spacing: CmsProjectBlock["spacing"]) {
  if (spacing === "seamless") return "py-0";
  if (spacing === "compact") return "py-10 lg:py-14";
  return "py-16 lg:py-24";
}

export function CaseStudyRenderer({
  project,
  locale,
  nextProject,
  prevProject,
  interactionConfig,
  isPreviewMode = false,
  isAdminInlinePreview = false,
}: CaseStudyRendererProps) {
  const isRtl = locale === "ar";
  const previewSuffix = isPreviewMode ? "?preview=1" : "";
  const BackArrow = isRtl ? ArrowRight : ArrowLeft;
  const ForwardArrow = isRtl ? ArrowUpLeft : ArrowUpRight;

  const Reveal = ({
    children,
    className,
    delay = 0,
  }: {
    children: ReactNode;
    className?: string;
    delay?: number;
  }) =>
    isAdminInlinePreview ? (
      <div className={className}>{children}</div>
    ) : (
      <EditorialReveal className={className} delay={delay}>
        {children}
      </EditorialReveal>
    );

  const title =
    (isRtl ? project.titleAr : project.titleEn) ||
    (isRtl ? "عنوان المشروع" : "Untitled Project");
  const summary = isRtl ? project.summaryAr : project.summaryEn;
  const description = isRtl ? project.descriptionAr : project.descriptionEn;
  const category = isRtl ? project.categoryAr : project.categoryEn;
  const client = isRtl ? project.clientAr : project.clientEn;
  const industry = isRtl ? project.industryAr : project.industryEn;
  const services = isRtl ? project.servicesAr : project.servicesEn;

  // Strategic Storytelling Pillars (only renders pillars that have actual content!)
  const narrativePillars = [
    {
      id: "challenge",
      num: isRtl ? "٠١" : "01",
      label: isRtl ? "تحدي المشروع" : "Project Challenge",
      content: isRtl ? project.challengeAr : project.challengeEn,
    },
    {
      id: "research",
      num: isRtl ? "٠٢" : "02",
      label: isRtl
        ? "فهم العلامة والبحث"
        : "Brand Understanding & Research",
      content: isRtl ? project.researchAr : project.researchEn,
    },
    {
      id: "concept",
      num: isRtl ? "٠٣" : "03",
      label: isRtl ? "المفهوم الإبداعي" : "Creative Concept",
      content: isRtl ? project.conceptAr : project.conceptEn,
    },
    {
      id: "creative-direction",
      num: isRtl ? "٠٤" : "04",
      label: isRtl ? "التوجيه الإبداعي" : "Creative Direction",
      content: isRtl
        ? project.creativeDirectionAr
        : project.creativeDirectionEn,
    },
    {
      id: "art-direction",
      num: isRtl ? "٠٥" : "05",
      label: isRtl ? "الإخراج الفني" : "Art Direction",
      content: isRtl ? project.artDirectionAr : project.artDirectionEn,
    },
    {
      id: "execution",
      num: isRtl ? "٠٦" : "06",
      label: isRtl ? "التنفيذ التصميمي" : "Design Execution",
      content: isRtl ? project.executionAr : project.executionEn,
    },
    {
      id: "results",
      num: isRtl ? "٠٧" : "07",
      label: isRtl ? "النتائج والأثر" : "Results & Impact",
      content: isRtl ? project.resultsAr : project.resultsEn,
    },
  ].filter((item) => Boolean(item.content && item.content.trim()));

  const orderedBlocks = [...(project.blocks || [])].sort(
    (a, b) => a.sortOrder - b.sortOrder
  );

  return (
    <article
      dir={isRtl ? "rtl" : "ltr"}
      lang={locale}
      className="bg-brand-charcoal text-brand-white"
    >
      {/* Admin Draft / Preview Banner */}
      {isPreviewMode && !isAdminInlinePreview && (
        <div className="sticky top-16 z-30 border-b border-brand-orange/45 bg-brand-indigo/95 px-6 py-2.5 text-xs backdrop-blur-md">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-brand-orange" />
              <span className="font-bold text-brand-orange uppercase">
                Admin Preview Mode
              </span>
              <span className="text-brand-white/80">
                — Status: <strong>{project.status}</strong> (Drafts are hidden
                from public visitors)
              </span>
            </div>
            <a
              href="/admin"
              className="font-semibold text-brand-sky hover:text-brand-orange"
            >
              Return to /admin Editor →
            </a>
          </div>
        </div>
      )}

      {/* 1. CASE STUDY EDITORIAL HEADER */}
      <header
        className={cn(
          "border-b border-brand-white/12",
          isAdminInlinePreview ? "pt-10 pb-12" : "pt-32 pb-16 lg:pt-40 lg:pb-20"
        )}
      >
        <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
          {isAdminInlinePreview ? (
            <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-brand-sky uppercase">
              <BackArrow className="h-3.5 w-3.5" />
              <span>{isRtl ? "العودة إلى الأعمال" : "Back to Work Archive"}</span>
            </span>
          ) : (
            <Link
              href={`/work${previewSuffix}`}
              className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-brand-sky uppercase transition-colors hover:text-brand-orange"
            >
              <BackArrow className="h-3.5 w-3.5" />
              <span>{isRtl ? "العودة إلى الأعمال" : "Back to Work Archive"}</span>
            </Link>
          )}

          <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="space-y-5 lg:col-span-8">
              <div className="flex flex-wrap items-center gap-3 text-xs font-semibold tracking-wider uppercase">
                <span className="rounded-full border border-brand-electric/45 bg-brand-indigo/70 px-3.5 py-1 text-brand-sky">
                  {category}
                </span>
                {project.year && (
                  <span className="text-brand-white/60">{project.year}</span>
                )}
              </div>

              <h1 className="font-display-active text-4xl font-bold text-brand-white sm:text-6xl lg:text-[4.25rem]">
                {title}
              </h1>

              {summary && (
                <p className="font-body-active max-w-3xl text-lg text-brand-white/80 sm:text-xl">
                  {summary}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {!isAdminInlinePreview && (
                  <InteractionCounterBar
                    itemId={`project_${project.id}`}
                    interactionConfig={interactionConfig}
                    autoTrackView={!isPreviewMode}
                  />
                )}
                {project.behanceUrl && project.behanceUrl.trim() && (
                  <a
                    href={project.behanceUrl.trim()}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-cursor="open"
                    className="inline-flex items-center gap-2 rounded-full border border-brand-electric/55 bg-brand-indigo/60 px-5 py-2.5 text-xs font-semibold text-brand-white transition-colors hover:border-brand-orange hover:bg-brand-orange"
                  >
                    <span>
                      {isRtl
                        ? "شوف المشروع على Behance"
                        : "View on Behance"}
                    </span>
                    {isRtl ? (
                      <ArrowUpLeft className="h-3.5 w-3.5" />
                    ) : (
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    )}
                  </a>
                )}
              </div>
            </div>

            {/* Project Metadata Spec Sheet */}
            <dl className="grid grid-cols-2 gap-6 rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-6 text-xs lg:col-span-4">
              {client && (
                <div>
                  <dt className="font-semibold tracking-wider text-brand-sky uppercase">
                    {isRtl ? "العميل" : "Client"}
                  </dt>
                  <dd className="mt-1.5 text-sm font-medium text-brand-white">
                    {client}
                  </dd>
                </div>
              )}

              {industry && (
                <div>
                  <dt className="font-semibold tracking-wider text-brand-sky uppercase">
                    {isRtl ? "القطاع" : "Industry"}
                  </dt>
                  <dd className="mt-1.5 text-sm font-medium text-brand-white">
                    {industry}
                  </dd>
                </div>
              )}

              <div>
                <dt className="font-semibold tracking-wider text-brand-sky uppercase">
                  {isRtl ? "السنة" : "Year"}
                </dt>
                <dd className="mt-1.5 text-sm font-medium text-brand-white">
                  {project.year}
                </dd>
              </div>

              <div>
                <dt className="font-semibold tracking-wider text-brand-sky uppercase">
                  {isRtl ? "التصنيف" : "Discipline"}
                </dt>
                <dd className="mt-1.5 text-sm font-medium text-brand-white">
                  {category}
                </dd>
              </div>

              {services.length > 0 && (
                <div className="col-span-2 border-t border-brand-white/10 pt-4">
                  <dt className="font-semibold tracking-wider text-brand-sky uppercase">
                    {isRtl ? "الخدمات المقدمة" : "Services Provided"}
                  </dt>
                  <dd className="mt-2 flex flex-wrap gap-1.5">
                    {services.map((srv, idx) => (
                      <span
                        key={idx}
                        className="rounded-full border border-brand-white/15 bg-brand-charcoal px-3 py-1 text-[11px] text-brand-white/85"
                      >
                        {srv}
                      </span>
                    ))}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      </header>

      {/* 2. HERO COVER ARTWORK */}
      {project.coverImageUrl && (
        <section className="mx-auto max-w-[1440px] px-6 py-10 sm:px-10 lg:px-16 lg:py-14">
          <Reveal>
            <div className="overflow-hidden rounded-3xl border border-brand-white/12 bg-brand-indigo/20 shadow-2xl">
              <img
                src={project.coverImageUrl}
                alt={title}
                style={{
                  objectPosition: `${project.coverFocalX ?? 50}% ${project.coverFocalY ?? 50}%`,
                }}
                className="max-h-[84vh] w-full object-cover"
              />
            </div>
          </Reveal>
        </section>
      )}

      {/* 3. OVERVIEW & STRATEGIC STORYTELLING PILLARS */}
      {(description || narrativePillars.length > 0) && (
        <section className="border-b border-brand-white/10 py-16 lg:py-24">
          <div className="mx-auto max-w-[1440px] space-y-16 px-6 sm:px-10 lg:px-16">
            {description && (
              <Reveal className="max-w-4xl">
                <p className="text-xs font-bold tracking-widest text-brand-sky uppercase">
                  {isRtl ? "نظرة عامة على المشروع" : "Project Overview"}
                </p>
                <p className="font-body-active mt-4 whitespace-pre-line text-lg text-brand-white/85 sm:text-xl">
                  {description}
                </p>
              </Reveal>
            )}

            {narrativePillars.length > 0 && (
              <div className="grid gap-6 md:grid-cols-2">
                {narrativePillars.map((pillar, idx) => (
                  <Reveal key={pillar.id} delay={idx * 0.04}>
                    <div className="flex h-full flex-col justify-between rounded-2xl border border-brand-white/12 bg-brand-white/[0.03] p-8">
                      <div className="flex items-center gap-3">
                        <span className="font-display-active text-xl font-bold text-brand-orange">
                          {pillar.num}
                        </span>
                        <h2 className="text-xs font-bold tracking-widest text-brand-sky uppercase">
                          {pillar.label}
                        </h2>
                      </div>
                      <p className="font-body-active mt-5 whitespace-pre-line text-base text-brand-white/82">
                        {pillar.content}
                      </p>
                    </div>
                  </Reveal>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 4. BEHANCE-STYLE MODULAR CASE STUDY VISUAL BLOCKS */}
      {orderedBlocks.length > 0 && (
        <div className="w-full">
          {orderedBlocks.map((block) => {
            const themeCls = surfaceClasses(block.surfaceTheme);
            const spaceCls = spacingClasses(block.spacing);
            const isLight = block.surfaceTheme === "white";

            const eyebrow = isRtl ? block.eyebrowAr : block.eyebrowEn;
            const heading = isRtl ? block.headingAr : block.headingEn;
            const subheading = isRtl ? block.subheadingAr : block.subheadingEn;
            const body = isRtl ? block.bodyAr : block.bodyEn;

            if (block.type === "FULL_WIDTH_IMAGE") {
              const img = block.images[0];
              if (!img?.url) return null;
              return (
                <section key={block.id} className={cn("w-full", themeCls, spaceCls)}>
                  <img
                    src={img.url}
                    alt={(isRtl ? img.altAr : img.altEn) || title}
                    className="w-full object-cover"
                  />
                  {(isRtl ? img.captionAr : img.captionEn) && (
                    <div className="mx-auto max-w-[1440px] px-6 py-3 sm:px-10 lg:px-16">
                      <p className="text-xs opacity-70">
                        {isRtl ? img.captionAr : img.captionEn}
                      </p>
                    </div>
                  )}
                </section>
              );
            }

            if (block.type === "LARGE_IMAGE") {
              const img = block.images[0];
              if (!img?.url) return null;
              return (
                <section key={block.id} className={cn(themeCls, spaceCls)}>
                  <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
                    <Reveal>
                      <figure className="overflow-hidden rounded-2xl">
                        <img
                          src={img.url}
                          alt={(isRtl ? img.altAr : img.altEn) || title}
                          className="w-full object-cover"
                        />
                        {(isRtl ? img.captionAr : img.captionEn) && (
                          <figcaption className="mt-3 text-xs opacity-75">
                            {isRtl ? img.captionAr : img.captionEn}
                          </figcaption>
                        )}
                      </figure>
                    </Reveal>
                  </div>
                </section>
              );
            }

            if (block.type === "SIDE_BY_SIDE_IMAGES") {
              if (block.images.length === 0) return null;
              return (
                <section key={block.id} className={cn(themeCls, spaceCls)}>
                  <div className="mx-auto grid max-w-[1440px] gap-6 px-6 sm:px-10 md:grid-cols-2 lg:px-16">
                    {block.images.slice(0, 2).map((img) => (
                      <Reveal key={img.id}>
                        <figure className="overflow-hidden rounded-2xl">
                          <img
                            src={img.url}
                            alt={(isRtl ? img.altAr : img.altEn) || title}
                            className="h-full w-full object-cover"
                          />
                          {(isRtl ? img.captionAr : img.captionEn) && (
                            <figcaption className="mt-2.5 text-xs opacity-75">
                              {isRtl ? img.captionAr : img.captionEn}
                            </figcaption>
                          )}
                        </figure>
                      </Reveal>
                    ))}
                  </div>
                </section>
              );
            }

            if (block.type === "MULTI_IMAGE_ARRANGEMENT") {
              if (block.images.length === 0) return null;
              const [first, ...rest] = block.images;
              return (
                <section key={block.id} className={cn(themeCls, spaceCls)}>
                  <div className="mx-auto grid max-w-[1440px] gap-6 px-6 sm:px-10 lg:grid-cols-12 lg:px-16">
                    {first && (
                      <div className="overflow-hidden rounded-2xl lg:col-span-7">
                        <img
                          src={first.url}
                          alt={(isRtl ? first.altAr : first.altEn) || title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                    <div className="grid gap-6 lg:col-span-5">
                      {rest.map((img) => (
                        <div
                          key={img.id}
                          className="overflow-hidden rounded-2xl"
                        >
                          <img
                            src={img.url}
                            alt={(isRtl ? img.altAr : img.altEn) || title}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              );
            }

            if (block.type === "IMAGE_GALLERY") {
              if (block.images.length === 0) return null;
              const cols = block.columns === 3 ? "md:grid-cols-3" : "md:grid-cols-2";
              return (
                <section key={block.id} className={cn(themeCls, spaceCls)}>
                  <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
                    {heading && (
                      <h3 className="font-display-active mb-8 text-2xl font-bold sm:text-3xl">
                        {heading}
                      </h3>
                    )}
                    <div className={cn("grid gap-6", cols)}>
                      {block.images.map((img) => (
                        <Reveal key={img.id}>
                          <figure className="overflow-hidden rounded-2xl">
                            <img
                              src={img.url}
                              alt={(isRtl ? img.altAr : img.altEn) || title}
                              className="h-full w-full object-cover"
                            />
                            {(isRtl ? img.captionAr : img.captionEn) && (
                              <figcaption className="mt-2.5 text-xs opacity-75">
                                {isRtl ? img.captionAr : img.captionEn}
                              </figcaption>
                            )}
                          </figure>
                        </Reveal>
                      ))}
                    </div>
                  </div>
                </section>
              );
            }

            if (block.type === "IMAGE_AND_TEXT") {
              const img = block.images[0];
              const mediaEnd = block.mediaSide === "end";
              return (
                <section key={block.id} className={cn(themeCls, spaceCls)}>
                  <div className="mx-auto grid max-w-[1440px] items-center gap-10 px-6 sm:px-10 lg:grid-cols-12 lg:px-16">
                    {img?.url && (
                      <div
                        className={cn(
                          "overflow-hidden rounded-2xl lg:col-span-7",
                          mediaEnd && "lg:order-2"
                        )}
                      >
                        <img
                          src={img.url}
                          alt={(isRtl ? img.altAr : img.altEn) || title}
                          className="w-full object-cover"
                        />
                      </div>
                    )}
                    <div
                      className={cn(
                        "space-y-4 lg:col-span-5",
                        mediaEnd && "lg:order-1"
                      )}
                    >
                      {eyebrow && (
                        <p
                          className={cn(
                            "text-xs font-bold tracking-widest uppercase",
                            isLight ? "text-brand-indigo" : "text-brand-sky"
                          )}
                        >
                          {eyebrow}
                        </p>
                      )}
                      {heading && (
                        <h3 className="font-display-active text-2xl font-bold sm:text-4xl">
                          {heading}
                        </h3>
                      )}
                      {body && (
                        <p className="font-body-active whitespace-pre-line text-base opacity-85">
                          {body}
                        </p>
                      )}
                    </div>
                  </div>
                </section>
              );
            }

            if (block.type === "VIDEO_EMBED") {
              if (!block.videoUrl) return null;
              const embedSrc = getEmbedIframeUrl(block.videoUrl);
              return (
                <section key={block.id} className={cn(themeCls, spaceCls)}>
                  <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
                    {heading && (
                      <h3 className="font-display-active mb-6 text-2xl font-bold sm:text-3xl">
                        {heading}
                      </h3>
                    )}
                    <div className="overflow-hidden rounded-2xl border border-brand-white/15 bg-brand-charcoal">
                      {embedSrc ? (
                        <div className="aspect-video w-full">
                          <iframe
                            src={embedSrc}
                            title={heading || title}
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            className="h-full w-full border-0"
                          />
                        </div>
                      ) : (
                        <video
                          src={block.videoUrl}
                          poster={block.videoPosterUrl || undefined}
                          controls={!block.autoplayLoop}
                          autoPlay={Boolean(block.autoplayLoop)}
                          loop={Boolean(block.autoplayLoop)}
                          muted={Boolean(block.autoplayLoop)}
                          playsInline
                          className="w-full"
                        />
                      )}
                    </div>
                  </div>
                </section>
              );
            }

            if (block.type === "HEADING_SUBHEADING") {
              return (
                <section key={block.id} className={cn(themeCls, spaceCls)}>
                  <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
                    <Reveal className="max-w-4xl space-y-4">
                      {eyebrow && (
                        <p
                          className={cn(
                            "text-xs font-bold tracking-widest uppercase",
                            isLight ? "text-brand-orange" : "text-brand-sky"
                          )}
                        >
                          {eyebrow}
                        </p>
                      )}
                      {heading && (
                        <h2 className="font-display-active text-3xl font-bold sm:text-5xl">
                          {heading}
                        </h2>
                      )}
                      {subheading && (
                        <p className="font-body-active text-lg opacity-80 sm:text-xl">
                          {subheading}
                        </p>
                      )}
                    </Reveal>
                  </div>
                </section>
              );
            }

            // TEXT_SECTION and BACKGROUND_SECTION
            return (
              <section key={block.id} className={cn(themeCls, spaceCls)}>
                <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
                  <Reveal className="max-w-4xl space-y-5">
                    {eyebrow && (
                      <p
                        className={cn(
                          "text-xs font-bold tracking-widest uppercase",
                          isLight ? "text-brand-indigo" : "text-brand-sky"
                        )}
                      >
                        {eyebrow}
                      </p>
                    )}
                    {heading && (
                      <h3 className="font-display-active text-2xl font-bold sm:text-4xl">
                        {heading}
                      </h3>
                    )}
                    {body && (
                      <p className="font-body-active whitespace-pre-line text-base opacity-85 sm:text-lg">
                        {body}
                      </p>
                    )}
                    {block.images.length > 0 && (
                      <div className="grid gap-6 pt-4 sm:grid-cols-2">
                        {block.images.map((img) => (
                          <img
                            key={img.id}
                            src={img.url}
                            alt={(isRtl ? img.altAr : img.altEn) || title}
                            className="w-full rounded-2xl object-cover"
                          />
                        ))}
                      </div>
                    )}
                  </Reveal>
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* 5. NEXT / PREVIOUS CASE STUDY NAVIGATION */}
      {!isAdminInlinePreview && (prevProject || nextProject) && (
        <section className="border-t border-brand-white/12 bg-brand-indigo/35 py-16">
          <div className="mx-auto grid max-w-[1440px] gap-6 px-6 sm:px-10 md:grid-cols-2 lg:px-16">
            {prevProject ? (
              <Link
                href={`/work/${prevProject.slug}${previewSuffix}`}
                data-cursor="view"
                className="group rounded-2xl border border-brand-white/15 bg-brand-charcoal/80 p-7 transition-colors hover:border-brand-electric"
              >
                <span className="text-xs font-semibold tracking-wider text-brand-sky uppercase">
                  {isRtl ? "المشروع السابق" : "Previous Case Study"}
                </span>
                <h3 className="font-display-active mt-2 text-2xl font-bold text-brand-white group-hover:text-brand-orange">
                  {isRtl ? prevProject.titleAr : prevProject.titleEn}
                </h3>
              </Link>
            ) : (
              <div />
            )}

            {nextProject && (
              <Link
                href={`/work/${nextProject.slug}${previewSuffix}`}
                data-cursor="view"
                className="group flex items-center justify-between rounded-2xl border border-brand-white/15 bg-brand-charcoal/80 p-7 transition-colors hover:border-brand-electric"
              >
                <div>
                  <span className="text-xs font-semibold tracking-wider text-brand-sky uppercase">
                    {isRtl ? "المشروع التالي" : "Next Case Study"}
                  </span>
                  <h3 className="font-display-active mt-2 text-2xl font-bold text-brand-white group-hover:text-brand-orange">
                    {isRtl ? nextProject.titleAr : nextProject.titleEn}
                  </h3>
                </div>
                <ForwardArrow className="h-6 w-6 text-brand-orange" />
              </Link>
            )}
          </div>
        </section>
      )}
    </article>
  );
}
