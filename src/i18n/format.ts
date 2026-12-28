import { toLatinDigits } from "@/core/digits";
import type { IsoDate, IsoMonth } from "@/core/dates";
import type { Currency } from "@/currencies";
import type { Locale } from "./index";

const REGION: Partial<Record<Locale, string>> = { id: "id-ID", en: "en-GB", zh: "zh-Hans" };
// Always 0-9, so a number that is shown can also be typed and read back.
const tag = (locale: Locale) => `${REGION[locale] ?? locale}-u-nu-latn`;

export function formatNumber(locale: Locale, value: number, maxDecimals = 0): string {
  return new Intl.NumberFormat(tag(locale), { maximumFractionDigits: maxDecimals }).format(value);
}

export function formatIdr(locale: Locale, value: number, maxDecimals = 0): string {
  return `Rp${formatNumber(locale, value, maxDecimals)}`;
}

/** "¥", "HK$", or the code when there is no clear sign, such as "SGD". */
export function currencySign(currency: Currency): string {
  const parts = new Intl.NumberFormat("en-US", { style: "currency", currency }).formatToParts(1);
  return parts.find((part) => part.type === "currency")?.value ?? currency;
}

/** One unit of a foreign currency, such as "¥1" or "SGD 1". */
export function formatUnit(currency: Currency): string {
  const sign = currencySign(currency);
  return sign === currency ? `${sign} 1` : `${sign}1`;
}

/** "1 day", "5 days", with the plural form of each language. */
export function formatDays(locale: Locale, count: number): string {
  return new Intl.NumberFormat(tag(locale), { style: "unit", unit: "day", unitDisplay: "long" }).format(count);
}

export function formatDate(locale: Locale, date: IsoDate, withYear = true): string {
  return new Intl.DateTimeFormat(tag(locale), {
    day: "numeric",
    month: "short",
    year: withYear ? "numeric" : undefined,
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

/** "January 2027". */
export function formatMonth(locale: Locale, month: IsoMonth): string {
  const format = new Intl.DateTimeFormat(tag(locale), { month: "long", year: "numeric", timeZone: "UTC" });
  return format.format(new Date(`${month}-01T00:00:00Z`));
}

/** Date and time on the visitor's own clock. */
export function formatDateTime(locale: Locale, moment: Date): string {
  return new Intl.DateTimeFormat(tag(locale), { dateStyle: "medium", timeStyle: "short" }).format(moment);
}

/** The period of a city's data: "2025", or "2026-07/2026-09" as two months. */
export function formatPeriod(locale: Locale, period: string): string {
  if (!period.includes("/")) return period;
  const month = new Intl.DateTimeFormat(tag(locale), { month: "short", year: "numeric", timeZone: "UTC" });
  return period
    .split("/")
    .map((part) => month.format(new Date(`${part}-01T00:00:00Z`)))
    .join(" – ");
}

/** A whole amount typed by a person: keeps the digits, ignores separators, and stops at 12 digits. */
export function parseAmount(text: string): number {
  return Number(toLatinDigits(text).replace(/\D/g, "").slice(0, 12));
}

/**
 * A typed amount that may have decimals. One separator is the decimal sign. A repeated one groups
 * thousands, and when both kinds appear the last one is the decimal sign.
 */
export function parseDecimal(typed: string): number {
  const text = toLatinDigits(typed);
  const marks = text.match(/[.,]/g) ?? [];
  const last = marks.at(-1);
  const isDecimal = last !== undefined && marks.filter((mark) => mark === last).length === 1;
  const at = isDecimal ? text.lastIndexOf(last) : text.length;
  return Number(`${text.slice(0, at).replace(/\D/g, "")}.${text.slice(at).replace(/\D/g, "")}0`);
}
