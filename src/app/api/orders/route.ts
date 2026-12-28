import { z } from "zod";
import { errorResponse } from "@/server/http";
import { createOrder } from "@/server/payments";
import { withUser } from "@/server/user-routes";

const orderSchema = z.object({ product: z.literal("member_30d") });

export async function POST(request: Request): Promise<Response> {
  return withUser(request, async (db, user) => {
    const body = orderSchema.safeParse(await request.json().catch(() => null));
    if (!body.success) return errorResponse("INVALID_INPUT", "Unknown product");
    // Only new orders stop. Payments that already started are still approved and completed.
    if (process.env.PAYMENTS_ENABLED !== "true") return errorResponse("PAYMENTS_CLOSED", "Payments are not open yet");
    return Response.json(await createOrder(db, user, body.data.product), { status: 201 });
  });
}
