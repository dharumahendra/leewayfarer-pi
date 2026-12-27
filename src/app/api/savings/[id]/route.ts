import { invalidSaving, notFound, parseSaving, tripResponse, withUserAndId, type IdContext } from "@/server/trip-routes";
import { changeSaving } from "@/server/trips";

export async function PATCH(request: Request, context: IdContext): Promise<Response> {
  return withUserAndId(request, context, async (db, user, savingId) => {
    const input = await parseSaving(request);
    if (!input) return invalidSaving();
    const tripId = await changeSaving(db, user, savingId, input);
    return tripId ? tripResponse(db, user, tripId) : notFound();
  });
}

export async function DELETE(request: Request, context: IdContext): Promise<Response> {
  return withUserAndId(request, context, async (db, user, savingId) => {
    const tripId = await changeSaving(db, user, savingId, null);
    return tripId ? tripResponse(db, user, tripId) : notFound();
  });
}
