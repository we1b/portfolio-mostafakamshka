import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  clampFloatingCardsList,
  MAX_HERO_FLOATING_CARDS,
  resolveVisibleFloatingCards,
} from "./floating-cards.ts";
import type { HeroFloatingCardItem } from "../../types/hero.ts";

function makeCard(i: number, visible = true): HeroFloatingCardItem {
  return {
    id: `card-${i}`,
    sourceType: "design",
    imageUrl: `/uploads/site/card-${i}.webp`,
    titleEn: `Card ${i}`,
    titleAr: `كارت ${i}`,
    visible,
    sortOrder: i,
  };
}

describe("Hero Floating Cards Helpers", () => {
  it("filters hidden or empty cards, preserves sortOrder, and enforces max 6 cards", () => {
    const input: HeroFloatingCardItem[] = [
      { ...makeCard(4, true), sortOrder: 10 },
      { ...makeCard(1, false), sortOrder: 0 }, // hidden
      { ...makeCard(2, true), sortOrder: 2 },
      { ...makeCard(99, true), imageUrl: "   ", sortOrder: 1 }, // blank URL
      ...Array.from({ length: 6 }, (_, idx) => ({
        ...makeCard(20 + idx, true),
        sortOrder: 20 + idx,
      })),
    ];

    const resolved = resolveVisibleFloatingCards(input);
    assert.equal(resolved.length, MAX_HERO_FLOATING_CARDS);
    assert.equal(resolved[0].id, "card-2");
    assert.equal(resolved[1].id, "card-4");
  });

  it("clamps dashboard list at 6 items and reindexes sortOrder", () => {
    const eightCards = Array.from({ length: 8 }, (_, idx) =>
      makeCard(idx, true)
    );
    const clamped = clampFloatingCardsList(eightCards);
    assert.equal(clamped.length, 6);
    assert.deepEqual(
      clamped.map((c) => c.sortOrder),
      [0, 1, 2, 3, 4, 5]
    );
  });
});
