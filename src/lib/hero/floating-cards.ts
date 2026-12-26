import type { HeroFloatingCardItem } from "@/types/hero";

export const MAX_HERO_FLOATING_CARDS = 6;

export function resolveVisibleFloatingCards(
  cards: HeroFloatingCardItem[] | undefined
): HeroFloatingCardItem[] {
  return [...(cards || [])]
    .filter((card) => Boolean(card && card.visible && card.imageUrl?.trim()))
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .slice(0, MAX_HERO_FLOATING_CARDS);
}

export function clampFloatingCardsList(
  cards: HeroFloatingCardItem[]
): HeroFloatingCardItem[] {
  return cards
    .slice(0, MAX_HERO_FLOATING_CARDS)
    .map((card, idx) => ({ ...card, sortOrder: idx }));
}
