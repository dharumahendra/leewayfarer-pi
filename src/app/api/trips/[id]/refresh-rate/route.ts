import { errorResponse } from "@/server/http";
import { getRate } from "@/server/rates";
import { tripResponse } from "@/server/trip-routes";
import { getTripCurrency, setTripRate } from "@/server/trips";
import { notFound, withUserAndId, type IdContext } from "@/server/user-routes";

export async function POST(request: Request, context: IdContext): Promise<Response> {
  return withUserAndId(request, context, async (db, user, tripId) => {
    const currency = await getTripCurrency(db, user, tripId);
    if (!currency) return notFound();
    const rate = await getRate(db, currency);
    if (!rate) return errorResponse("SOURCE_UNAVAILABLE", "No exchange rate yet. Try again.");
    return (await setTripRate(db, user, tripId, rate)) ? tripResponse(db, user, tripId) : notFound();
  });
}
