import { tripResponse, withUserAndId, type IdContext } from "@/server/trip-routes";

export async function GET(request: Request, context: IdContext): Promise<Response> {
  return withUserAndId(request, context, (db, user, tripId) => tripResponse(db, user, tripId));
}
