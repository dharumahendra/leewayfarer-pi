import { eq } from "drizzle-orm";
import { getMembership, type Membership } from "@/core/membership";
import { trialFingerprint } from "./crypto";
import type { Database } from "./db";
import { trialClaims, users } from "./db/schema";
import type { PiUser } from "./pi";
import { readSession } from "./session";

export type User = typeof users.$inferSelect;

export interface Account {
  user: { username: string; locale: string; notifications: boolean };
  membership: Membership;
}

export function trialDays(): number {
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

/** Starts the trial once per Pi account. An account that was deleted and made again keeps its old start. */
export async function startTrial(db: Database, user: User, now = new Date()): Promise<User> {
  if (user.trialStartedAt) return user;
  const uidHmac = trialFingerprint(user.piUid);
  await db.insert(trialClaims).values({ uidHmac, trialStartedAt: now }).onConflictDoNothing();
  const [claim] = await db.select().from(trialClaims).where(eq(trialClaims.uidHmac, uidHmac));
  if (!claim) throw new Error("Trial claim was not stored");
  const { trialStartedAt } = claim;
  await db.update(users).set({ trialStartedAt }).where(eq(users.id, user.id));
  return { ...user, trialStartedAt };
}

/**
 * Removes the account with everything that belongs to it: the tables refer to users with "on delete cascade".
 * The trial claim stays, which holds no name and no uid (D-24). So do orders and payments, without their owner.
 */
export async function deleteAccount(db: Database, user: User): Promise<void> {
  await db.delete(users).where(eq(users.id, user.id));
}

/** The signed-in user, or null when there is no valid session or the account is gone. */
export async function currentUser(db: Database, request: Request): Promise<User | null> {
  const userId = await readSession(request);
  if (!userId) return null;
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  return user ?? null;
}
