import { z } from "zod";
import { errorResponse } from "@/server/http";
import { paymentIdSchema, paymentStep } from "@/server/payment-routes";
import { approveOrder } from "@/server/payments";
import { noContent, withUser } from "@/server/user-routes";

const bodySchema = z.object({ paymentId: paymentIdSchema });

export async function POST(request: Request): Promise<Response> {
  return withUser(request, async (db, user) => {
    const body = bodySchema.safeParse(await request.json().catch(() => null));
    if (!body.success) return errorResponse("INVALID_INPUT", "paymentId is missing or invalid");
    const { paymentId } = body.data;
    return paymentStep("approve", paymentId, async () => {
      await approveOrder(db, user, paymentId);
      return noContent();
    });
  });
}
