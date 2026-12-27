import { changeEntry, deleteEntry } from "@/server/entries";
import { entrySchema } from "@/server/entry-schema";
import { errorResponse } from "@/server/http";
import { noContent, notFound, withUserAndId, type IdContext } from "@/server/user-routes";

export async function PATCH(request: Request, context: IdContext): Promise<Response> {
  return withUserAndId(request, context, async (db, user, id) => {
    const body = entrySchema.safeParse(await request.json().catch(() => null));
    if (!body.success) return errorResponse("INVALID_INPUT", "Check the entry");
    const entry = await changeEntry(db, user, id, body.data);
    return entry ? Response.json({ entry }) : notFound();
  });
}

export async function DELETE(request: Request, context: IdContext): Promise<Response> {
  return withUserAndId(request, context, async (db, user, id) =>
    (await deleteEntry(db, user, id)) ? noContent() : notFound(),
  );
}
