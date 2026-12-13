"use client";

import { LOCALES } from "@/lib/i18n";
import { useLanguage } from "@/components/LanguageProvider";

type Props = {
  className?: string;
};

export function LanguageSwitcher({ className = "" }: Props) {
  const { locale, setLocale, t } = useLanguage();

  return (
    <div
      className={`lang-switch ${className}`.trim()}
      role="group"
      aria-label="Language"
    >
      {LOCALES.map((code) => {
        const label = code === "crs" ? "KR" : "EN";
        const title = code === "crs" ? "Kreol Seselwa" : "English";
        return (
          <button
            key={code}
            type="button"
            className={
              code === locale ? "lang-switch__btn is-active" : "lang-switch__btn"
            }
            aria-pressed={code === locale}
            title={code === locale ? t.meta.name : title}
            onClick={() => setLocale(code)}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
