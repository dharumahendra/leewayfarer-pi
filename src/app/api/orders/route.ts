import { z } from "zod";
import { extendMembership } from "@/core/membership";
import { toAccount, trialDays } from "@/server/accounts";
import { errorResponse } from "@/server/http";
import { createOrder, listPaidOrders, recordMissedPayments } from "@/server/payments";
import { withUser } from "@/server/user-routes";

/** Also looks for a payment that we missed, so the screen never asks a user to pay twice. */
export async function GET(request: Request): Promise<Response> {
  return withUser(request, async (db, owner) => {
    const { user, pending } = await recordMissedPayments(db, owner);
    const now = new Date();
    return Response.json({
      membership: toAccount(user, now).membership,
      nextUntil: extendMembership(user, now, trialDays()),
      pending,
      orders: await listPaidOrders(db, user),
    });
  });
}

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
