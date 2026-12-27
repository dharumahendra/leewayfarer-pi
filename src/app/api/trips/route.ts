import { errorResponse } from "@/server/http";
import { parseTrip } from "@/server/trip-routes";
import { AccountGoneError, listTrips, saveTrip } from "@/server/trips";
import { withUser } from "@/server/user-routes";

export async function GET(request: Request): Promise<Response> {
  return withUser(request, async (db, user) => Response.json({ trips: await listTrips(db, user) }));
}

export async function POST(request: Request): Promise<Response> {
  return withUser(request, async (db, user) => {
    const parsed = await parseTrip(db, request);
    if (parsed instanceof Response) return parsed;
    try {
      const saved = await saveTrip(db, user.id, parsed.input, parsed.rate);
      if (!saved) return errorResponse("MEMBER_REQUIRED", "A free account can hold one trip");
      return Response.json(saved, { status: 201 });
    } catch (error) {
      if (!(error instanceof AccountGoneError)) throw error;
      return errorResponse("UNAUTHORIZED", "Sign in first");
    }
  });
}
