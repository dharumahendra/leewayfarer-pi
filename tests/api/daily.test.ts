import { randomBytes } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/cron/daily/route";
import { DAY_MS } from "@/core/dates";
import type { Currency } from "@/currencies";
import { openAccount, type User } from "@/server/accounts";
import { decrypt } from "@/server/crypto";
import { runDaily } from "@/server/daily";
import * as schema from "@/server/db/schema";
import { readTrip, saveTrip, setTripRate, updateTrip } from "@/server/trips";
import type { TripInput } from "@/trip";

const client = new PGlite();
const db = drizzle({ client, schema });
vi.mock("@/server/db", () => ({ getDb: () => db }));

const NOW = new Date("2026-12-29T13:00:00Z"); // 20.00 in Jakarta
const later = (ms: number) => new Date(NOW.getTime() + ms);

// Example A of docs/08: the target is Rp10,000,000 at 113.76 and Rp10,239,000 at 5% more.
const osaka: TripInput = {
  cityId: "osaka",
  departDate: "2027-06-05",
  days: 5,
  dailyCostForeign: 8_000,
  flightIdr: 4_500_000,
  otherIdr: 473_000,
  bufferPct: 5,
  capacityIdrPerDay: 50_000,
  openingSavedIdr: 2_000_000,
  piAmount: "0",
};
const oldRate = (base: Currency) => ({ base, quote: "IDR", date: "2026-12-28", rate: 113.76, fetchedAt: NOW });

/** Answers for both sources. A currency without a rate, or a missing price, is a source that is down. */
function mockSources(rates: Partial<Record<Currency, number>>, { date = "2026-12-29", price = true } = {}) {
  const fetchMock = vi.fn<typeof fetch>(async (input) => {
    const url = new URL(String(input));
    if (url.host === "api.coingecko.com") {
      if (!price) return new Response(null, { status: 429 });
      return Response.json({ "pi-network": { idr: 1_050.04, usd: 0.056, last_updated_at: NOW.getTime() / 1_000 } });
    }
    const base = url.searchParams.get("base") as Currency;
    const rate = rates[base];
    return rate ? Response.json([{ date, base, quote: "IDR", rate }]) : new Response(null, { status: 500 });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

async function trip(uid: string, change: Partial<TripInput> = {}, base: Currency = "JPY", savedAt = NOW) {
  const user = await openAccount(db, { uid, username: uid });
  const saved = await saveTrip(db, user.id, { ...osaka, ...change }, oldRate(base), savedAt);
  return { user, id: saved!.trip.id };
}
const tripRow = async (id: string) => (await db.select().from(schema.trips).where(eq(schema.trips.id, id)))[0]!;
const rateOf = async (id: string) => {
  const { rateUsed, rateDate } = await tripRow(id);
  return `${rateUsed} ${rateDate}`;
};
const baseTarget = async (id: string) => {
  const { alertBaseTarget } = await tripRow(id);
  return alertBaseTarget && Number(decrypt(alertBaseTarget, `trips:${id}:alertBaseTarget`));
};
const target = async (user: User, id: string) => (await readTrip(db, user, id, NOW))!.targetIdr;

beforeAll(() => migrate(db, { migrationsFolder: "drizzle" }), 30_000);
afterAll(() => client.close());
beforeEach(async () => {
  vi.stubEnv("DATA_ENCRYPTION_KEY", randomBytes(32).toString("base64"));
  vi.stubEnv("TRIAL_DAYS", "7");
  for (const table of [schema.users, schema.trialClaims, schema.jobRuns, schema.fxRates, schema.piPrices]) {
    await db.delete(table);
  }
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("daily job", () => {
  it("stores one rate per currency and the Pi price, and moves the target of members", async () => {
    mockSources({ JPY: 119.448, SGD: 14_000 });
    const { user, id } = await trip("rani");
    await trip("budi");
    await trip("sari", { cityId: "singapore" }, "SGD");

    expect(await runDaily(db, NOW)).toEqual({ status: "done", rates: 2, trips: 3, failed: [] });
    expect(await rateOf(id)).toBe("119.448 2026-12-29");
    expect(await target(user, id)).toBe(10_239_000);
    expect(await baseTarget(id)).toBe(10_000_000);
    expect((await db.select().from(schema.fxRates)).map((row) => `${row.base} ${row.date}`).sort()).toEqual([
      "JPY 2026-12-29",
      "SGD 2026-12-29",
    ]);
    expect(await db.select().from(schema.piPrices)).toMatchObject([{ idr: 1_050.04, fetchedAt: NOW }]);
  });

  it("does the work once a day, also when it is started twice at the same time", async () => {
    const fetchMock = mockSources({ JPY: 119.448 });
    await trip("rani");
    const both = await Promise.all([runDaily(db, NOW), runDaily(db, NOW)]);
    expect(both.map((report) => report.status).sort()).toEqual(["done", "skipped"]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(await runDaily(db, later(3_600_000))).toMatchObject({ status: "skipped" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(await db.select().from(schema.jobRuns)).toMatchObject([
      { job: "daily", date: "2026-12-29", status: "done", detail: { rates: 1, trips: 1, failed: [] } },
    ]);
    expect(await runDaily(db, later(DAY_MS))).toMatchObject({ status: "done" });
  });

  it("leaves trips alone after the membership, and trips that departed", async () => {
    mockSources({ JPY: 119.448 });
    const expired = await trip("expired", {}, "JPY", later(-7 * DAY_MS));
    const member = await trip("member", {}, "JPY", later(-7 * DAY_MS));
    await db.update(schema.users).set({ memberUntil: later(1) }).where(eq(schema.users.id, member.user.id));
    const departed = await trip("departed", { departDate: "2026-12-29" });

    expect(await runDaily(db, NOW)).toMatchObject({ status: "done", trips: 1 });
    expect(await rateOf(expired.id)).toBe("113.76 2026-12-28");
    expect(await rateOf(departed.id)).toBe("113.76 2026-12-28");
    expect(await rateOf(member.id)).toBe("119.448 2026-12-29");
  });

  it("keeps the first target to compare with, until the user changes the plan or the rate", async () => {
    const { user, id } = await trip("rani");
    mockSources({ JPY: 115 });
    await runDaily(db, NOW);
    mockSources({ JPY: 119.448 }, { date: "2026-12-30" });
    await runDaily(db, later(DAY_MS));
    expect(await baseTarget(id)).toBe(10_000_000);

    await updateTrip(db, user, id, { ...osaka, flightIdr: 0 }, oldRate("JPY"));
    expect(await baseTarget(id)).toBeNull();
    await runDaily(db, later(2 * DAY_MS));
    expect(await baseTarget(id)).toBe(5_275_000); // (4,550,400 + 473,000) × 1.05, rounded up

    await setTripRate(db, user, id, oldRate("JPY"));
    expect(await baseTarget(id)).toBeNull();
  });

  it("keeps the old rate when a source is down, updates the rest, and can run again that day", async () => {
    const fetchMock = mockSources({ SGD: 14_000 }, { price: false });
    const { id } = await trip("rani");
    const other = await trip("sari", { cityId: "singapore" }, "SGD");
    const failed = ["rate JPY", "pi price"];
    expect(await runDaily(db, NOW)).toEqual({ status: "failed", rates: 1, trips: 1, failed });
    expect(fetchMock).toHaveBeenCalledTimes(5); // twice for each source that is down
    expect(await rateOf(id)).toBe("113.76 2026-12-28");
    expect(await rateOf(other.id)).toBe("14000 2026-12-29");
    expect(await db.select().from(schema.jobRuns)).toMatchObject([{ status: "failed", detail: { failed } }]);

    mockSources({ JPY: 119.448, SGD: 14_000 });
    expect(await runDaily(db, later(60_000))).toMatchObject({ status: "done", trips: 2 });
    expect(await rateOf(id)).toBe("119.448 2026-12-29");
    expect(await db.select().from(schema.jobRuns)).toHaveLength(1);
  });

  it("goes on when one trip cannot be read", async () => {
    mockSources({ JPY: 119.448 });
    const broken = await trip("broken");
    const { id } = await trip("rani");
    await db.update(schema.trips).set({ flightIdr: "damaged" }).where(eq(schema.trips.id, broken.id));
    expect(await runDaily(db, NOW)).toEqual({ status: "failed", rates: 1, trips: 1, failed: ["1 trips"] });
    expect(await rateOf(id)).toBe("119.448 2026-12-29");
  });

  it("takes over a run that was cut off, but not one that is still busy", async () => {
    mockSources({ JPY: 119.448 });
    await trip("rani");
    await db.insert(schema.jobRuns).values({ job: "daily", date: "2026-12-29", status: "running", startedAt: NOW });
    expect(await runDaily(db, later(600_000))).toMatchObject({ status: "skipped" });
    expect(await runDaily(db, later(600_001))).toMatchObject({ status: "done", trips: 1 });
  });
});

describe("GET /api/cron/daily", () => {
  const call = (authorization?: string) =>
    GET(new Request("http://localhost/api/cron/daily", { headers: authorization ? { authorization } : {} }));

  it("answers only the scheduler", async () => {
    const fetchMock = mockSources({});
    expect((await call("Bearer undefined")).status).toBe(401);
    expect((await call("Bearer ")).status).toBe(401);
    vi.stubEnv("CRON_SECRET", "right");
    for (const header of [undefined, "right", "Bearer wrong", "Bearer rightt"]) {
      expect((await call(header)).status).toBe(401);
    }
    expect(fetchMock).not.toHaveBeenCalled();

    const response = await call("Bearer right");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "done", rates: 0, trips: 0, failed: [] });
  });

  it("answers 500 when something is missing, so the log shows it", async () => {
    vi.stubEnv("CRON_SECRET", "right");
    mockSources({}, { price: false });
    expect((await call("Bearer right")).status).toBe(500);
  });
});
