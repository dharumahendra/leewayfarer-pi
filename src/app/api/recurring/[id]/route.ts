import { recurringSchema } from "@/server/entry-schema";
import { errorResponse } from "@/server/http";
import { changeRecurring, deleteRecurring } from "@/server/recurring";
import { noContent, notFound, withUserAndId, type IdContext } from "@/server/user-routes";

export async function PATCH(request: Request, context: IdContext): Promise<Response> {
  return withUserAndId(request, context, async (db, user, id) => {
    const body = recurringSchema.safeParse(await request.json().catch(() => null));
    if (!body.success) return errorResponse("INVALID_INPUT", "Check the recurring item");
    const recurring = await changeRecurring(db, user, id, body.data);
    return recurring ? Response.json({ recurring }) : notFound();
  });
}

export async function DELETE(request: Request, context: IdContext): Promise<Response> {
  return withUserAndId(request, context, async (db, user, id) =>
    (await deleteRecurring(db, user, id)) ? noContent() : notFound(),
  );
}
