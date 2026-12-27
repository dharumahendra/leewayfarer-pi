import { z } from "zod";
import { CITIES } from "@/cities";
import { daysBetween, jakartaDate } from "@/core/dates";
import { currentUser } from "@/server/accounts";
import { getDb } from "@/server/db";
import { errorResponse } from "@/server/http";
import { getRate } from "@/server/rates";
import { AccountGoneError, listTrips, saveTrip } from "@/server/trips";
import { MAX_AMOUNT, MAX_BUFFER_PCT, MAX_DAYS, type TripInput } from "@/trip";

const idr = z.int().min(0).max(MAX_AMOUNT);
const tripSchema = z.object({
  cityId: z.string(),
  departDate: z.iso.date(),
  days: z.int().min(1).max(MAX_DAYS),
  dailyCostForeign: z.number().min(0).max(MAX_AMOUNT),
  flightIdr: idr,
  otherIdr: idr,
  bufferPct: z.int().min(0).max(MAX_BUFFER_PCT),
  capacityIdrPerDay: idr,
  openingSavedIdr: idr,
  piAmount: z.string().regex(/^\d{1,16}(\.\d{1,7})?$/),
}) satisfies z.ZodType<TripInput>;

export async function GET(request: Request): Promise<Response> {
  const db = getDb();
  const user = await currentUser(db, request);
  if (!user) return errorResponse("UNAUTHORIZED", "Sign in first");
  return Response.json({ trips: await listTrips(db, user) });
}

export async function POST(request: Request): Promise<Response> {
  const db = getDb();
  const user = await currentUser(db, request);
  if (!user) return errorResponse("UNAUTHORIZED", "Sign in first");

  const body = tripSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    // Names of the fields only. The values are private.
    const fields = [...new Set(body.error.issues.map((issue) => issue.path[0] ?? "body"))].join(", ");
    return errorResponse("INVALID_INPUT", `Check these fields: ${fields}`);
  }
  const city = CITIES.find((option) => option.id === body.data.cityId);
  if (!city) return errorResponse("INVALID_INPUT", "Unknown city");
  if (daysBetween(jakartaDate(new Date()), body.data.departDate) <= 0) {
    return errorResponse("INVALID_INPUT", "The departure date must be after today");
  }

  const rate = await getRate(db, city.currency);
  if (!rate) return errorResponse("SOURCE_UNAVAILABLE", "No exchange rate yet. Try again.");

  try {
    const saved = await saveTrip(db, user.id, body.data, { ...rate, base: city.currency });
    if (!saved) return errorResponse("MEMBER_REQUIRED", "A free account can hold one trip");
    return Response.json(saved, { status: 201 });
  } catch (error) {
    if (!(error instanceof AccountGoneError)) throw error;
    return errorResponse("UNAUTHORIZED", "Sign in first");
  }
}
