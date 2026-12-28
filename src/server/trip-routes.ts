// What the trip and savings routes share: reading the body, and the answer with a fresh summary.
import { z } from "zod";
import { CITIES } from "@/cities";
import { jakartaDate } from "@/core/dates";
import type { Currency } from "@/currencies";
import { MAX_AMOUNT, MAX_BUFFER_PCT, MAX_DAYS, type SavingInput, type TripInput } from "@/trip";
import type { User } from "./accounts";
import type { Database } from "./db";
import { errorResponse } from "./http";
import { getRate, type FxRate } from "./rates";
import { readSpending } from "./spending";
import { readTrip } from "./trips";
import { notFound } from "./user-routes";

export async function tripResponse(db: Database, user: User, tripId: string, status = 200): Promise<Response> {
  const detail = await readTrip(db, user, tripId);
  if (!detail) return notFound();
  return Response.json({ ...detail, spending: await readSpending(db, user) }, { status });
}

const idr = z.int().min(0).max(MAX_AMOUNT);
const tripSchema = z.object({
  cityId: z.string().refine((id) => CITIES.some((city) => city.id === id)),
  departDate: z.iso.date().refine((date) => date > jakartaDate(new Date())),
  days: z.int().min(1).max(MAX_DAYS),
  dailyCostForeign: z.number().min(0).max(MAX_AMOUNT),
  flightIdr: idr,
  otherIdr: idr,
  bufferPct: z.int().min(0).max(MAX_BUFFER_PCT),
  capacityIdrPerDay: idr,
  openingSavedIdr: idr,
  piAmount: z.string().regex(/^\d{1,16}(\.\d{1,7})?$/),
}) satisfies z.ZodType<TripInput>;

/** Reads a trip from the body and adds the latest rate of its city, or answers what is wrong. */
export async function parseTrip(
  db: Database,
  request: Request,
): Promise<{ input: TripInput; rate: FxRate & { base: Currency } } | Response> {
  const body = tripSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    // Names of the fields only. The values are private.
    const fields = [...new Set(body.error.issues.map((issue) => issue.path[0] ?? "body"))].join(", ");
    return errorResponse("INVALID_INPUT", `Check these fields: ${fields}`);
  }
  const { currency } = CITIES.find((city) => city.id === body.data.cityId)!;
  const rate = await getRate(db, currency);
  if (!rate) return errorResponse("SOURCE_UNAVAILABLE", "No exchange rate yet. Try again.");
  return { input: body.data, rate: { ...rate, base: currency } };
}

const savingSchema = z.object({
  amountIdr: z.int().min(1).max(MAX_AMOUNT),
  date: z.iso.date().refine((date) => date <= jakartaDate(new Date())),
}) satisfies z.ZodType<SavingInput>;

/** Null when the amount is not a whole number above zero, or the date is in the future. */
export async function parseSaving(request: Request): Promise<SavingInput | null> {
  return savingSchema.safeParse(await request.json().catch(() => null)).data ?? null;
}

export const invalidSaving = () =>
  errorResponse("INVALID_INPUT", "amountIdr must be a whole number above zero, and date today or earlier");
