import en from "./en.json";
import id from "./id.json";

export const LOCALES = ["id", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export type MessageKey = keyof typeof id;

// The type makes a key that is missing from en.json a compile error.
const messages: Record<Locale, Record<MessageKey, string>> = { id, en };

export function translate(locale: Locale, key: MessageKey, values: Record<string, string> = {}): string {
  return messages[locale][key].replace(/\{(\w+)\}/g, (match, name: string) => values[name] ?? match);
}
