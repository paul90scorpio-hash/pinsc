import { crs } from "./crs";
import { en } from "./en";
import type { Dictionary, Locale } from "./types";

export type { Dictionary, Locale } from "./types";

export const LOCALES: Locale[] = ["en", "crs"];

export const PACKS: Record<Locale, Dictionary> = {
  en,
  crs,
};

export const LOCALE_STORAGE_KEY = "pinsc-locale";

export function isLocale(value: string): value is Locale {
  return value === "en" || value === "crs";
}

export function getPack(locale: Locale): Dictionary {
  return PACKS[locale] ?? en;
}

/** Fill `{name}` / `{count}` style placeholders. */
export function format(
  template: string,
  vars: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    vars[key] != null ? String(vars[key]) : `{${key}}`,
  );
}

export function localeHtmlLang(locale: Locale): string {
  return locale === "crs" ? "crs" : "en";
}

export function localeReplyInstruction(locale: Locale): string {
  if (locale === "crs") {
    return "Reply in Seychelles Creole (Kreol Seselwa). Keep it clear and short. Brand names Pin, Dilo, Couran, Lari, Troue, PinSC, PUC stay as written.";
  }
  return "Reply in clear English.";
}
