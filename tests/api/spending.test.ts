import { randomBytes } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { GET } from "@/app/api/trips/[id]/route";
import { DAY_MS } from "@/core/dates";
import type { EntryInput } from "@/entry";
import { openAccount, type User } from "@/server/accounts";
import * as schema from "@/server/db/schema";
import { addEntries } from "@/server/entries";
import { addRecurring } from "@/server/recurring";
import { createSession } from "@/server/session";
import { readSpending } from "@/server/spending";
import { saveTrip } from "@/server/trips";
import type { TripInput } from "@/trip";

const client = new PGlite();
const db = drizzle({ client, schema });
vi.mock("@/server/db", () => ({ getDb: () => db }));

// 11 April 2027 in Jakarta, although it is still the 10th in UTC. Examples A and B of docs/08.
const now = new Date("2027-04-10T18:00:00Z");
const osaka: TripInput = {
  cityId: "osaka",
  departDate: "2027-09-18", // 160 days later
  days: 5,
  dailyCostForeign: 8_000,
  flightIdr: 4_500_000,
  otherIdr: 473_000,
  bufferPct: 5,
  capacityIdrPerDay: 50_000,
  openingSavedIdr: 2_000_000,
  piAmount: "0",
};
const rate = { base: "JPY", quote: "IDR", date: "2027-04-10", rate: 113.76, fetchedAt: now } as const;
const spend = (date: string, amountIdr: number): EntryInput => ({ type: "expense", amountIdr, category: "food", note: "", date });

async function member(uid: string): Promise<User> {
  const user = await openAccount(db, { uid, username: uid });
  return { ...user, memberUntil: new Date(now.getTime() + DAY_MS) };
}
const trip = (user: User, change: Partial<TripInput> = {}) => {
  return saveTrip(db, user.id, { ...osaka, ...change }, rate, now);
};
async function salaryAndRent(user: User) {
  await addRecurring(db, user, { type: "income", amountIdr: 6_500_000, category: "other", note: "gaji" }, now);
  await addRecurring(db, user, { type: "expense", amountIdr: 2_500_000, category: "bills", note: "kos" }, now);
}

beforeAll(() => migrate(db, { migrationsFolder: "drizzle" }), 30_000);
afterAll(() => client.close());
beforeEach(async () => {
  vi.stubEnv("SESSION_SECRET", randomBytes(32).toString("base64"));
  vi.stubEnv("DATA_ENCRYPTION_KEY", randomBytes(32).toString("base64"));
  vi.stubEnv("TRIAL_DAYS", "7");
  await db.delete(schema.users);
  await db.delete(schema.trialClaims);
});
afterEach(() => vi.unstubAllEnvs());

it("shows example B from stored data, and nothing of another user", async () => {
  const [rani, budi] = [await member("rani"), await member("budi")];
  await trip(rani);
  await trip(budi);
  await salaryAndRent(rani);
  await salaryAndRent(budi);
  await addEntries(db, budi, [spend("2027-04-05", 3_000_000)]);
  // Last month counts for the pace only, and entries before the 14 days for nothing.
  await addEntries(db, rani, [spend("2027-04-01", 900_000), spend("2027-03-30", 70_000), spend("2027-03-01", 9_000_000)]);
  expect(await readSpending(db, rani, now)).toEqual({
    budget: { status: "ok", limitIdr: 80_000, leftTodayIdr: 80_000 },
    pace: { cityId: "osaka", result: { status: "needs_entries", daysMissing: 5 } },
  });

  await addEntries(db, rani, [spend("2027-04-11", 55_000)]);
  expect(await readSpending(db, rani, now)).toMatchObject({ budget: { status: "ok", leftTodayIdr: 25_000 } });
});

it("puts aside money for every trip, and looks ahead for the nearest one", async () => {
  const user = await member("rani");
  await salaryAndRent(user);
  await trip(user, { cityId: "tokyo", departDate: "2027-12-01" });
  const one = await readSpending(db, user, now);
  await trip(user);
  const two = await readSpending(db, user, now);
  expect(one).toMatchObject({ pace: { cityId: "tokyo" } });
  expect(two).toMatchObject({ pace: { cityId: "osaka" } });
  // 50,000 more per day for a month of 30 days, over the 20 days that are left.
  const limit = (value: typeof one) => (value?.budget.status === "ok" ? value.budget.limitIdr : null);
  expect(limit(one)! - limit(two)!).toBe(75_000);
});

it("asks for a salary first, and works without any trip", async () => {
  const user = await member("rani");
  expect(await readSpending(db, user, now)).toEqual({ budget: { status: "needs_income" }, pace: null });
  await salaryAndRent(user);
  expect(await readSpending(db, user, now)).toMatchObject({ budget: { status: "ok", limitIdr: 200_000 }, pace: null });
});

it("comes with the trip in the trial, and not after it", async () => {
  const user = await openAccount(db, { uid: "rani", username: "rani" });
  const saved = await saveTrip(db, user.id, { ...osaka, departDate: "2099-01-01" }, rate);
  const headers = { Authorization: `Bearer ${await createSession(user.id)}` };
  const read = async () =>
    (await GET(new Request("http://localhost/api", { headers }), { params: Promise.resolve({ id: saved!.trip.id }) })).json();
  expect((await read()).spending).toMatchObject({ budget: { status: "needs_income" } });
  await db.update(schema.users).set({ trialStartedAt: new Date(Date.now() - 8 * DAY_MS) });
  expect((await read()).spending).toBeNull();
});
