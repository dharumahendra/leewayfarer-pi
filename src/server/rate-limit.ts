import { lt, sql } from "drizzle-orm";
import type { Database } from "./db";
import { rateLimits } from "./db/schema";
import { fingerprint } from "./session";

const WINDOW_MS = 10 * 60_000;

/**
 * Counts one attempt and says whether it is still allowed. The count lives in the database because
 * every server instance has its own memory. Old rows are removed on the way.
 */
export async function allowAttempt(db: Database, key: string, limit: number, now = new Date()): Promise<boolean> {
  const windowStart = new Date(now.getTime() - WINDOW_MS);
  await db.delete(rateLimits).where(lt(rateLimits.startedAt, windowStart));
  const [row] = await db
    .insert(rateLimits)
    .values({ key, startedAt: now, count: 1 })
    .onConflictDoUpdate({ target: rateLimits.key, set: { count: sql`${rateLimits.count} + 1` } })
    .returning({ count: rateLimits.count });
  return row !== undefined && row.count <= limit;
}

/** The visitor's address as a code, so the address itself is never stored. Vercel sets the header itself. */
export function addressKey(action: string, request: Request): string {
  const address = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  return `${action}:${fingerprint(address)}`;
}
