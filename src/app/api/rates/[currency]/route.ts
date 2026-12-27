import { z } from "zod";
import { CURRENCIES } from "@/currencies";
import { getDb } from "@/server/db";
import { errorResponse, PUBLIC_CACHE } from "@/server/http";
import { getRate } from "@/server/rates";

const currencySchema = z.enum(CURRENCIES);

export async function GET(_request: Request, context: { params: Promise<{ currency: string }> }): Promise<Response> {
  const currency = currencySchema.safeParse((await context.params).currency);
  if (!currency.success) return errorResponse("INVALID_INPUT", "Unknown currency");

  const found = await getRate(getDb(), currency.data);
  if (!found) return errorResponse("SOURCE_UNAVAILABLE", "No exchange rate yet. Try again.");
  const { base, quote, rate, date } = found;
  return Response.json({ base, quote, rate, date }, { headers: PUBLIC_CACHE });
}
