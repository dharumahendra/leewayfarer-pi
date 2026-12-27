import { invalidSaving, notFound, parseSaving, tripResponse, withUserAndId, type IdContext } from "@/server/trip-routes";
import { addSaving } from "@/server/trips";

export async function POST(request: Request, context: IdContext): Promise<Response> {
  return withUserAndId(request, context, async (db, user, tripId) => {
    const input = await parseSaving(request);
    if (!input) return invalidSaving();
    return (await addSaving(db, user, tripId, input)) ? tripResponse(db, user, tripId, 201) : notFound();
  });
}
