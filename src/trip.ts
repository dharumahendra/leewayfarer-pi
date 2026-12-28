// What a trip is made of. Shared by the screens and the server.
import type { Spending } from "@/core/budget";
import type { IsoDate } from "@/core/dates";
import type { Membership } from "@/core/membership";
import type { Plan } from "@/core/plan";
import type { Currency } from "@/currencies";

export const MAX_DAYS = 90;
export const DEFAULT_BUFFER_PCT = 5;
export const MAX_BUFFER_PCT = 20;
/** The same limit as `parseAmount`, 12 digits. */
export const MAX_AMOUNT = 999_999_999_999;

/** The body of POST /api/trips. The server adds the currency of the city and today's rate itself. */
export interface TripInput {
  cityId: string;
  departDate: IsoDate;
  days: number;
  dailyCostForeign: number;
  flightIdr: number;
  otherIdr: number;
  bufferPct: number;
  capacityIdrPerDay: number;
  openingSavedIdr: number;
  /** Decimal text, up to 7 decimals. */
  piAmount: string;
}

export interface Trip extends TripInput {
  id: string;
  currency: Currency;
  rate: number;
  rateDate: IsoDate;
}

/** The body of POST /api/trips/:id/savings and PATCH /api/savings/:id. */
export interface SavingInput {
  amountIdr: number;
  date: IsoDate;
}

export interface Saving extends SavingInput {
  id: string;
}

export interface TripSummary {
  id: string;
  cityId: string;
  departDate: IsoDate;
  percent: number;
}

/** Everything on S-02. Every change to a trip or its savings answers with a new one. */
export interface TripDetail {
  trip: Trip;
  /** Newest first. The opening savings are in `trip`. */
  savings: Saving[];
  today: IsoDate;
  targetIdr: number;
  savedIdr: number;
  savedTodayIdr: number;
  plan: Plan;
  /** `until` is ISO text here, because this travels as JSON. */
  membership: { status: Membership["status"]; until: string | null };
  /** The membership ended, and this is not the one trip that stays free. */
  readOnly: boolean;
  /** Null without a membership. Counts every trip, so it is the same for each of them. */
  spending: Spending | null;
}
