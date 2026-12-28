import { randomBytes } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { DELETE, PATCH } from "@/app/api/savings/[id]/route";
import { POST as REFRESH } from "@/app/api/trips/[id]/refresh-rate/route";
import { DELETE as DELETE_TRIP, GET as GET_TRIP, PATCH as EDIT_TRIP } from "@/app/api/trips/[id]/route";
import { POST as ADD_SAVING } from "@/app/api/trips/[id]/savings/route";
import { GET, POST } from "@/app/api/trips/route";
import { addDays, DAY_MS, jakartaDate } from "@/core/dates";
import { openAccount } from "@/server/accounts";
import { decrypt, encrypt, trialFingerprint } from "@/server/crypto";
import * as schema from "@/server/db/schema";
import { createSession } from "@/server/session";
import type { TripDetail, TripInput } from "@/trip";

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

type IdRoute = (request: Request, context: { params: Promise<{ id: string }> }) => Promise<Response>;
function call(route: IdRoute, session: string | null, id: string, body?: unknown): Promise<Response> {
  const headers: HeadersInit = session ? { Authorization: `Bearer ${session}` } : {};
  const request = new Request("http://localhost/", { method: "POST", headers, body: JSON.stringify(body) });
  return route(request, { params: Promise.resolve({ id }) });
}
async function newTrip(session: string, input = osaka): Promise<string> {
  return (await (await save(session, input)).json()).trip.id;
}
const detailOf = async (response: Promise<Response>): Promise<TripDetail> => (await response).json();

describe("trip summary and savings", () => {
  it("shows example A from docs/08", async () => {
    const session = await newSession();
    const response = await call(GET_TRIP, session, await newTrip(session));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      trip: { ...osaka, currency: "JPY" },
      savings: [],
      today,
      targetIdr: 10_000_000,
      savedIdr: 2_000_000,
      savedTodayIdr: 0,
      plan: { status: "active", percent: 20, daysLeft: 160, neededPerDayIdr: 50_000, forecast: { daysLate: 0 } },
      membership: { status: "trial" },
    });
  });

  it("moves the summary with every saving that is added, changed, and deleted", async () => {
    const session = await newSession();
    const tripId = await newTrip(session);
    const yesterday = addDays(today, -1);

    const added = await call(ADD_SAVING, session, tripId, { amountIdr: 1_000_000, date: today });
    expect(added.status).toBe(201);
    const first: TripDetail = await added.json();
    expect(first).toMatchObject({ savedIdr: 3_000_000, savedTodayIdr: 1_000_000, plan: { percent: 30 } });
    expect(first.plan).toMatchObject({ neededPerDayIdr: 44_000, forecast: { daysToReach: 140, daysLate: -20 } });

    const second = await detailOf(call(ADD_SAVING, session, tripId, { amountIdr: 500_000, date: yesterday }));
    expect(second.savings.map((saving) => [saving.amountIdr, saving.date])).toEqual([
      [1_000_000, today],
      [500_000, yesterday],
    ]);

    const id = second.savings[0]!.id;
    const changed = await detailOf(call(PATCH, session, id, { amountIdr: 2_000_000, date: yesterday }));
    expect(changed).toMatchObject({ savedIdr: 4_500_000, savedTodayIdr: 0, plan: { percent: 45 } });

    const deleted = await detailOf(call(DELETE, session, id));
    expect(deleted).toMatchObject({ savedIdr: 2_500_000, plan: { percent: 25 } });
    expect(deleted.savings).toHaveLength(1);

    const list = await GET(new Request("http://localhost/", { headers: { Authorization: `Bearer ${session}` } }));
    expect(await list.json()).toEqual({
      trips: [{ id: tripId, cityId: "osaka", departDate: osaka.departDate, percent: 25 }],
    });
  });

  it("reports a reached target", async () => {
    const session = await newSession();
    const response = call(ADD_SAVING, session, await newTrip(session), { amountIdr: 8_000_000, date: today });
    expect((await detailOf(response)).plan).toEqual({ status: "reached", percent: 100, remainingIdr: 0 });
  });

  it.each([
    [{ amountIdr: 0, date: today }],
    [{ amountIdr: -5, date: today }],
    [{ amountIdr: 1.5, date: today }],
    [{ amountIdr: 1e12, date: today }],
    [{ amountIdr: 1_000, date: addDays(today, 1) }],
    [{ amountIdr: 1_000, date: "2027-02-30" }],
    [{ amountIdr: "1000", date: today }],
    [{}],
  ])("answers 400 for the saving %j", async (body) => {
    const session = await newSession();
    const tripId = await newTrip(session);
    expect((await call(ADD_SAVING, session, tripId, body)).status).toBe(400);
    const { savings } = await detailOf(call(ADD_SAVING, session, tripId, { amountIdr: 1_000, date: today }));
    expect((await call(PATCH, session, savings[0]!.id, body)).status).toBe(400);
    expect(await detailOf(call(GET_TRIP, session, tripId))).toMatchObject({ savedIdr: 2_001_000 });
  });

  it("keeps everything of one user away from another", async () => {
    const rani = await newSession("u-1");
    const budi = await newSession("u-2");
    const tripId = await newTrip(rani);
    const saving = { amountIdr: 1_000, date: today };
    const savingId = (await detailOf(call(ADD_SAVING, rani, tripId, saving))).savings[0]!.id;

    const answers = await Promise.all([
      call(GET_TRIP, budi, tripId),
      call(REFRESH, budi, tripId),
      call(ADD_SAVING, budi, tripId, saving),
      call(PATCH, budi, savingId, saving),
      call(DELETE, budi, savingId),
    ]);
    expect(answers.map((answer) => answer.status)).toEqual([404, 404, 404, 404, 404]);
    expect(await detailOf(call(GET_TRIP, rani, tripId))).toMatchObject({ savedIdr: 2_001_000 });
    const list = await GET(new Request("http://localhost/", { headers: { Authorization: `Bearer ${budi}` } }));
    expect(await list.json()).toEqual({ trips: [] });
  });

  it.each<[string, IdRoute]>([
    ["trip", GET_TRIP],
    ["refresh", REFRESH],
    ["add", ADD_SAVING],
    ["change", PATCH],
    ["delete", DELETE],
  ])("answers 401 without a session and 404 for an id that is not one: %s", async (_name, route) => {
    expect((await call(route, null, crypto.randomUUID())).status).toBe(401);
    expect((await call(route, await newSession(), "nonsense", { amountIdr: 1, date: today })).status).toBe(404);
  });

  it("stores no readable saving, and removes them with the trip", async () => {
    const session = await newSession();
    await call(ADD_SAVING, session, await newTrip(session), { amountIdr: 7_654_321, date: today });
    expect(JSON.stringify(await db.select().from(schema.savings))).not.toContain("7654321");
    await db.delete(schema.trips);
    expect(await db.select().from(schema.savings)).toEqual([]);
  });

  it("changes the rate and target only when asked", async () => {
    const session = await newSession();
    const tripId = await newTrip(session);
    await db
      .insert(schema.fxRates)
      .values({ base: "JPY", quote: "IDR", date: "2026-12-28", rate: 119.448, fetchedAt: new Date() });
    expect(await detailOf(call(GET_TRIP, session, tripId))).toMatchObject({ targetIdr: 10_000_000 });
    expect(await detailOf(call(REFRESH, session, tripId))).toMatchObject({
      targetIdr: 10_239_000,
      trip: { rate: 119.448, rateDate: "2026-12-28" },
    });
  });
});

describe("changing and deleting a trip", () => {
  it("replaces the plan, takes the latest rate, and keeps the savings", async () => {
    const session = await newSession();
    const tripId = await newTrip(session);
    await call(ADD_SAVING, session, tripId, { amountIdr: 1_000_000, date: today });
    await db
      .insert(schema.fxRates)
      .values({ base: "TWD", quote: "IDR", date: "2026-12-28", rate: 560, fetchedAt: new Date() });

    const input = { ...osaka, cityId: "taipei", days: 3, dailyCostForeign: 1_000, openingSavedIdr: 0, piAmount: "0" };
    const detail = await detailOf(call(EDIT_TRIP, session, tripId, input));
    expect(detail).toMatchObject({ trip: { ...input, id: tripId, currency: "TWD", rate: 560 }, savedIdr: 1_000_000 });
    expect(await detailOf(call(GET_TRIP, session, tripId))).toEqual(detail);
  });

  it("answers 400 for a wrong plan and changes nothing", async () => {
    const session = await newSession();
    const tripId = await newTrip(session);
    expect((await call(EDIT_TRIP, session, tripId, { ...osaka, departDate: today })).status).toBe(400);
    expect((await detailOf(call(GET_TRIP, session, tripId))).trip).toMatchObject(osaka);
  });

  it("deletes the trip with its savings, which frees the one free place", async () => {
    const session = await newSession();
    const tripId = await newTrip(session);
    await call(ADD_SAVING, session, tripId, { amountIdr: 1_000, date: today });
    await setTrialStart(8);
    expect((await save(session)).status).toBe(402);
    expect((await call(DELETE_TRIP, session, tripId)).status).toBe(204);
    expect(await db.select().from(schema.savings)).toEqual([]);
    expect((await call(GET_TRIP, session, tripId)).status).toBe(404);
    expect(await (await save(session)).json()).toMatchObject({ membership: { status: "expired" } });
  });

  it("refuses another user, a missing session, and an id that is not one", async () => {
    const tripId = await newTrip(await newSession("u-1"));
    const budi = await newSession("u-2");
    for (const route of [EDIT_TRIP, DELETE_TRIP]) {
      expect((await call(route, budi, tripId, osaka)).status).toBe(404);
      expect((await call(route, budi, "nonsense", osaka)).status).toBe(404);
      expect((await call(route, null, tripId, osaka)).status).toBe(401);
    }
    expect(await db.select().from(schema.trips)).toHaveLength(1);
  });
});

describe("after the membership ended", () => {
  /** Two trips from the trial, which is over now. */
  async function twoTrips() {
    const session = await newSession();
    const ids: string[] = [];
    for (let i = 0; i < 2; i++) ids.push((await (await save(session)).json()).trip.id);
    const call = (method: string, id: string, route: (request: Request, context: { params: Promise<{ id: string }> }) => Promise<Response>, body?: unknown) =>
      route(
        new Request("http://localhost/api", { method, headers: { Authorization: `Bearer ${session}` }, body: JSON.stringify(body) }),
        { params: Promise.resolve({ id }) },
      );
    const detail = async (id: string): Promise<TripDetail> => (await call("GET", id, (r, c) => GET_TRIP(new Request(r.url, { headers: r.headers }), c))).json();
    const saving = { amountIdr: 1_000, date: today };
    for (const id of ids) await call("POST", id, ADD_SAVING, saving);
    return { oldest: ids[0]!, second: ids[1]!, call, detail, saving };
  }

  it("keeps the oldest trip open, and lets the others only be seen and deleted", async () => {
    const { oldest, second, call, detail, saving } = await twoTrips();
    expect((await detail(second)).readOnly).toBe(false);
    await setTrialStart(8);

    const locked = await detail(second);
    expect(locked).toMatchObject({ readOnly: true, savedIdr: 2_001_000 });
    const savingId = locked.savings[0]!.id;
    for (const response of [
      await call("PATCH", second, EDIT_TRIP, { ...osaka, days: 9 }),
      await call("POST", second, ADD_SAVING, saving),
      await call("POST", second, REFRESH),
      await call("PATCH", savingId, PATCH, { ...saving, amountIdr: 5 }),
      await call("DELETE", savingId, DELETE),
    ]) {
      expect(response.status).toBe(402);
      expect(await response.json()).toMatchObject({ error: { code: "MEMBER_REQUIRED" } });
    }
    expect(await detail(second)).toEqual(locked);

    expect((await detail(oldest)).readOnly).toBe(false);
    expect((await call("POST", oldest, ADD_SAVING, saving)).status).toBe(201);
    expect((await call("PATCH", oldest, EDIT_TRIP, osaka)).status).toBe(200);
    expect((await call("DELETE", second, DELETE_TRIP)).status).toBe(204);
  });

  it("opens the next trip when the oldest is deleted, and every trip after paying", async () => {
    const { oldest, second, call, detail } = await twoTrips();
    await setTrialStart(8);
    await db.update(schema.users).set({ memberUntil: new Date(Date.now() + DAY_MS) });
    expect((await detail(second)).readOnly).toBe(false);
    await db.update(schema.users).set({ memberUntil: new Date(Date.now() - DAY_MS) });
    expect((await detail(second)).readOnly).toBe(true);
    await call("DELETE", oldest, DELETE_TRIP);
    expect((await detail(second)).readOnly).toBe(false);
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
