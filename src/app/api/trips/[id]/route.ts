import { parseTrip, tripResponse } from "@/server/trip-routes";
import { deleteTrip, updateTrip } from "@/server/trips";
import { noContent, notFound, withUserAndId, type IdContext } from "@/server/user-routes";

export async function GET(request: Request, context: IdContext): Promise<Response> {
  return withUserAndId(request, context, (db, user, tripId) => tripResponse(db, user, tripId));
}

export async function PATCH(request: Request, context: IdContext): Promise<Response> {
  return withUserAndId(request, context, async (db, user, tripId) => {
    const parsed = await parseTrip(db, request);
    if (parsed instanceof Response) return parsed;
    const changed = await updateTrip(db, user, tripId, parsed.input, parsed.rate);
    return changed ? tripResponse(db, user, tripId) : notFound();
  });
}

export async function DELETE(request: Request, context: IdContext): Promise<Response> {
  return withUserAndId(request, context, async (db, user, tripId) =>
    (await deleteTrip(db, user, tripId)) ? noContent() : notFound(),
  );
}
