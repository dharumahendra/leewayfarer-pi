import ar from "./ar.json";
import bn from "./bn.json";
import en from "./en.json";
import es from "./es.json";
import fr from "./fr.json";
import hi from "./hi.json";
import id from "./id.json";
import pt from "./pt.json";
import ur from "./ur.json";
import zh from "./zh.json";

/** Indonesian and English first, then the rest of the ten most spoken languages (D-26). */
export const LOCALES = ["id", "en", "zh", "hi", "es", "ar", "fr", "bn", "pt", "ur"] as const;
export type Locale = (typeof LOCALES)[number];
export type MessageKey = keyof typeof id;
export type Translate = (key: MessageKey, values?: Record<string, string>) => string;

// The type makes a missing key a compile error. The payment test page exists only in Indonesian and English.
type Messages = Record<Exclude<MessageKey, `testPayment.${string}`>, string>;
const messages: Record<Locale, Messages & Partial<Record<MessageKey, string>>> = {
  id,
  en,
  zh,
  hi,
  es,
  ar,
  fr,
  bn,
  pt,
  ur,
};

export function isRtl(locale: Locale): boolean {
  return locale === "ar" || locale === "ur";
}

export function translate(locale: Locale, key: MessageKey, values: Record<string, string> = {}): string {
  return (messages[locale][key] ?? en[key]).replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = values[name];
    if (value === undefined) return match;
    // Isolate marks keep amounts and dates in one piece inside right-to-left text.
    return isRtl(locale) ? `\u2068${value}\u2069` : value;
  });
}

/** First language of the visitor that we have. English when there is none. */
export function pickLocale(languages: readonly string[]): Locale {
  for (const language of languages) {
    const base = language.toLowerCase().split("-")[0];
    const found = LOCALES.find((locale) => locale === base);
    if (found) return found;
  }
  return "en";
}
