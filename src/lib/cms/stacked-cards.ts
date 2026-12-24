import type { CmsProject, CmsStackedCardItem } from "@/types/cms";

export function resolveStackedCards(
  customCards: CmsStackedCardItem[] | undefined,
  projects: CmsProject[]
): CmsStackedCardItem[] {
  const configured = (customCards || [])
    .filter((c) => c.visible && c.imageUrl)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  if (configured.length > 0) return configured;

  return (projects || [])
    .filter((p) => p.status === "PUBLISHED")
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .slice(0, 5)
    .map((p, idx) => {
      const cover =
        p.coverImageUrl ||
        p.showcaseImages[0] ||
        p.blocks.find((b) => b.images[0]?.url)?.images[0]?.url ||
        "";
      return {
        id: `proj-stack-${p.id}`,
        imageUrl: cover,
        titleEn: p.titleEn,
        titleAr: p.titleAr,
        subtitleEn: p.categoryEn,
        subtitleAr: p.categoryAr,
        href: `/work/${p.slug}`,
        visible: true,
        sortOrder: idx,
      };
    })
    .filter((c) => Boolean(c.imageUrl));
}
