import { z } from "zod";
import { errorResponse } from "@/server/http";
import { paymentIdSchema, paymentStep, txidSchema } from "@/server/payment-routes";
import { completeOrder } from "@/server/payments";
import { withUser } from "@/server/user-routes";

const bodySchema = z.object({ paymentId: paymentIdSchema, txid: txidSchema });

export async function POST(request: Request): Promise<Response> {
  return withUser(request, async (db, user) => {
    const body = bodySchema.safeParse(await request.json().catch(() => null));
    if (!body.success) return errorResponse("INVALID_INPUT", "paymentId or txid is missing or invalid");
    const { paymentId, txid } = body.data;
    return paymentStep("complete", paymentId, async () =>
      Response.json({ membership: await completeOrder(db, user, paymentId, txid) }),
    );
  });
}
