// What the trip and savings routes share: who is asking, which id, and the answer with a fresh summary.
import { z } from "zod";
import { jakartaDate } from "@/core/dates";
import { MAX_AMOUNT, type SavingInput } from "@/trip";
import { currentUser, type User } from "./accounts";
import { getDb, type Database } from "./db";
import { errorResponse } from "./http";
import { readTrip } from "./trips";

export interface IdContext {
  params: Promise<{ id: string }>;
}

export const notFound = () => errorResponse("NOT_FOUND", "Not found in your account");

/** Runs `handle` for the signed-in user. An id that cannot exist is answered like one that does not. */
export async function withUserAndId(
  request: Request,
  context: IdContext,
  handle: (db: Database, user: User, id: string) => Promise<Response>,
): Promise<Response> {
  const db = getDb();
  const user = await currentUser(db, request);
  if (!user) return errorResponse("UNAUTHORIZED", "Sign in first");
  const id = z.uuid().safeParse((await context.params).id);
  return id.success ? handle(db, user, id.data) : notFound();
}

export async function tripResponse(db: Database, user: User, tripId: string, status = 200): Promise<Response> {
  const detail = await readTrip(db, user, tripId);
  return detail ? Response.json(detail, { status }) : notFound();
}

const savingSchema = z.object({
  amountIdr: z.int().min(1).max(MAX_AMOUNT),
  date: z.iso.date().refine((date) => date <= jakartaDate(new Date())),
}) satisfies z.ZodType<SavingInput>;

/** Null when the amount is not a whole number above zero, or the date is in the future. */
export async function parseSaving(request: Request): Promise<SavingInput | null> {
  return savingSchema.safeParse(await request.json().catch(() => null)).data ?? null;
}

export const invalidSaving = () =>
  errorResponse("INVALID_INPUT", "amountIdr must be a whole number above zero, and date today or earlier");
