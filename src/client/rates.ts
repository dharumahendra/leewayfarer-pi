import type { IsoDate } from "@/core/dates";
import type { Currency } from "@/currencies";

export interface Rate {
  rate: number;
  date: IsoDate;
}

export interface PiPrice {
  idr: number;
  /** When the source last saw this price. */
  pricedAt: Date;
  /** When we got the answer. The age of the price is counted up to here. */
  receivedAt: Date;
}

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path} failed with status ${response.status}`);
  return response.json();
}

export const fetchRate = (currency: Currency) => getJson<Rate>(`/api/rates/${currency}`);

export async function fetchPiPrice(): Promise<PiPrice> {
  const { idr, pricedAt } = await getJson<{ idr: number; pricedAt: string }>("/api/pi-price");
  return { idr, pricedAt: new Date(pricedAt), receivedAt: new Date() };
}
