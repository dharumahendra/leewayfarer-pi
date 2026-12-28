// docs/08-calculation-rules.md, section 9.
import type { Locale } from "@/i18n";
import { toLatinDigits } from "./digits";
import { AND, WORDS, type Kind } from "./quick-entry-words";

export const CATEGORIES = [
  "food",
  "transport",
  "shopping",
  "bills",
  "entertainment",
  "health",
  "other",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const MAX_ENTRY_IDR = 1_000_000_000;

export type QuickEntry =
  | {
      ok: true;
      text: string;
      type: "income" | "expense";
      amountIdr: number;
      category: Category;
      note: string;
      /** The amount was guessed. Show it with a "check again" mark. */
      needsReview: boolean;
    }
  | { ok: false; text: string; reason: "missing_amount" | "too_large" };

const AMOUNT = /(?:rp\.?\s*)?(\d+(?:[.,]\d+)*)(?:\s*(ribu|rb|k|juta|jt)(?![a-z]))?/gi;

const separator = (locale: Locale) =>
  new RegExp(`,\\s+|[;،؛，、；]|\\r?\\n|\\s+(?:${AND.en}|${AND.id}|${AND[locale]})\\s+`, "i");

/**
 * Makes different spellings of one word equal: "Café" and "cafe", "फ़िल्म" and "फिल्म", "أكل" and "اكل".
 * The marks removed are Latin accents, the Hindi and Bengali dot below, and Arabic vowels and hamza.
 */
const simplify = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f\u093c\u09bc\u064b-\u065f\u0670\u0640]/g, "")
    .replace(/œ/g, "oe")
    .replace(/ى|ی/g, "ي")
    .replace(/ک/g, "ك")
    .replace(/ة|ہ|ھ/g, "ه");

const KIND_BY_WORD = new Map(
  Object.entries(WORDS).map(([locale, kinds]) => [
    locale as Locale,
    new Map(
      Object.entries(kinds).flatMap(([kind, words]) =>
        words.split(" ").map((word) => [simplify(word), kind as Kind] as const),
      ),
    ),
  ]),
);
const CHINESE_WORDS = [...KIND_BY_WORD.get("zh")!].sort(([a], [b]) => b.length - a.length);

function findKind(note: string, locale: Locale): Kind | undefined {
  const text = simplify(note);
  // Vowel signs of Hindi and Bengali are marks, not letters.
  const words = text.split(/[^\p{L}\p{M}]+/u).filter(Boolean);

  // One word can mean different things ("air" is water in Indonesian), so the user's language goes first, then English.
  for (const language of new Set<Locale>([locale, "en", ...KIND_BY_WORD.keys()])) {
    if (language === "zh") {
      const found = CHINESE_WORDS.find(([word]) => text.includes(word));
      if (found) return found[1];
      continue;
    }
    const kinds = KIND_BY_WORD.get(language)!;
    const found = words.map((word) => kinds.get(word) ?? kinds.get(word.replace(/s$|^ال/, ""))).filter(Boolean);
    // "Food bonus" is income, whatever comes first.
    if (found.length > 0) return found.includes("income") ? "income" : found[0];
  }
}

function toNumber(digits: string, unit: string | undefined): number {
  const isMillions = unit === "jt" || unit === "juta";
  // "35.000" and "1,500,000" use thousands separators. "1.250jt" does not: that is 1.25 million.
  if (!isMillions && /^\d{1,3}(?:[.,]\d{3})+$/.test(digits)) return Number(digits.replace(/[.,]/g, ""));
  // Rupiah with cents, "35.000,00".
  if (/^\d{1,3}(?:\.\d{3})+,\d{1,2}$/.test(digits)) return Number(digits.replace(/\./g, "").replace(",", "."));
  return Number(digits.replace(",", "."));
}

interface Amount {
  value: number;
  hasUnit: boolean;
  guessed: boolean;
  start: number;
  end: number;
}

function findAmounts(text: string): Amount[] {
  return [...text.matchAll(AMOUNT)].flatMap((match) => {
    const unit = match[2]?.toLowerCase();
    let value = toNumber(match[1] ?? "", unit);
    if (!Number.isFinite(value)) return [];

    const guessed = !unit && value < 1_000;
    if (unit === "jt" || unit === "juta") value *= 1_000_000;
    else if (unit || guessed) value *= 1_000;

    value = Math.round(value);
    if (value === 0) return [];
    return [{ value, hasUnit: Boolean(unit), guessed, start: match.index, end: match.index + match[0].length }];
  });
}

function parsePart(text: string, locale: Locale): QuickEntry {
  // With several numbers ("2 kopi 20rb"), prefer one that carries a unit, then the largest.
  const [amount] = findAmounts(text).sort((a, b) => Number(b.hasUnit) - Number(a.hasUnit) || b.value - a.value);
  if (!amount) return { ok: false, text, reason: "missing_amount" };
  if (amount.value > MAX_ENTRY_IDR) return { ok: false, text, reason: "too_large" };

  const note = `${text.slice(0, amount.start)} ${text.slice(amount.end)}`
    .replace(/^\s*[+-]/, "")
    .replace(/\s+/g, " ")
    .trim();
  const kind = findKind(note, locale);
  const isIncome = text.startsWith("+") || kind === "income";
  return {
    ok: true,
    text,
    type: isIncome ? "income" : "expense",
    amountIdr: amount.value,
    category: isIncome || !kind ? "other" : (kind as Category),
    note,
    needsReview: amount.guessed,
  };
}

/** `locale` is the language of the screen. Words of the other languages are recognised too. */
export function parseQuickEntry(input: string, locale: Locale = "en"): QuickEntry[] {
  return toLatinDigits(input)
    .split(separator(locale))
    .map((part) => part.trim().replace(/,$/, ""))
    .filter((part) => part !== "")
    .map((part) => parsePart(part, locale));
}
