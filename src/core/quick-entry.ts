// docs/08-calculation-rules.md, section 9.
import { toLatinDigits } from "./digits";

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

const SEPARATOR = /,\s+|[;،؛，、；]|\r?\n|\s+(?:dan|and)\s+/i;
const AMOUNT = /(?:rp\.?\s*)?(\d+(?:[.,]\d+)*)(?:\s*(ribu|rb|k|juta|jt)(?![a-z]))?/gi;
const INCOME = /^\s*\+|\b(?:gaji|bonus|terima|masuk|salary|income)\b/i;

const KEYWORDS: Record<Exclude<Category, "other">, readonly string[]> = {
  food: [
    "makan", "makanan", "minum", "minuman", "kopi", "teh", "sarapan", "jajan", "nasi", "bakso", "mie", "ayam",
    "snack", "food", "coffee", "tea", "breakfast", "lunch", "dinner", "meal", "groceries",
  ],
  transport: [
    "bensin", "parkir", "tol", "ojek", "ojol", "gojek", "grab", "taksi", "bus", "kereta", "krl", "mrt", "angkot",
    "transport", "fuel", "petrol", "parking", "toll", "taxi", "train",
  ],
  shopping: ["belanja", "baju", "celana", "sepatu", "tas", "shopping", "clothes", "shoes", "bag"],
  bills: [
    "tagihan", "listrik", "air", "pulsa", "kuota", "internet", "wifi", "kos", "kontrakan", "cicilan", "bill", "bills",
    "electricity", "water", "rent", "installment",
  ],
  entertainment: [
    "hiburan", "nonton", "bioskop", "film", "game", "konser", "netflix", "spotify", "movie", "cinema", "concert",
  ],
  health: ["obat", "dokter", "apotek", "vitamin", "klinik", "medicine", "doctor", "pharmacy", "clinic", "gym"],
};

const CATEGORY_BY_WORD = new Map<string, Category>(
  Object.entries(KEYWORDS).flatMap(([category, words]) => words.map((word) => [word, category as Category] as const)),
);

function guessCategory(note: string): Category {
  for (const word of note.toLowerCase().split(/[^\p{L}]+/u)) {
    const category = CATEGORY_BY_WORD.get(word);
    if (category) return category;
  }
  return "other";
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

function parsePart(text: string): QuickEntry {
  // With several numbers ("2 kopi 20rb"), prefer one that carries a unit, then the largest.
  const [amount] = findAmounts(text).sort((a, b) => Number(b.hasUnit) - Number(a.hasUnit) || b.value - a.value);
  if (!amount) return { ok: false, text, reason: "missing_amount" };
  if (amount.value > MAX_ENTRY_IDR) return { ok: false, text, reason: "too_large" };

  const note = `${text.slice(0, amount.start)} ${text.slice(amount.end)}`
    .replace(/^\s*[+-]/, "")
    .replace(/\s+/g, " ")
    .trim();
  const isIncome = INCOME.test(text);
  return {
    ok: true,
    text,
    type: isIncome ? "income" : "expense",
    amountIdr: amount.value,
    category: isIncome ? "other" : guessCategory(note),
    note,
    needsReview: amount.guessed,
  };
}

export function parseQuickEntry(input: string): QuickEntry[] {
  return toLatinDigits(input)
    .split(SEPARATOR)
    .map((part) => part.trim().replace(/,$/, ""))
    .filter((part) => part !== "")
    .map(parsePart);
}
