import { randomBytes } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { DELETE, GET } from "@/app/api/me/route";
import { jakartaDate } from "@/core/dates";
import { openAccount, startTrial } from "@/server/accounts";
import * as schema from "@/server/db/schema";
import { addEntries } from "@/server/entries";
import { createOrder } from "@/server/payments";
import { addRecurring } from "@/server/recurring";
import { createSession } from "@/server/session";
import { addSaving, saveTrip } from "@/server/trips";

const client = new PGlite();
const db = drizzle({ client, schema });
vi.mock("@/server/db", () => ({ getDb: () => db }));

const today = jakartaDate(new Date());

function request(session: string | null, body?: unknown): Request {
  const headers: HeadersInit = session ? { Authorization: `Bearer ${session}` } : {};
  return new Request("http://localhost/api/me", { method: "DELETE", headers, body: JSON.stringify(body) });
}

/** An account that uses everything the app can store. */
async function fullAccount(uid: string) {
  const user = await openAccount(db, { uid, username: `name-${uid}` });
  const input = {
    cityId: "osaka",
    departDate: "2027-12-01",
    days: 5,
    dailyCostForeign: 8_000,
    flightIdr: 0,
    otherIdr: 0,
    bufferPct: 5,
    capacityIdrPerDay: 50_000,
    openingSavedIdr: 0,
    piAmount: "0",
  };
  const rate = { base: "JPY", quote: "IDR", date: today, rate: 113.76, fetchedAt: new Date() } as const;
  const saved = await saveTrip(db, user.id, input, rate);
  await addSaving(db, user, saved!.trip.id, { amountIdr: 1_000, date: today });
  const item = { type: "expense", amountIdr: 1_000, category: "food", note: "kopi" } as const;
  await addEntries(db, user, [{ ...item, date: today }]);
  await addRecurring(db, user, item);
  await createOrder(db, user, "member_30d");
  return { user, tripId: saved!.trip.id, session: await createSession(user.id) };
}

/** Every row of every table, so a table added later is checked too. */
async function wholeDatabase(): Promise<Record<string, unknown[]>> {
  const { rows } = await client.query<{ name: string }>(
    "select table_name as name from information_schema.tables where table_schema = 'public'",
  );
  const tables = await Promise.all(
    rows.map(async ({ name }) => [name, (await client.query(`select * from "${name}"`)).rows] as const),
  );
  return Object.fromEntries(tables);
}

beforeAll(() => migrate(db, { migrationsFolder: "drizzle" }), 30_000);
afterAll(() => client.close());
beforeEach(async () => {
  vi.stubEnv("SESSION_SECRET", randomBytes(32).toString("base64"));
  vi.stubEnv("DATA_ENCRYPTION_KEY", randomBytes(32).toString("base64"));
  await db.delete(schema.orders);
  await db.delete(schema.users);
  await db.delete(schema.trialClaims);
});
afterEach(() => vi.unstubAllEnvs());

it("removes every trace of the account, and nothing of another one", async () => {
  const rani = await fullAccount("uid-rani");
  const budi = await fullAccount("uid-budi");
  const response = await DELETE(request(rani.session, { confirm: true }));
  expect(response.status).toBe(204);

  const left = await wholeDatabase();
  const text = JSON.stringify(left);
  for (const trace of [rani.user.id, rani.tripId, "uid-rani"]) expect(text).not.toContain(trace);
  for (const table of ["users", "trips", "savings", "entries", "recurring"]) expect(left[table], table).toHaveLength(1);
  expect(text).toContain(budi.tripId);
  expect(left.orders).toHaveLength(2); // kept for our records, without the owner
  expect((await GET(request(rani.session).clone())).status).toBe(401);
  expect((await DELETE(request(rani.session, { confirm: true }))).status).toBe(401);
});

it("does not give a second trial to an account that is made again", async () => {
  const { session } = await fullAccount("uid-rani");
  const old = new Date("2026-01-01T00:00:00Z");
  await db.update(schema.trialClaims).set({ trialStartedAt: old });
  await DELETE(request(session, { confirm: true }));

  const again = await openAccount(db, { uid: "uid-rani", username: "rani" });
  expect(again.trialStartedAt).toBeNull();
  expect((await startTrial(db, again)).trialStartedAt).toEqual(old);
});

it.each([undefined, {}, { confirm: false }, { confirm: "true" }])("deletes nothing for the body %j", async (body) => {
  const { session } = await fullAccount("uid-rani");
  expect((await DELETE(request(session, body))).status).toBe(400);
  expect(await db.select().from(schema.users)).toHaveLength(1);
});

it("answers 401 without a session", async () => {
  expect((await DELETE(request(null, { confirm: true }))).status).toBe(401);
});
