"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { Language, translations } from "@/lib/i18n/translations";
import { apiRequest } from "@/lib/api";

type LanguageContextType = {
  language: Language;
  isHindi: boolean;
  setLanguage: (lang: Language) => Promise<void>;
  t: (key: string, defaultText?: string) => string;
  syncUserLanguage: (preferredLanguage?: string) => void;
  resetLanguageOnLogout: () => void;
};

const LanguageContext = createContext<LanguageContextType>({
  language: "en",
  isHindi: false,
  setLanguage: async () => {},
  t: (key: string, defaultText?: string) => defaultText || key,
  syncUserLanguage: () => {},
  resetLanguageOnLogout: () => {},
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");

  // Load language preference on initial render
  useEffect(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("kisanflow_token") : null;
    if (!token) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("kisanflow_lang");
      }
      setLanguageState("en");
      return;
    }

    const saved = localStorage.getItem("kisanflow_lang") as Language;
    if (saved === "en" || saved === "hi") {
      setLanguageState(saved);
    }

    void apiRequest<{ user: { preferredLanguage?: string } }>("/auth/me")
      .then((data) => {
        if (data?.user?.preferredLanguage) {
          const userLang = data.user.preferredLanguage === "hi" ? "hi" : "en";
          setLanguageState(userLang);
          localStorage.setItem("kisanflow_lang", userLang);
        }
      })
      .catch(() => {
        if (typeof window !== "undefined") {
          localStorage.removeItem("kisanflow_token");
          localStorage.removeItem("kisanflow_lang");
        }
        setLanguageState("en");
      });
  }, []);

  function syncUserLanguage(preferredLanguage?: string) {
    if (preferredLanguage === "hi" || preferredLanguage === "en") {
      const lang = preferredLanguage as Language;
      setLanguageState(lang);
      localStorage.setItem("kisanflow_lang", lang);
    }
  }

  function resetLanguageOnLogout() {
    if (typeof window !== "undefined") {
      localStorage.removeItem("kisanflow_token");
      localStorage.removeItem("kisanflow_lang");
    }
    setLanguageState("en");
  }

  async function setLanguage(newLang: Language) {
    setLanguageState(newLang);
    localStorage.setItem("kisanflow_lang", newLang);

    const token = typeof window !== "undefined" ? localStorage.getItem("kisanflow_token") : null;
    if (token) {
      try {
        await apiRequest("/auth/language", {
          method: "PATCH",
          body: JSON.stringify({ preferredLanguage: newLang }),
        });
      } catch (err) {
        console.warn("Failed to persist language preference to backend:", err);
      }
    }
  }

  function t(key: string, defaultText?: string): string {
    const dict = translations[language] || translations.en;
    if (dict && (dict as Record<string, string>)[key] !== undefined) {
      return (dict as Record<string, string>)[key];
    }
    const fallbackDict = translations.en;
    if (fallbackDict && (fallbackDict as Record<string, string>)[key] !== undefined) {
      return (fallbackDict as Record<string, string>)[key];
    }
    return defaultText || key;
  }

  return (
    <LanguageContext.Provider
      value={{
        language,
        isHindi: language === "hi",
        setLanguage,
        t,
        syncUserLanguage,
        resetLanguageOnLogout,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}

