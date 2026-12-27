import type { IsoDate } from "@/core/dates";
import type { Currency } from "@/currencies";
import type { Locale } from "@/i18n";
import raw from "../data/cities.json";

export type CostLevel = "hemat" | "sedang";
export type CityNote =
  | "perNight"
  | "nationalAverage"
  | "allVisitors"
  | "partialCategories"
  | "convertedFromUsd"
  | "longStays";

export interface City {
  id: string;
  name: Record<Locale, string>;
  currency: Currency;
  /** Per person per day, in `currency`. `hemat` is null when the source does not split spending. */
  dailyCost: { hemat: number | null; sedang: number };
  /** A year, or a first and last month: "2026-07/2026-09". */
  period: string;
  notes: CityNote[];
  sources: { label: string; url: string; readOn: IsoDate; licence: { label: string; url: string } }[];
}

// JSON widens the literal types to string. tests/data/cities.test.ts checks the real values.
export const CITIES = raw as readonly City[];
