// docs/08-calculation-rules.md, sections 1 to 3.
import { addDays, daysBetween, type IsoDate } from "./dates";
import { roundUpTo } from "./rounding";

export interface TripCost {
  dailyCostForeign: number;
  days: number;
  /** Rupiah for one unit of the foreign currency. */
  rate: number;
  flightIdr: number;
  otherIdr: number;
  bufferPct: number;
}

export function calculateTarget(cost: TripCost): number {
  const foreign = cost.dailyCostForeign * cost.days;
  const base = cost.flightIdr + cost.otherIdr + foreign * cost.rate;
  return roundUpTo(base * (1 + cost.bufferPct / 100), 1_000);
}

export interface CostParts {
  foreignIdr: number;
  flightIdr: number;
  otherIdr: number;
  /** The buffer plus the rounding of the target, so the parts always add up. */
  bufferIdr: number;
  targetIdr: number;
}

export function calculateCostParts(cost: TripCost): CostParts {
  const { flightIdr, otherIdr } = cost;
  const targetIdr = calculateTarget(cost);
  const foreignIdr = Math.round(cost.dailyCostForeign * cost.days * cost.rate);
  return { foreignIdr, flightIdr, otherIdr, bufferIdr: targetIdr - foreignIdr - flightIdr - otherIdr, targetIdr };
}

export interface PlanInput {
  targetIdr: number;
  /** Opening savings plus every recorded deposit. */
  savedIdr: number;
  capacityIdrPerDay: number;
  today: IsoDate;
  departDate: IsoDate;
}

export type Plan =
  | { status: "reached"; percent: 100; remainingIdr: 0 }
  /** Departure is today or already past: ask for a new date. */
  | { status: "date_passed"; percent: number; remainingIdr: number }
  | {
      status: "active";
      percent: number;
      remainingIdr: number;
      daysLeft: number;
      neededPerDayIdr: number;
      /** Null when the user cannot save anything per day. */
      forecast: { daysToReach: number; reachDate: IsoDate; daysLate: number } | null;
    };

export function calculatePercent(savedIdr: number, targetIdr: number): number {
  if (targetIdr <= 0) return 100;
  return Math.min(100, Math.max(0, Math.floor((savedIdr * 100) / targetIdr)));
}

export function calculateRemaining(targetIdr: number, savedIdr: number): number {
  return Math.max(0, targetIdr - savedIdr);
}

export function calculatePlan(input: PlanInput): Plan {
  const remainingIdr = calculateRemaining(input.targetIdr, input.savedIdr);
  if (remainingIdr === 0) return { status: "reached", percent: 100, remainingIdr: 0 };

  const percent = calculatePercent(input.savedIdr, input.targetIdr);
  const daysLeft = daysBetween(input.today, input.departDate);
  if (daysLeft <= 0) return { status: "date_passed", percent, remainingIdr };

  const neededPerDayIdr = roundUpTo(remainingIdr / daysLeft, 500);
  if (input.capacityIdrPerDay <= 0) {
    return { status: "active", percent, remainingIdr, daysLeft, neededPerDayIdr, forecast: null };
  }

  const daysToReach = roundUpTo(remainingIdr / input.capacityIdrPerDay, 1);
  return {
    status: "active",
    percent,
    remainingIdr,
    daysLeft,
    neededPerDayIdr,
    forecast: {
      daysToReach,
      reachDate: addDays(input.today, daysToReach),
      daysLate: daysToReach - daysLeft,
    },
  };
}

/** A what-if rate, not a prediction. `changePct` runs from -10 to 10. */
export function simulateRate(rate: number, changePct: number): number {
  return rate * (1 + changePct / 100);
}

export interface RateAlertInput {
  targetIdr: number;
  /** Target at the last alert. Reset it when the user edits the trip. */
  alertBaseTargetIdr: number;
  lastAlertDate: IsoDate | null;
  today: IsoDate;
  thresholdPct: number;
}

export function shouldSendRateAlert(input: RateAlertInput): boolean {
  if (input.alertBaseTargetIdr <= 0) return false;
  if (input.lastAlertDate !== null && daysBetween(input.lastAlertDate, input.today) <= 3) return false;
  const change = Math.abs(input.targetIdr - input.alertBaseTargetIdr);
  return change * 100 >= input.thresholdPct * input.alertBaseTargetIdr;
}
