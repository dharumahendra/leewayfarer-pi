import { eq } from "drizzle-orm";
import { getMembership, type Membership } from "@/core/membership";
import type { Database } from "./db";
import { users } from "./db/schema";
import type { PiUser } from "./pi";
import { readSession } from "./session";

export type User = typeof users.$inferSelect;

export interface Account {
  user: { username: string; locale: string; notifications: boolean };
  membership: Membership;
}

function trialDays(): number {
  return Number(process.env.TRIAL_DAYS ?? 7);
}

/** What the owner of the account may see. The Pi uid stays on the server. */
export function toAccount(user: User, now = new Date()): Account {
  const { username, locale, notifications } = user;
  return { user: { username, locale, notifications }, membership: getMembership(user, now, trialDays()) };
}

/** Finds the account by Pi uid, or creates it. A Pi username can change, so it follows Pi. */
export async function openAccount(db: Database, piUser: PiUser): Promise<User> {
  const [user] = await db
    .insert(users)
    .values({ piUid: piUser.uid, username: piUser.username })
    .onConflictDoUpdate({ target: users.piUid, set: { username: piUser.username } })
    .returning();
  if (!user) throw new Error("Account was not stored");
  return user;
}

/** The signed-in user, or null when there is no valid session or the account is gone. */
export async function currentUser(db: Database, request: Request): Promise<User | null> {
  const userId = await readSession(request);
  if (!userId) return null;
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  return user ?? null;
}
