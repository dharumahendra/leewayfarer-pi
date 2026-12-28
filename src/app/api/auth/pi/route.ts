import { z } from "zod";
import { openAccount, toAccount } from "@/server/accounts";
import { getDb } from "@/server/db";
import { errorResponse } from "@/server/http";
import { recordMissedPayments } from "@/server/payments";
import { fetchPiUser, PiUnavailableError } from "@/server/pi";
import { addressKey, allowAttempt } from "@/server/rate-limit";
import { createSession } from "@/server/session";

const bodySchema = z.object({ accessToken: z.string().min(1).max(4_096) });
// Per address in ten minutes. Many phones share one address on a mobile network, so this is generous.
const MAX_ATTEMPTS = 60;

export async function POST(request: Request): Promise<Response> {
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return errorResponse("INVALID_INPUT", "accessToken is required");

  const db = getDb();
  if (!(await allowAttempt(db, addressKey("login", request), MAX_ATTEMPTS))) {
    return errorResponse("RATE_LIMITED", "Too many attempts. Try again in ten minutes.");
  }

  try {
    const piUser = await fetchPiUser(body.data.accessToken);
    if (!piUser) return errorResponse("UNAUTHORIZED", "Pi rejected this access token");
    const { user } = await recordMissedPayments(db, await openAccount(db, piUser));
    return Response.json({ session: await createSession(user.id), ...toAccount(user) });
  } catch (error) {
    if (!(error instanceof PiUnavailableError)) throw error;
    return errorResponse("PI_UNAVAILABLE", "Pi did not answer. Try again.");
  }
}
