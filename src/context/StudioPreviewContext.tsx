"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { DEFAULT_HERO_EXPERIENCE } from "@/data/default-hero-config";
import type { HeroExperienceConfig } from "@/types/hero";

export type EnglishDisplayCandidate =
  | "syne"
  | "clash"
  | "instrument"
  | "archivo";

interface StudioPreviewContextValue {
  englishDisplayFont: EnglishDisplayCandidate;
  setEnglishDisplayFont: (font: EnglishDisplayCandidate) => void;
  heroConfig: HeroExperienceConfig;
  setHeroConfig: React.Dispatch<React.SetStateAction<HeroExperienceConfig>>;
  resetHeroConfig: () => void;
}

const StudioPreviewContext = createContext<StudioPreviewContextValue | null>(
  null
);

const FONT_STORAGE_KEY = "mk-studio-en-display-preview";

export function StudioPreviewProvider({ children }: { children: ReactNode }) {
  const [englishDisplayFont, setEnglishDisplayFontState] =
    useState<EnglishDisplayCandidate>("syne");
  const [heroConfig, setHeroConfig] = useState<HeroExperienceConfig>(
    DEFAULT_HERO_EXPERIENCE
  );

  useEffect(() => {
    const saved = window.localStorage.getItem(
      FONT_STORAGE_KEY
    ) as EnglishDisplayCandidate | null;
    const valid: EnglishDisplayCandidate[] = [
      "syne",
      "clash",
      "instrument",
      "archivo",
    ];
    const initial = saved && valid.includes(saved) ? saved : "syne";
    setEnglishDisplayFontState(initial);
    document.documentElement.setAttribute("data-en-display", initial);
  }, []);

  const setEnglishDisplayFont = (font: EnglishDisplayCandidate) => {
    setEnglishDisplayFontState(font);
    document.documentElement.setAttribute("data-en-display", font);
    window.localStorage.setItem(FONT_STORAGE_KEY, font);
  };

  const resetHeroConfig = () => {
    setHeroConfig(DEFAULT_HERO_EXPERIENCE);
  };

  return (
    <StudioPreviewContext.Provider
      value={{
        englishDisplayFont,
        setEnglishDisplayFont,
        heroConfig,
        setHeroConfig,
        resetHeroConfig,
      }}
    >
      {children}
    </StudioPreviewContext.Provider>
  );
}

export function useStudioPreview() {
  const ctx = useContext(StudioPreviewContext);
  if (!ctx) {
    throw new Error(
      "useStudioPreview must be used within a StudioPreviewProvider"
    );
  }
  return ctx;
}
