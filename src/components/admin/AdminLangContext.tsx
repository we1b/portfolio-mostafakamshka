"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type AdminLang = "en" | "ar";

const STORAGE_KEY = "mk_admin_lang";

interface AdminLangContextValue {
  lang: AdminLang;
  isAr: boolean;
  setLang: (next: AdminLang) => void;
  toggleLang: () => void;
  t: (en: string, ar: string) => string;
}

const AdminLangContext = createContext<AdminLangContextValue>({
  lang: "en",
  isAr: false,
  setLang: () => {},
  toggleLang: () => {},
  t: (en) => en,
});

export function AdminLangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<AdminLang>("en");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "ar" || saved === "en") {
        setLangState(saved);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const setLang = (next: AdminLang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

  const toggleLang = () => setLang(lang === "en" ? "ar" : "en");
  const isAr = lang === "ar";
  const t = (en: string, ar: string) => (isAr ? ar : en);

  return (
    <AdminLangContext.Provider value={{ lang, isAr, setLang, toggleLang, t }}>
      <div dir={isAr ? "rtl" : "ltr"}>{children}</div>
    </AdminLangContext.Provider>
  );
}

export function useAdminLang() {
  return useContext(AdminLangContext);
}

export function FieldHelp({ en, ar }: { en: string; ar: string }) {
  const { isAr } = useAdminLang();
  return (
    <p className="mt-1 text-[11px] leading-relaxed text-brand-white/55">
      {isAr ? ar : en}
    </p>
  );
}
