import { recurringSchema } from "@/server/entry-schema";
import { errorResponse } from "@/server/http";
import { addRecurring } from "@/server/recurring";
import { withUser } from "@/server/user-routes";

export async function POST(request: Request): Promise<Response> {
  return withUser(request, async (db, user) => {
    const body = recurringSchema.safeParse(await request.json().catch(() => null));
    if (!body.success) return errorResponse("INVALID_INPUT", "Check the recurring item");
    return Response.json({ recurring: await addRecurring(db, user, body.data) }, { status: 201 });
  });
}
