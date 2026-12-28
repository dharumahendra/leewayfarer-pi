// The only file that reads and writes recurring items. Amounts and notes are encrypted.
// A change counts from the current month on, so the totals of earlier months never move.
import { randomUUID } from "node:crypto";
import { and, asc, eq, gte, isNull, lte, or } from "drizzle-orm";
import { addMonths, jakartaMonth, type IsoMonth } from "@/core/dates";
import type { Recurring, RecurringInput } from "@/entry";
import type { User } from "./accounts";
import { decrypt, encrypt } from "./crypto";
import type { Database } from "./db";
import { recurring } from "./db/schema";

type RecurringRow = typeof recurring.$inferSelect;

const place = (id: string, column: "amountIdr" | "note") => `recurring:${id}:${column}`;

const toColumns = (id: string, { type, amountIdr, category, note }: RecurringInput) => ({
  type,
  amountIdr: encrypt(String(amountIdr), place(id, "amountIdr")),
  category,
  note: encrypt(note, place(id, "note")),
});

const toRecurring = ({ id, type, amountIdr, category, note }: RecurringRow): Recurring => ({
  id,
  type,
  amountIdr: Number(decrypt(amountIdr, place(id, "amountIdr"))),
  category,
  note: decrypt(note, place(id, "note")),
});

/** The items that count in this month, oldest first. */
export async function listRecurring(db: Database, user: User, month: IsoMonth): Promise<Recurring[]> {
  const rows = await db
    .select()
    .from(recurring)
    .where(
      and(
        eq(recurring.userId, user.id),
        lte(recurring.startMonth, month),
        or(isNull(recurring.endMonth), gte(recurring.endMonth, month)),
      ),
    )
    .orderBy(asc(recurring.createdAt), asc(recurring.id));
  return rows.map(toRecurring);
}

export async function addRecurring(
  db: Database,
  user: User,
  input: RecurringInput,
  now = new Date(),
): Promise<Recurring> {
  const id = randomUUID();
  const [row] = await db
    .insert(recurring)
    .values({ id, userId: user.id, startMonth: jakartaMonth(now), createdAt: now, ...toColumns(id, input) })
    .returning();
  return toRecurring(row!);
}

/** Null when there is no such running item of theirs. The id changes when earlier months keep the old version. */
export async function changeRecurring(
  db: Database,
  user: User,
  id: string,
  input: RecurringInput,
  now = new Date(),
): Promise<Recurring | null> {
  return db.transaction(async (tx) => {
    const old = await findRunning(tx, user, id);
    if (!old) return null;

    const month = jakartaMonth(now);
    if (old.startMonth >= month) {
      const [row] = await tx.update(recurring).set(toColumns(id, input)).where(eq(recurring.id, id)).returning();
      return toRecurring(row!);
    }
    await end(tx, id, month);
    const newId = randomUUID();
    const [row] = await tx
      .insert(recurring)
      // The old creation time keeps its place in the list.
      .values({ id: newId, userId: user.id, startMonth: month, createdAt: old.createdAt, ...toColumns(newId, input) })
      .returning();
    return toRecurring(row!);
  });
}

/** False when there is no such running item of theirs. */
export async function deleteRecurring(db: Database, user: User, id: string, now = new Date()): Promise<boolean> {
  return db.transaction(async (tx) => {
    const old = await findRunning(tx, user, id);
    if (!old) return false;
    const month = jakartaMonth(now);
    if (old.startMonth >= month) await tx.delete(recurring).where(eq(recurring.id, id));
    else await end(tx, id, month);
    return true;
  });
}

type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

/** Locked, so a double tap cannot leave two new versions. */
async function findRunning(tx: Transaction, user: User, id: string): Promise<RecurringRow | undefined> {
  const [row] = await tx
    .select()
    .from(recurring)
    .where(and(eq(recurring.id, id), eq(recurring.userId, user.id), isNull(recurring.endMonth)))
    .for("update");
  return row;
}

/** Stops counting from `month` on. */
const end = (tx: Transaction, id: string, month: IsoMonth) =>
  tx.update(recurring).set({ endMonth: addMonths(month, -1) }).where(eq(recurring.id, id));
