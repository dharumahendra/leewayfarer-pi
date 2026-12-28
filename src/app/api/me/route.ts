import { z } from "zod";
import { deleteAccount, toAccount } from "@/server/accounts";
import { errorResponse } from "@/server/http";
import { noContent, withUser } from "@/server/user-routes";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  return withUser(request, async (_db, user) => Response.json(toAccount(user)));
}

const deleteSchema = z.object({ confirm: z.literal(true) });

export async function DELETE(request: Request): Promise<Response> {
  return withUser(request, async (db, user) => {
    const body = deleteSchema.safeParse(await request.json().catch(() => null));
    if (!body.success) return errorResponse("INVALID_INPUT", "confirm must be true");
    await deleteAccount(db, user);
    return noContent();
  });
}
