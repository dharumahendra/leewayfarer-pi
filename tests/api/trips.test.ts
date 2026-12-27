import { randomBytes } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/trips/route";
import { addDays, DAY_MS, jakartaDate } from "@/core/dates";
import { openAccount } from "@/server/accounts";
import { decrypt, encrypt, trialFingerprint } from "@/server/crypto";
import * as schema from "@/server/db/schema";
import { createSession } from "@/server/session";
import type { TripInput } from "@/trip";

const client = new PGlite();
const db = drizzle({ client, schema });
vi.mock("@/server/db", () => ({ getDb: () => db }));

const today = jakartaDate(new Date());
const osaka: TripInput = {
  cityId: "osaka",
  departDate: addDays(today, 160),
  days: 5,
  dailyCostForeign: 8_000,
  flightIdr: 4_500_000,
  otherIdr: 473_000,
  bufferPct: 5,
  capacityIdrPerDay: 50_000,
  openingSavedIdr: 2_000_000,
  piAmount: "500.5",
};

async function newSession(uid = "u-1"): Promise<string> {
  return createSession((await openAccount(db, { uid, username: `name-${uid}` })).id);
}
function save(session: string | null, body: unknown = osaka): Promise<Response> {
  const headers: HeadersInit = session ? { Authorization: `Bearer ${session}` } : {};
  return POST(new Request("http://localhost/api/trips", { method: "POST", headers, body: JSON.stringify(body) }));
}
const setTrialStart = (daysAgo: number) =>
  db.update(schema.users).set({ trialStartedAt: new Date(Date.now() - daysAgo * DAY_MS) });

beforeAll(() => migrate(db, { migrationsFolder: "drizzle" }), 30_000);
afterAll(() => client.close());
beforeEach(async () => {
  vi.stubEnv("SESSION_SECRET", randomBytes(32).toString("base64"));
  vi.stubEnv("DATA_ENCRYPTION_KEY", randomBytes(32).toString("base64"));
  vi.stubEnv("TRIAL_DAYS", "7");
  vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("no network in tests"))));
  vi.spyOn(console, "error").mockImplementation(() => {});
  await db.delete(schema.users);
  await db.delete(schema.trialClaims);
  await db.delete(schema.fxRates);
  await db
    .insert(schema.fxRates)
    .values({ base: "JPY", quote: "IDR", date: "2026-12-27", rate: 113.76, fetchedAt: new Date() });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("POST /api/trips", () => {
  it("saves what was on the screen, with our own rate, and starts the trial", async () => {
    const response = await save(await newSession());
    expect(response.status).toBe(201);
    const { trip, membership } = await response.json();
    expect(trip).toEqual({ ...osaka, id: expect.any(String), currency: "JPY", rate: 113.76, rateDate: "2026-12-27" });
    expect(membership.status).toBe("trial");
    const daysLeft = (Date.parse(membership.until) - Date.now()) / DAY_MS;
    expect(daysLeft).toBeGreaterThan(6.99);
    expect(daysLeft).toBeLessThanOrEqual(7);
  });

  it("stores no readable amount", async () => {
    await save(await newSession());
    const [row] = await db.select().from(schema.trips);
    const stored = JSON.stringify(row);
    for (const amount of ["4500000", "473000", "50000", "2000000", "500.5"]) expect(stored).not.toContain(amount);
  });

  it("answers 401 without a session", async () => {
    expect((await save(null)).status).toBe(401);
    expect(await db.select().from(schema.trips)).toEqual([]);
  });

  it.each<[string, object]>([
    ["cityId", { cityId: "atlantis" }],
    ["departDate today", { departDate: today }],
    ["impossible date", { departDate: "2027-02-30" }],
    ["days", { days: 0 }],
    ["fractional rupiah", { flightIdr: 1.5 }],
    ["negative amount", { capacityIdrPerDay: -1 }],
    ["huge amount", { openingSavedIdr: 1e12 }],
    ["bufferPct", { bufferPct: 21 }],
    ["piAmount", { piAmount: "1e9" }],
    ["missing field", { otherIdr: undefined }],
  ])("answers 400 for a wrong %s and starts no trial", async (_name, change) => {
    const response = await save(await newSession(), { ...osaka, ...change });
    expect(response.status).toBe(400);
    expect(await db.select().from(schema.trips)).toEqual([]);
    expect(await db.select().from(schema.trialClaims)).toEqual([]);
  });

  it("answers 502 when there is no rate at all, and starts no trial", async () => {
    await db.delete(schema.fxRates);
    expect((await save(await newSession())).status).toBe(502);
    expect(await db.select().from(schema.trialClaims)).toEqual([]);
  });

  it("allows more trips in the trial, without starting it again", async () => {
    const session = await newSession();
    await save(session);
    await setTrialStart(3);
    const response = await save(session);
    expect(response.status).toBe(201);
    const { membership } = await response.json();
    expect((Date.parse(membership.until) - Date.now()) / DAY_MS).toBeCloseTo(4, 2);
  });

  it("answers 402 for a second trip after the trial, and keeps the first", async () => {
    const session = await newSession();
    await save(session);
    await setTrialStart(8);
    const response = await save(session);
    expect(response.status).toBe(402);
    expect(await response.json()).toMatchObject({ error: { code: "MEMBER_REQUIRED" } });
    expect(await db.select().from(schema.trips)).toHaveLength(1);
  });

  it("does not repeat the trial after the trip or the account is deleted", async () => {
    const session = await newSession();
    await save(session);
    await setTrialStart(8);
    await db.update(schema.trialClaims).set({ trialStartedAt: new Date(Date.now() - 8 * DAY_MS) });

    await db.delete(schema.trips);
    expect(await (await save(session)).json()).toMatchObject({ membership: { status: "expired" } });

    await db.delete(schema.users);
    expect(await db.select().from(schema.trips)).toEqual([]);
    expect(await (await save(await newSession())).json()).toMatchObject({ membership: { status: "expired" } });
    expect(await (await save(await newSession("u-2"))).json()).toMatchObject({ membership: { status: "trial" } });
  });

  it("stores one trial claim when two saves arrive together", async () => {
    const session = await newSession();
    const answers = await Promise.all([save(session), save(session)]);
    expect(answers.map((answer) => answer.status)).toEqual([201, 201]);
    expect(await db.select().from(schema.trialClaims)).toHaveLength(1);
  });

  it("keeps the Pi uid out of the trial claim", async () => {
    await save(await newSession("u-secret"));
    expect(JSON.stringify(await db.select().from(schema.trialClaims))).not.toContain("u-secret");
  });

  it("gives each trip to its own user", async () => {
    await save(await newSession("u-1"));
    await save(await newSession("u-2"));
    const [first] = await db.select().from(schema.users).where(eq(schema.users.piUid, "u-1"));
    expect(await db.select().from(schema.trips).where(eq(schema.trips.userId, first!.id))).toHaveLength(1);
  });
});

describe("encrypt", () => {
  it("round-trips, and never gives the same text twice", () => {
    expect(decrypt(encrypt("2000000", "a"), "a")).toBe("2000000");
    expect(encrypt("2000000", "a")).not.toBe(encrypt("2000000", "a"));
  });

  it("refuses a value that was moved, changed, cut, or made with another key", () => {
    const stored = encrypt("2000000", "a");
    const changed = Buffer.from(stored, "base64");
    changed[changed.length - 1]! ^= 1;
    expect(() => decrypt(stored, "b")).toThrow();
    expect(() => decrypt(changed.toString("base64"), "a")).toThrow();
    expect(() => decrypt(stored.slice(0, 24), "a")).toThrow();
    vi.stubEnv("DATA_ENCRYPTION_KEY", randomBytes(32).toString("base64"));
    expect(() => decrypt(stored, "a")).toThrow();
  });

  it.each(["", "c2hvcnQ="])("refuses to work with the key %j", (value) => {
    vi.stubEnv("DATA_ENCRYPTION_KEY", value);
    expect(() => encrypt("1", "a")).toThrow("DATA_ENCRYPTION_KEY");
    expect(() => trialFingerprint("u-1")).toThrow("DATA_ENCRYPTION_KEY");
  });
});
