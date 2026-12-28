// The only file that reads and writes entries. Amounts and notes are encrypted.
import { randomUUID } from "node:crypto";
import { and, between, desc, eq } from "drizzle-orm";
import { daysInMonth, type IsoDate } from "@/core/dates";
import type { Entry, EntryInput } from "@/entry";
import type { User } from "./accounts";
import { decrypt, encrypt } from "./crypto";
import type { Database } from "./db";
import { entries } from "./db/schema";

type EntryRow = typeof entries.$inferSelect;

const place = (id: string, column: "amountIdr" | "note") => `entries:${id}:${column}`;

const toColumns = (id: string, { type, amountIdr, category, note, date }: EntryInput) => ({
  type,
  amountIdr: encrypt(String(amountIdr), place(id, "amountIdr")),
  category,
  note: encrypt(note, place(id, "note")),
  date,
});

const toEntry = ({ id, type, amountIdr, category, note, date }: EntryRow): Entry => ({
  id,
  type,
  amountIdr: Number(decrypt(amountIdr, place(id, "amountIdr"))),
  category,
  note: decrypt(note, place(id, "note")),
  date,
});

/** Entries of one month ("2027-01"), newest first. */
export async function listEntries(db: Database, user: User, month: string): Promise<Entry[]> {
  const first = `${month}-01`;
  return listEntriesBetween(db, user, first, `${month}-${daysInMonth(first)}`);
}

/** Entries from `first` to `last`, both included, newest first. */
export async function listEntriesBetween(db: Database, user: User, first: IsoDate, last: IsoDate): Promise<Entry[]> {
  const rows = await db
    .select()
    .from(entries)
    .where(and(eq(entries.userId, user.id), between(entries.date, first, last)))
    .orderBy(desc(entries.date), desc(entries.createdAt));
  return rows.map(toEntry);
}

/** Stores all of them or none, and returns them in the order they were written. */
export async function addEntries(
  db: Database,
  user: User,
  items: readonly EntryInput[],
  now = new Date(),
): Promise<Entry[]> {
  const rows = items.map((item, index) => {
    const id = randomUUID();
    // One millisecond apart, so the order inside one sentence is kept.
    return { id, userId: user.id, createdAt: new Date(now.getTime() + index), ...toColumns(id, item) };
  });
  await db.insert(entries).values(rows);
  return rows.map(toEntry);
}

const own = (user: User, id: string) => and(eq(entries.id, id), eq(entries.userId, user.id));

/** Null when the entry is not theirs. */
export async function changeEntry(db: Database, user: User, id: string, input: EntryInput): Promise<Entry | null> {
  const [row] = await db.update(entries).set(toColumns(id, input)).where(own(user, id)).returning();
  return row ? toEntry(row) : null;
}

/** False when the entry is not theirs. */
export async function deleteEntry(db: Database, user: User, id: string): Promise<boolean> {
  return (await db.delete(entries).where(own(user, id)).returning({ id: entries.id })).length > 0;
}
