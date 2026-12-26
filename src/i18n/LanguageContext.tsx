import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from "react";
import { type Language, t, type TranslationKey } from "./translations";

interface LanguageContextType {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
  isRTL: boolean;
}

const LanguageContext = createContext<LanguageContextType | null>(null);

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [lang, setLangState] = useState<Language>(() => {
    let stored: string | null = null;
    try { stored = localStorage.getItem("game-language"); } catch { /* storage unavailable */ }
    return stored === "en" ? "en" : "ar";
  });

  const setLang = useCallback((l: Language) => {
    setLangState(l);
    try { localStorage.setItem("game-language", l); } catch { /* storage unavailable */ }
  }, []);

  useEffect(() => {
    document.body.style.direction = lang === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = lang;
  }, [lang]);

  const translate = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>) => t(key, lang, params),
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, t: translate, isRTL: lang === "ar" }}>
      {children}
    </LanguageContext.Provider>
  );
};

const FALLBACK: LanguageContextType = {
  lang: "ar",
  setLang: (l) => {
    try { localStorage.setItem("game-language", l); } catch { /* ignore */ }
  },
  t: (key, params) => t(key, "ar", params),
  isRTL: true,
};

export const useLanguage = () => {
  // Fall back instead of throwing so a missing provider (e.g. during hot reload)
  // can never blank the whole screen.
  return useContext(LanguageContext) ?? FALLBACK;
};
