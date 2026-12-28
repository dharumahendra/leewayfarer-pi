// The only file that calls Frankfurter and CoinGecko. See docs/07-interfaces.md.
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { PI_PRICE_MAX_AGE_MS } from "@/core/pi-bonus";
import type { Currency } from "@/currencies";
import type { Database } from "./db";
import { fxRates, piPrices } from "./db/schema";

const TIMEOUT_MS = 5_000;
const REFRESH_AFTER_MS = 3_600_000;
const RETRY_AFTER_MS = 60_000;
/** With nothing stored the visitor sees no numbers at all, so one short stall must not last a minute. */
const RETRY_EMPTY_AFTER_MS = 5_000;

export type FxRate = typeof fxRates.$inferSelect;
export type PiPrice = typeof piPrices.$inferSelect;

/** The source failed. Callers fall back to the stored value. */
export class SourceUnavailableError extends Error {}

async function getJson<T>(label: string, url: string, schema: z.ZodType<T>, headers?: HeadersInit): Promise<T> {
  try {
    const response = await fetch(url, { headers, cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) throw new Error(`status ${response.status}`);
    return schema.parse(await response.json());
  } catch (cause) {
    throw new SourceUnavailableError(`${label} request failed`, { cause });
  }
}

const frankfurterSchema = z
  .array(z.object({ date: z.iso.date(), base: z.string(), quote: z.literal("IDR"), rate: z.number().positive() }))
  .min(1);

const coinGeckoSchema = z.object({
  "pi-network": z.object({
    idr: z.number().positive(),
    usd: z.number().positive(),
    last_updated_at: z.number().int().positive(),
  }),
});

/** Fetches today's rate and stores it. One row per currency per date, so running it twice is safe. */
export async function refreshRate(db: Database, base: Currency, now = new Date()): Promise<FxRate> {
  const url = `https://api.frankfurter.dev/v2/rates?base=${base}&quotes=IDR`;
  const rows = await getJson("Frankfurter", url, frankfurterSchema);
  const latest = rows.reduce((a, b) => (b.date > a.date ? b : a));
  if (latest.base !== base) throw new SourceUnavailableError(`Frankfurter answered ${latest.base} for ${base}`);

  const row: FxRate = { base, quote: "IDR", date: latest.date, rate: latest.rate, fetchedAt: now };
  await db
    .insert(fxRates)
    .values(row)
    .onConflictDoUpdate({
      target: [fxRates.base, fxRates.quote, fxRates.date],
      set: { rate: row.rate, fetchedAt: row.fetchedAt },
    });
  return row;
}

/** Fetches the Pi price and stores it. */
export async function refreshPiPrice(db: Database, now = new Date()): Promise<PiPrice> {
  const url =
    "https://api.coingecko.com/api/v3/simple/price?ids=pi-network&vs_currencies=idr,usd&include_last_updated_at=true";
  const key = process.env.COINGECKO_DEMO_KEY;
  const headers = key ? { "x-cg-demo-api-key": key } : undefined;
  const price = (await getJson("CoinGecko", url, coinGeckoSchema, headers))["pi-network"];

  const row: PiPrice = {
    fetchedAt: now,
    pricedAt: new Date(price.last_updated_at * 1_000),
    idr: price.idr,
    usd: price.usd,
  };
  await db.insert(piPrices).values(row).onConflictDoNothing();
  return row;
}

// Per server instance: shares one running request, and leaves a source alone for a while after an attempt.
const running = new Map<string, Promise<unknown>>();
const lastAttempt = new Map<string, number>();

async function storedOrFresh<T extends { fetchedAt: Date }>(
  key: string,
  stored: T | undefined,
  now: Date,
  refresh: () => Promise<T>,
): Promise<T | null> {
  if (stored && now.getTime() - stored.fetchedAt.getTime() < REFRESH_AFTER_MS) return stored;

  let request = running.get(key) as Promise<T> | undefined;
  if (!request) {
    const wait = stored ? RETRY_AFTER_MS : RETRY_EMPTY_AFTER_MS;
    if (now.getTime() - (lastAttempt.get(key) ?? -Infinity) < wait) return stored ?? null;
    lastAttempt.set(key, now.getTime());
    request = refresh().finally(() => running.delete(key));
    running.set(key, request);
  }

  try {
    return await request;
  } catch (error) {
    if (!(error instanceof SourceUnavailableError)) throw error;
    const cause = error.cause instanceof Error ? ` (${error.cause.message})` : "";
    console.error(`${key}: ${error.message}${cause}`);
    return stored ?? null;
  }
}

/** Latest rate, refreshed at most once an hour. Null only when the source is down and nothing is stored. */
export async function getRate(db: Database, base: Currency, now = new Date()): Promise<FxRate | null> {
  const [stored] = await db
    .select()
    .from(fxRates)
    .where(and(eq(fxRates.base, base), eq(fxRates.quote, "IDR")))
    .orderBy(desc(fxRates.date))
    .limit(1);
  return storedOrFresh(`rate ${base}`, stored, now, () => refreshRate(db, base, now));
}

/** Latest Pi price, with the same fallback as `getRate`. `stale` means the bonus must be hidden. */
export async function getPiPrice(db: Database, now = new Date()): Promise<(PiPrice & { stale: boolean }) | null> {
  const [stored] = await db.select().from(piPrices).orderBy(desc(piPrices.fetchedAt)).limit(1);
  const price = await storedOrFresh("pi price", stored, now, () => refreshPiPrice(db, now));
  return price && { ...price, stale: now.getTime() - price.pricedAt.getTime() > PI_PRICE_MAX_AGE_MS };
}
