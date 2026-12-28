// Collects what the spending limit needs. The formulas are in src/core/budget.ts.
import { calculateSpending, PACE_WINDOW_DAYS, type Spending } from "@/core/budget";
import { addDays, jakartaDate } from "@/core/dates";
import { isActive } from "@/core/membership";
import { toAccount, type User } from "./accounts";
import type { Database } from "./db";
import { listEntriesBetween } from "./entries";
import { listRecurring } from "./recurring";
import { listPlans } from "./trips";

/** Null without a membership or trial. */
export async function readSpending(db: Database, user: User, now = new Date()): Promise<Spending | null> {
  if (!isActive(toAccount(user, now).membership)) return null;
  const today = jakartaDate(now);
  const month = today.slice(0, 7);
  const monthStart = `${month}-01`;
  const windowStart = addDays(today, -(PACE_WINDOW_DAYS - 1));
  const [entries, recurring, trips] = await Promise.all([
    listEntriesBetween(db, user, windowStart < monthStart ? windowStart : monthStart, today),
    listRecurring(db, user, month),
    listPlans(db, user, today),
  ]);
  return calculateSpending({ entries, recurring, trips, today });
}
