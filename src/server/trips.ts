import { randomUUID } from "node:crypto";
import { count, eq } from "drizzle-orm";
import { canAddTrip } from "@/core/membership";
import type { Currency } from "@/currencies";
import type { TripInput } from "@/trip";
import { startTrial, toAccount, type Account } from "./accounts";
import { decrypt, encrypt } from "./crypto";
import type { Database } from "./db";
import { trips, users } from "./db/schema";
import type { FxRate } from "./rates";

type TripRow = typeof trips.$inferSelect;

export interface Trip extends TripInput {
  id: string;
  currency: Currency;
  rate: number;
  rateDate: string;
}

/** Another request deleted the account in the meantime. */
export class AccountGoneError extends Error {}

const place = (tripId: string, column: string) => `trips:${tripId}:${column}`;

function toTrip(row: TripRow): Trip {
  const read = (column: "flightIdr" | "otherIdr" | "capacityIdr" | "openingSavedIdr" | "piAmount") =>
    decrypt(row[column], place(row.id, column));
  return {
    id: row.id,
    cityId: row.cityId,
    currency: row.currency,
    departDate: row.departDate,
    days: row.days,
    dailyCostForeign: row.dailyCostForeign,
    flightIdr: Number(read("flightIdr")),
    otherIdr: Number(read("otherIdr")),
    bufferPct: row.bufferPct,
    capacityIdrPerDay: Number(read("capacityIdr")),
    openingSavedIdr: Number(read("openingSavedIdr")),
    piAmount: read("piAmount"),
    rate: row.rateUsed,
    rateDate: row.rateDate,
  };
}

/** Stores a trip and starts the trial with the first one. Null when a free account already has its trip. */
export async function saveTrip(
  db: Database,
  userId: string,
  input: TripInput,
  rate: FxRate & { base: Currency },
  now = new Date(),
): Promise<{ trip: Trip; membership: Account["membership"] } | null> {
  return db.transaction(async (tx) => {
    // The lock makes two saves of one user wait for each other, so both cannot count as the first trip.
    const [user] = await tx.select().from(users).where(eq(users.id, userId)).for("update");
    if (!user) throw new AccountGoneError();
    const [existing] = await tx.select({ count: count() }).from(trips).where(eq(trips.userId, userId));
    if (!canAddTrip(toAccount(user, now).membership, existing?.count ?? 0)) return null;

    const id = randomUUID();
    const hide = (column: string, value: number | string) => encrypt(String(value), place(id, column));
    const [row] = await tx
      .insert(trips)
      .values({
        id,
        userId,
        cityId: input.cityId,
        currency: rate.base,
        departDate: input.departDate,
        days: input.days,
        dailyCostForeign: input.dailyCostForeign,
        flightIdr: hide("flightIdr", input.flightIdr),
        otherIdr: hide("otherIdr", input.otherIdr),
        bufferPct: input.bufferPct,
        capacityIdr: hide("capacityIdr", input.capacityIdrPerDay),
        openingSavedIdr: hide("openingSavedIdr", input.openingSavedIdr),
        piAmount: hide("piAmount", input.piAmount),
        rateUsed: rate.rate,
        rateDate: rate.date,
      })
      .returning();
    if (!row) throw new Error("Trip was not stored");

    const owner = await startTrial(tx, user, now);
    return { trip: toTrip(row), membership: toAccount(owner, now).membership };
  });
}
