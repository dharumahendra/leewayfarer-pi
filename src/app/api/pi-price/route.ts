import { getDb } from "@/server/db";
import { errorResponse, PUBLIC_CACHE } from "@/server/http";
import { getPiPrice } from "@/server/rates";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const found = await getPiPrice(getDb());
  if (!found) return errorResponse("SOURCE_UNAVAILABLE", "No Pi price yet. Try again.");
  const { idr, usd, pricedAt, stale } = found;
  return Response.json({ idr, usd, pricedAt, stale }, { headers: PUBLIC_CACHE });
}
