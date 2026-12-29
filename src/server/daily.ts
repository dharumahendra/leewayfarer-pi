// The daily job, step by step in docs/06-architecture.md. Every step is safe to repeat.
import { and, eq, lt, or } from "drizzle-orm";
import { jakartaDate, type IsoDate } from "@/core/dates";
import type { Database } from "./db";
import { jobRuns } from "./db/schema";
import { refreshPiPrice, refreshRate, SourceUnavailableError } from "./rates";
import { listTripCurrencies, updateMemberRates } from "./trips";

const JOB = "daily";
/** Longer than the job may run (maxDuration of the route), so a run that was cut off can be repeated. */
const STUCK_AFTER_MS = 600_000;

export interface DailyReport {
  /** `failed`: something is missing, and another run on the same day tries again. `skipped`: nothing was left to do. */
  status: "done" | "failed" | "skipped";
  rates: number;
  trips: number;
  /** Names of the steps that failed. Never anything about a user. */
  failed: string[];
}

export async function runDaily(db: Database, now = new Date()): Promise<DailyReport> {
  const today = jakartaDate(now);
  if (!(await claim(db, today, now))) return { status: "skipped", rates: 0, trips: 0, failed: [] };

  try {
    const failed: string[] = [];
    const currencies = await listTripCurrencies(db, today);
    const [found, price] = await Promise.all([
      Promise.all(currencies.map((base) => attempt(() => refreshRate(db, base, now)))),
      attempt(() => refreshPiPrice(db, now)),
    ]);
    const rates = found.filter((rate) => rate !== null);
    failed.push(...currencies.filter((_, index) => !found[index]).map((base) => `rate ${base}`));
    if (!price) failed.push("pi price");

    const trips = await updateMemberRates(db, rates, now);
    if (trips.failed > 0) failed.push(`${trips.failed} trips`);

    const report = { rates: rates.length, trips: trips.updated, failed };
    const status = failed.length > 0 ? "failed" : "done";
    await finish(db, today, status, report);
    return { status, ...report };
  } catch (error) {
    // Leaves the day open for another run. The first error matters more than one from this write.
    await finish(db, today, "failed", { rates: 0, trips: 0, failed: ["job"] }).catch(() => {});
    throw error;
  }
}

/** False when this day is done already, or another run is busy with it. */
async function claim(db: Database, date: IsoDate, now: Date): Promise<boolean> {
  const start = { status: "running", detail: null, startedAt: now, finishedAt: null } as const;
  const claimed = await db
    .insert(jobRuns)
    .values({ job: JOB, date, ...start })
    .onConflictDoUpdate({
      target: [jobRuns.job, jobRuns.date],
      set: start,
      setWhere: or(
        eq(jobRuns.status, "failed"),
        and(eq(jobRuns.status, "running"), lt(jobRuns.startedAt, new Date(now.getTime() - STUCK_AFTER_MS))),
      ),
    })
    .returning({ date: jobRuns.date });
  return claimed.length > 0;
}

async function finish(db: Database, date: IsoDate, status: "done" | "failed", detail: Omit<DailyReport, "status">) {
  await db
    .update(jobRuns)
    .set({ status, detail, finishedAt: new Date() })
    .where(and(eq(jobRuns.job, JOB), eq(jobRuns.date, date)));
}

/** Tries a source twice, because one short stall must not cost a whole day. Null when it stays down. */
async function attempt<T>(fetchIt: () => Promise<T>): Promise<T | null> {
  for (let left = 1; ; left--) {
    try {
      return await fetchIt();
    } catch (error) {
      if (!(error instanceof SourceUnavailableError)) throw error;
      const cause = error.cause instanceof Error ? ` (${error.cause.message})` : "";
      console.error(`Daily job: ${error.message}${cause}`);
      if (left === 0) return null;
    }
  }
}
