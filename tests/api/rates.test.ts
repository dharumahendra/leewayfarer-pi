import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import * as schema from "@/server/db/schema";

const client = new PGlite();
const db = drizzle({ client, schema });
const getDb = vi.fn(() => db);
vi.mock("@/server/db", () => ({ getDb: () => getDb() }));

const HOUR = 3_600_000;
const NOW = new Date("2026-12-27T13:00:00Z");
const later = (ms: number) => new Date(NOW.getTime() + ms);

let rates: typeof import("@/server/rates");

const down = async (): Promise<Response> => Promise.reject(new TypeError("fetch failed"));
const jpy = (rate: number, date = "2026-12-27") => ({ date, base: "JPY", quote: "IDR", rate });
const pi = (idr: number, at: Date) => ({
  "pi-network": { idr, usd: 0.056953, last_updated_at: Math.floor(at.getTime() / 1_000) },
});

function mockSource(answer: () => Promise<Response>) {
  const fetchMock = vi.fn<typeof fetch>(answer);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}
const mockJson = (body: unknown) => mockSource(async () => Response.json(body));

beforeAll(() => migrate(db, { migrationsFolder: "drizzle" }), 30_000);
afterAll(() => client.close());

beforeEach(async () => {
  vi.resetModules(); // the wait between attempts lives in the module
  rates = await import("@/server/rates");
  await db.delete(schema.fxRates);
  await db.delete(schema.piPrices);
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
  getDb.mockImplementation(() => db);
});

describe("exchange rate", () => {
  it("asks with the foreign currency as base and stores the newest date", async () => {
    const fetchMock = mockJson([jpy(113.5, "2026-12-26"), jpy(113.76)]);
    expect(await rates.getRate(db, "JPY", NOW)).toMatchObject({ rate: 113.76, date: "2026-12-27" });
    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://api.frankfurter.dev/v2/rates?base=JPY&quotes=IDR");
    expect(await db.select().from(schema.fxRates)).toEqual([
      { base: "JPY", quote: "IDR", date: "2026-12-27", rate: 113.76, fetchedAt: NOW },
    ]);
  });

  it("keeps one row per currency per date", async () => {
    mockJson([jpy(113.76)]);
    await rates.refreshRate(db, "JPY", NOW);
    mockJson([jpy(114.1)]);
    await rates.refreshRate(db, "JPY", later(HOUR));
    mockJson([jpy(115, "2026-12-28")]);
    await rates.refreshRate(db, "JPY", later(24 * HOUR));

    const rows = await db.select().from(schema.fxRates).orderBy(schema.fxRates.date);
    expect(rows.map((row) => [row.date, row.rate])).toEqual([
      ["2026-12-27", 114.1],
      ["2026-12-28", 115],
    ]);
  });

  it("calls the source at most once an hour", async () => {
    const fetchMock = mockJson([jpy(113.76)]);
    await rates.getRate(db, "JPY", NOW);
    await rates.getRate(db, "JPY", later(HOUR - 1));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await rates.getRate(db, "JPY", later(HOUR));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("shares one request between visitors who arrive together", async () => {
    const fetchMock = mockJson([jpy(113.76)]);
    const answers = await Promise.all([1, 2, 3].map(() => rates.getRate(db, "JPY", NOW)));
    expect(answers.map((answer) => answer?.rate)).toEqual([113.76, 113.76, 113.76]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["is down", down],
    ["answers 500", async () => new Response(null, { status: 500 })],
    ["answers with an unknown shape", async () => Response.json({ hello: "world" })],
    ["answers with no rows", async () => Response.json([])],
    ["answers with a zero rate", async () => Response.json([jpy(0)])],
    ["answers for another currency", async () => Response.json([{ ...jpy(1), base: "KRW" }])],
  ])("keeps the stored rate and its date when the source %s", async (_name, answer) => {
    mockJson([jpy(113.76)]);
    await rates.refreshRate(db, "JPY", NOW);
    mockSource(answer);
    expect(await rates.getRate(db, "JPY", later(72 * HOUR))).toMatchObject({ rate: 113.76, date: "2026-12-27" });
  });

  it("waits a minute before it asks a broken source again", async () => {
    mockJson([jpy(113.76)]);
    await rates.refreshRate(db, "JPY", NOW);
    const fetchMock = mockSource(down);
    await rates.getRate(db, "JPY", later(HOUR));
    await rates.getRate(db, "JPY", later(HOUR + 59_000));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    mockJson([jpy(114)]);
    expect(await rates.getRate(db, "JPY", later(HOUR + 60_000))).toMatchObject({ rate: 114 });
  });

  it("asks again after five seconds when nothing is stored", async () => {
    const fetchMock = mockSource(down);
    expect(await rates.getRate(db, "JPY", NOW)).toBeNull();
    expect(await rates.getRate(db, "JPY", later(4_999))).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    mockJson([jpy(113.76)]);
    expect(await rates.getRate(db, "JPY", later(5_000))).toMatchObject({ rate: 113.76 });
  });
});

describe("Pi price", () => {
  it("stores when it was fetched and when the source last saw it", async () => {
    mockJson(pi(1050.04, later(-60_000)));
    expect(await rates.getPiPrice(db, NOW)).toMatchObject({ idr: 1050.04, usd: 0.056953, stale: false });
    expect(await db.select().from(schema.piPrices)).toEqual([
      { fetchedAt: NOW, pricedAt: later(-60_000), idr: 1050.04, usd: 0.056953 },
    ]);
  });

  it("falls back to the stored price and marks it stale after 48 hours", async () => {
    mockJson(pi(1050.04, NOW));
    await rates.refreshPiPrice(db, NOW);
    mockSource(down);
    expect(await rates.getPiPrice(db, later(48 * HOUR))).toMatchObject({ idr: 1050.04, stale: false });
    expect(await rates.getPiPrice(db, later(48 * HOUR + 1))).toMatchObject({ idr: 1050.04, stale: true });
  });

  it("marks a price stale when the source itself stopped updating it", async () => {
    mockJson(pi(1050.04, later(-49 * HOUR)));
    expect(await rates.getPiPrice(db, NOW)).toMatchObject({ stale: true });
  });
});

describe("routes", () => {
  const getRateRoute = async (currency: string) => {
    const { GET } = await import("@/app/api/rates/[currency]/route");
    return GET(new Request("http://localhost"), { params: Promise.resolve({ currency }) });
  };

  it("GET /api/rates/JPY answers the documented shape", async () => {
    mockJson([jpy(113.76)]);
    const response = await getRateRoute("JPY");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ base: "JPY", quote: "IDR", rate: 113.76, date: "2026-12-27" });
  });

  it.each(["XXX", "jpy", "IDR", "JPY&quotes=USD"])("GET /api/rates/%s answers 400 without a request", async (value) => {
    const fetchMock = mockJson([]);
    expect((await getRateRoute(value)).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("answers 502, not cached, when the source is down and nothing is stored", async () => {
    mockSource(down);
    const { GET } = await import("@/app/api/pi-price/route");
    for (const response of [await getRateRoute("JPY"), await GET()]) {
      expect(response.status).toBe(502);
      expect(await response.json()).toMatchObject({ error: { code: "SOURCE_UNAVAILABLE" } });
      expect(response.headers.get("Cache-Control")).toBeNull();
    }
  });

  it("GET /api/pi-price answers the documented shape", async () => {
    const pricedAt = new Date(Math.floor(Date.now() / 1_000) * 1_000);
    mockJson(pi(1050.04, pricedAt));
    const { GET } = await import("@/app/api/pi-price/route");
    expect(await (await GET()).json()).toEqual({
      idr: 1050.04,
      usd: 0.056953,
      pricedAt: pricedAt.toISOString(),
      stale: false,
    });
  });

  it("GET /api/health reports the age of the latest rate", async () => {
    const { GET } = await import("@/app/api/health/route");
    expect(await (await GET()).json()).toEqual({ status: "ok", database: "ok", latestRate: null });

    mockJson([jpy(113.76)]);
    await rates.refreshRate(db, "JPY", new Date(Date.now() - 5 * HOUR));
    expect(await (await GET()).json()).toMatchObject({ latestRate: { date: "2026-12-27", ageHours: 5 } });
  });

  it("GET /api/health answers 503 without details when the database is down", async () => {
    getDb.mockImplementation(() => {
      throw new Error("connect ECONNREFUSED secret-host");
    });
    const { GET } = await import("@/app/api/health/route");
    const response = await GET();
    expect(response.status).toBe(503);
    expect(await response.text()).not.toContain("secret-host");
  });
});
