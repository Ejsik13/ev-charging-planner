import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  translations,
  type Language,
  type TranslationSet,
} from "./translations";

interface LanguageContextValue {
  lang: Language;
  locale: string;
  t: TranslationSet;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
}

const STORAGE_KEY = "ev-planner-lang";

const LanguageContext = createContext<LanguageContextValue | null>(null);

function getInitialLanguage(): Language {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "pl" || saved === "en") return saved;
  } catch {
    // Ignore storage access failures in restricted environments
  }
  return "pl";
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(getInitialLanguage);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage write errors
    }
  }, [lang]);

  const setLang = (next: Language) => setLangState(next);
  const toggleLang = () =>
    setLangState((prev) => (prev === "pl" ? "en" : "pl"));

  const value: LanguageContextValue = {
    lang,
    locale: lang === "pl" ? "pl-PL" : "en-GB",
    t: translations[lang],
    setLang,
    toggleLang,
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return ctx;
}
