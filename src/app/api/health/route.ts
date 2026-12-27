import { desc } from "drizzle-orm";
import { getDb } from "@/server/db";
import { fxRates } from "@/server/db/schema";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  try {
    const [rate] = await getDb().select().from(fxRates).orderBy(desc(fxRates.fetchedAt)).limit(1);
    const latestRate = rate
      ? {
          date: rate.date,
          fetchedAt: rate.fetchedAt,
          ageHours: Math.floor((Date.now() - rate.fetchedAt.getTime()) / 3_600_000),
        }
      : null;
    return Response.json({ status: "ok", database: "ok", latestRate });
  } catch (error) {
    // The details stay in the log: a connection error can name the database host.
    console.error("Health check: database failed", error instanceof Error ? error.message : error);
    return Response.json({ status: "error", database: "down", latestRate: null }, { status: 503 });
  }
}
