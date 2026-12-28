import { z } from "zod";
import { errorResponse } from "./http";
import { paymentIdSchema, paymentStep } from "./payment-routes";
import { closePayment } from "./payments";
import { noContent, withUser } from "./user-routes";

const bodySchema = z.object({ paymentId: paymentIdSchema });

/** Cancelling and picking up an unfinished payment end the same way: Pi decides whether the user paid. */
export const closePaymentRoute = (step: "cancel" | "incomplete") => (request: Request) =>
  withUser(request, async (db, user) => {
    const body = bodySchema.safeParse(await request.json().catch(() => null));
    if (!body.success) return errorResponse("INVALID_INPUT", "paymentId is missing or invalid");
    const { paymentId } = body.data;
    return paymentStep(step, paymentId, async () => {
      await closePayment(db, user, paymentId);
      return noContent();
    });
  });
