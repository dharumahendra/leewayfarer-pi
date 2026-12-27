import { invalidSaving, parseSaving, tripResponse } from "@/server/trip-routes";
import { addSaving } from "@/server/trips";
import { notFound, withUserAndId, type IdContext } from "@/server/user-routes";

export async function POST(request: Request, context: IdContext): Promise<Response> {
  return withUserAndId(request, context, async (db, user, tripId) => {
    const input = await parseSaving(request);
    if (!input) return invalidSaving();
    return (await addSaving(db, user, tripId, input)) ? tripResponse(db, user, tripId, 201) : notFound();
  });
}
