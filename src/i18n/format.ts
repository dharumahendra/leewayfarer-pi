import type { IsoDate } from "@/core/dates";
import type { Currency } from "@/currencies";
import type { Locale } from "./index";

const TAG: Record<Locale, string> = { id: "id-ID", en: "en-GB" };

export function formatNumber(locale: Locale, value: number, maxDecimals = 0): string {
  return new Intl.NumberFormat(TAG[locale], { maximumFractionDigits: maxDecimals }).format(value);
}

export function formatIdr(locale: Locale, value: number, maxDecimals = 0): string {
  return `Rp${formatNumber(locale, value, maxDecimals)}`;
}

/** One unit of a foreign currency, such as "¥1" or "SGD 1". */
export function formatUnit(currency: Currency): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 })
    .format(1)
    .replace(/\s/g, " ");
}

export function formatDate(locale: Locale, date: IsoDate, withYear = true): string {
  return new Intl.DateTimeFormat(TAG[locale], {
    day: "numeric",
    month: "short",
    year: withYear ? "numeric" : undefined,
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

/** Rupiah typed by a person: keeps the digits, ignores separators, and stops at 12 digits. */
export function parseIdr(text: string): number {
  return Number(text.replace(/\D/g, "").slice(0, 12));
}
