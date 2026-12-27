// What a trip is made of. Shared by the screen and the server.
import type { IsoDate } from "@/core/dates";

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
