import type { IsoDate } from "@/core/dates";
import type { Currency } from "@/currencies";

export interface Rate {
  rate: number;
  date: IsoDate;
}

export async function fetchRate(currency: Currency): Promise<Rate> {
  const response = await fetch(`/api/rates/${currency}`);
  if (!response.ok) throw new Error(`Rate request failed with status ${response.status}`);
  return response.json();
}
