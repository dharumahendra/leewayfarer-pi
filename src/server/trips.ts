// The only file that reads and writes trips and savings. Amounts are encrypted, so sums are made here, not in SQL.
import { randomUUID } from "node:crypto";
import { and, asc, count, desc, eq, gt, inArray } from "drizzle-orm";
import { jakartaDate, type IsoDate } from "@/core/dates";
import { canAddTrip, FREE_TRIPS, isActive } from "@/core/membership";
import { calculatePercent, calculatePlan, calculateTarget, type Plan } from "@/core/plan";
import type { Currency } from "@/currencies";
import type { Saving, SavingInput, Trip, TripDetail, TripInput, TripSummary } from "@/trip";
import { startTrial, toAccount, type User } from "./accounts";
import { decrypt, encrypt } from "./crypto";
import type { Database } from "./db";
import { savings, trips, users } from "./db/schema";
import type { FxRate } from "./rates";

type TripRow = typeof trips.$inferSelect;
type SavingRow = typeof savings.$inferSelect;

/** Another request deleted the account in the meantime. */
export class AccountGoneError extends Error {}

/** The trip can only be looked at, because the membership has ended (FR-MEM-09). */
export class MemberRequiredError extends Error {}

const place = (table: "trips" | "savings", id: string, column: string) => `${table}:${id}:${column}`;

function toTrip(row: TripRow): Trip {
  const read = (column: "flightIdr" | "otherIdr" | "capacityIdr" | "openingSavedIdr" | "piAmount") =>
    decrypt(row[column], place("trips", row.id, column));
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

function toColumns(id: string, input: TripInput, rate: FxRate & { base: Currency }) {
  const hide = (column: string, value: number | string) => encrypt(String(value), place("trips", id, column));
  return {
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
    ...withRate(rate),
  };
}

/** A rate that the user asked for. They see the new target, so the comparison starts over. */
const withRate = (rate: FxRate) => ({ rateUsed: rate.rate, rateDate: rate.date, alertBaseTarget: null });

function toSaving(row: SavingRow): Saving {
  return { id: row.id, amountIdr: Number(decrypt(row.amountIdr, place("savings", row.id, "amountIdr"))), date: row.date };
}

const sum = (list: Saving[]) => list.reduce((total, saving) => total + saving.amountIdr, 0);

/** Stores a trip and starts the trial with the first one. Null when a free account already has its trip. */
export async function saveTrip(
  db: Database,
  userId: string,
  input: TripInput,
  rate: FxRate & { base: Currency },
  now = new Date(),
) {
  return db.transaction(async (tx) => {
    // The lock makes two saves of one user wait for each other, so both cannot count as the first trip.
    const [user] = await tx.select().from(users).where(eq(users.id, userId)).for("update");
    if (!user) throw new AccountGoneError();
    const [existing] = await tx.select({ count: count() }).from(trips).where(eq(trips.userId, userId));
    if (!canAddTrip(toAccount(user, now).membership, existing?.count ?? 0)) return null;

    const id = randomUUID();
    const [row] = await tx
      .insert(trips)
      .values({ id, userId, ...toColumns(id, input, rate) })
      .returning();
    if (!row) throw new Error("Trip was not stored");

    const owner = await startTrial(tx, user, now);
    return { trip: toTrip(row), membership: toAccount(owner, now).membership };
  });
}

const own = (user: User, tripId: string) => and(eq(trips.id, tripId), eq(trips.userId, user.id));

/** Without a membership only the oldest trip can change. Every trip can always be seen and deleted. */
async function isReadOnly(db: Database, user: User, tripId: string, now: Date): Promise<boolean> {
  if (isActive(toAccount(user, now).membership)) return false;
  const free = await db
    .select({ id: trips.id })
    .from(trips)
    .where(eq(trips.userId, user.id))
    .orderBy(asc(trips.createdAt), asc(trips.id))
    .limit(FREE_TRIPS);
  return !free.some((trip) => trip.id === tripId);
}

/** Null when the trip is not theirs. Throws when it is theirs, but can only be looked at. */
async function findEditableTrip(db: Database, user: User, tripId: string): Promise<TripRow | null> {
  const row = await findTrip(db, user, tripId);
  if (row && (await isReadOnly(db, user, tripId, new Date()))) throw new MemberRequiredError();
  return row;
}

/** Replaces the whole plan. Savings stay. False when the trip is not theirs. */
export async function updateTrip(
  db: Database,
  user: User,
  tripId: string,
  input: TripInput,
  rate: FxRate & { base: Currency },
): Promise<boolean> {
  if (!(await findEditableTrip(db, user, tripId))) return false;
  const values = toColumns(tripId, input, rate);
  return (await db.update(trips).set(values).where(own(user, tripId)).returning({ id: trips.id })).length > 0;
}

/** Deletes the trip with its savings. False when the trip is not theirs. */
export async function deleteTrip(db: Database, user: User, tripId: string): Promise<boolean> {
  return (await db.delete(trips).where(own(user, tripId)).returning({ id: trips.id })).length > 0;
}

/** The trip row, or null when it does not exist or belongs to someone else. */
async function findTrip(db: Database, user: User, tripId: string): Promise<TripRow | null> {
  const [row] = await db.select().from(trips).where(own(user, tripId));
  return row ?? null;
}

/** Trips of one user with what was saved for them, newest first. */
async function loadTrips(db: Database, user: User): Promise<{ trip: Trip; savedIdr: number }[]> {
  const rows = await db.select().from(trips).where(eq(trips.userId, user.id)).orderBy(desc(trips.createdAt));
  if (rows.length === 0) return [];
  const tripIds = rows.map((row) => row.id);
  const savingRows = await db.select().from(savings).where(inArray(savings.tripId, tripIds));
  return rows.map((row) => {
    const trip = toTrip(row);
    const deposits = savingRows.filter((saving) => saving.tripId === row.id).map(toSaving);
    return { trip, savedIdr: trip.openingSavedIdr + sum(deposits) };
  });
}

/** Trips of one user, newest first. */
export async function listTrips(db: Database, user: User): Promise<TripSummary[]> {
  return (await loadTrips(db, user)).map(({ trip, savedIdr }) => {
    const { id, cityId, departDate } = trip;
    return { id, cityId, departDate, percent: calculatePercent(savedIdr, calculateTarget(trip)) };
  });
}

/** How every trip of one user stands today. */
export async function listPlans(
  db: Database,
  user: User,
  today: IsoDate,
): Promise<{ cityId: string; departDate: IsoDate; plan: Plan }[]> {
  return (await loadTrips(db, user)).map(({ trip, savedIdr }) => {
    const { cityId, departDate, capacityIdrPerDay } = trip;
    const plan = calculatePlan({ targetIdr: calculateTarget(trip), savedIdr, capacityIdrPerDay, today, departDate });
    return { cityId, departDate, plan };
  });
}

export async function readTrip(
  db: Database,
  user: User,
  tripId: string,
  now = new Date(),
): Promise<(Omit<TripDetail, "membership" | "spending"> & { membership: ReturnType<typeof toAccount>["membership"] }) | null> {
  const row = await findTrip(db, user, tripId);
  if (!row) return null;
  const savingRows = await db
    .select()
    .from(savings)
    .where(eq(savings.tripId, tripId))
    .orderBy(desc(savings.date), desc(savings.createdAt));

  const trip = toTrip(row);
  const list = savingRows.map(toSaving);
  const today = jakartaDate(now);
  const targetIdr = calculateTarget(trip);
  const savedIdr = trip.openingSavedIdr + sum(list);
  const { capacityIdrPerDay, departDate } = trip;
  return {
    trip,
    savings: list,
    today,
    targetIdr,
    savedIdr,
    savedTodayIdr: sum(list.filter((saving) => saving.date === today)),
    plan: calculatePlan({ targetIdr, savedIdr, capacityIdrPerDay, today, departDate }),
    membership: toAccount(user, now).membership,
    readOnly: await isReadOnly(db, user, tripId, now),
  };
}

/** False when the trip is not theirs. */
export async function setTripRate(db: Database, user: User, tripId: string, rate: FxRate): Promise<boolean> {
  if (!(await findEditableTrip(db, user, tripId))) return false;
  const changed = await db
    .update(trips)
    .set(withRate(rate))
    .where(and(own(user, tripId), eq(trips.currency, rate.base as Currency)))
    .returning({ id: trips.id });
  return changed.length > 0;
}

export async function getTripCurrency(db: Database, user: User, tripId: string): Promise<Currency | null> {
  return (await findTrip(db, user, tripId))?.currency ?? null;
}

/** False when the trip is not theirs. */
export async function addSaving(db: Database, user: User, tripId: string, input: SavingInput): Promise<boolean> {
  if (!(await findEditableTrip(db, user, tripId))) return false;
  const id = randomUUID();
  const amountIdr = encrypt(String(input.amountIdr), place("savings", id, "amountIdr"));
  await db.insert(savings).values({ id, tripId, amountIdr, date: input.date });
  return true;
}

/** Changes a saving, or deletes it when `input` is null. Returns its trip, or null when it is not theirs. */
export async function changeSaving(
  db: Database,
  user: User,
  savingId: string,
  input: SavingInput | null,
): Promise<string | null> {
  const [found] = await db
    .select({ tripId: savings.tripId })
    .from(savings)
    .innerJoin(trips, eq(savings.tripId, trips.id))
    .where(and(eq(savings.id, savingId), eq(trips.userId, user.id)));
  if (!found || !(await findEditableTrip(db, user, found.tripId))) return null;

  if (input) {
    const amountIdr = encrypt(String(input.amountIdr), place("savings", savingId, "amountIdr"));
    await db.update(savings).set({ amountIdr, date: input.date }).where(eq(savings.id, savingId));
  } else {
    await db.delete(savings).where(eq(savings.id, savingId));
  }
  return found.tripId;
}

/** Currencies of every trip that is still ahead. */
export async function listTripCurrencies(db: Database, today: IsoDate): Promise<Currency[]> {
  const rows = await db.selectDistinct({ currency: trips.currency }).from(trips).where(gt(trips.departDate, today));
  return rows.map((row) => row.currency);
}

/** Puts today's rates into the trips of members that are still ahead. For the daily job. */
export async function updateMemberRates(
  db: Database,
  rates: readonly FxRate[],
  now: Date,
): Promise<{ updated: number; failed: number }> {
  const byCurrency = new Map(rates.map((rate) => [rate.base, rate]));
  const rows = await db
    .select({ id: trips.id, user: users })
    .from(trips)
    .innerJoin(users, eq(trips.userId, users.id))
    .where(and(inArray(trips.currency, [...byCurrency.keys()] as Currency[]), gt(trips.departDate, jakartaDate(now))));

  const result = { updated: 0, failed: 0 };
  for (const { id, user } of rows) {
    if (!isActive(toAccount(user, now).membership)) continue;
    try {
      if (await moveRate(db, id, byCurrency)) result.updated++;
    } catch (error) {
      // One damaged trip must not keep the others on yesterday's rate.
      console.error(`Daily job: trip ${id} failed: ${error instanceof Error ? error.message : "unknown"}`);
      result.failed++;
    }
  }
  return result;
}

/** Locked, so a change by the user at the same moment is not mixed with the old plan. */
const moveRate = (db: Database, tripId: string, byCurrency: ReadonlyMap<string, FxRate>) =>
  db.transaction(async (tx) => {
    const [row] = await tx.select().from(trips).where(eq(trips.id, tripId)).for("update");
    const rate = row && byCurrency.get(row.currency);
    if (!rate) return false;
    const alertBaseTarget =
      row.alertBaseTarget ?? encrypt(String(calculateTarget(toTrip(row))), place("trips", tripId, "alertBaseTarget"));
    await tx.update(trips).set({ rateUsed: rate.rate, rateDate: rate.date, alertBaseTarget }).where(eq(trips.id, tripId));
    return true;
  });
