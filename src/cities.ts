import type { Currency } from "@/currencies";
import raw from "../data/cities.json";

export type CostLevel = "hemat" | "sedang";

export interface City {
  id: string;
  name: { id: string; en: string };
  currency: Currency;
  /** Per person per day, in `currency`. `hemat` is null when the source does not split spending. */
  dailyCost: { hemat: number | null; sedang: number };
}

// JSON widens `currency` to string. tests/data/cities.test.ts checks the real values.
export const CITIES = raw as readonly City[];
