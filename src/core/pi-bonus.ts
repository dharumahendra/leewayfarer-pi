// docs/08-calculation-rules.md, section 4.
// The bonus is only an estimate. It must never change the target, daily saving, or percentage.
import { roundDownTo, roundUpTo } from "./rounding";

export const PI_PRICE_MAX_AGE_MS = 48 * 3_600_000;

export interface PiBonusInput {
  /** Pi the user can already spend, not locked Pi. */
  piAmount: number;
  piPriceIdr: number;
  priceFetchedAt: Date;
  now: Date;
  remainingIdr: number;
  capacityIdrPerDay: number;
}

export type PiBonus =
  | { status: "hidden"; reason: "price_stale" | "no_pi" }
  | {
      status: "shown";
      /** Rounded down for display. */
      valueIdr: number;
      /** Null when there is no daily capacity to compare with. */
      daysSaved: number | null;
      priceFetchedAt: Date;
    };

export function calculatePiBonus(input: PiBonusInput): PiBonus {
  if (input.piAmount <= 0) return { status: "hidden", reason: "no_pi" };
  if (input.now.getTime() - input.priceFetchedAt.getTime() > PI_PRICE_MAX_AGE_MS) {
    return { status: "hidden", reason: "price_stale" };
  }

  const value = input.piAmount * input.piPriceIdr;
  let daysSaved: number | null = null;
  if (input.capacityIdrPerDay > 0) {
    const without = roundUpTo(input.remainingIdr / input.capacityIdrPerDay, 1);
    const withBonus = roundUpTo(Math.max(0, input.remainingIdr - value) / input.capacityIdrPerDay, 1);
    daysSaved = without - withBonus;
  }
  return {
    status: "shown",
    valueIdr: roundDownTo(value, 1_000),
    daysSaved,
    priceFetchedAt: input.priceFetchedAt,
  };
}
