import { currentUser, toAccount } from "@/server/accounts";
import { getDb } from "@/server/db";
import { errorResponse } from "@/server/http";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const user = await currentUser(getDb(), request);
  if (!user) return errorResponse("UNAUTHORIZED", "Sign in first");
  return Response.json(toAccount(user));
}
