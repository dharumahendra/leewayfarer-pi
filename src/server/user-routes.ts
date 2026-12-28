// What every signed-in route shares: who is asking, and which id.
import { z } from "zod";
import { currentUser, type User } from "./accounts";
import { getDb, type Database } from "./db";
import { errorResponse } from "./http";
import { MemberRequiredError } from "./trips";

export interface IdContext {
  params: Promise<{ id: string }>;
}

export const notFound = () => errorResponse("NOT_FOUND", "Not found in your account");
export const noContent = () => new Response(null, { status: 204 });

export async function withUser(
  request: Request,
  handle: (db: Database, user: User) => Promise<Response>,
): Promise<Response> {
  const db = getDb();
  const user = await currentUser(db, request);
  if (!user) return errorResponse("UNAUTHORIZED", "Sign in first");
  try {
    return await handle(db, user);
  } catch (error) {
    if (!(error instanceof MemberRequiredError)) throw error;
    return errorResponse("MEMBER_REQUIRED", "Without a membership only the oldest trip can change");
  }
}

/** An id that cannot exist is answered like one that does not. */
export function withUserAndId(
  request: Request,
  context: IdContext,
  handle: (db: Database, user: User, id: string) => Promise<Response>,
): Promise<Response> {
  return withUser(request, async (db, user) => {
    const id = z.uuid().safeParse((await context.params).id);
    return id.success ? handle(db, user, id.data) : notFound();
  });
}
