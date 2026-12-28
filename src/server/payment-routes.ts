// What the payment routes share: the shape of the ids, and how a refused step is answered.
import { z } from "zod";
import { errorResponse } from "./http";
import { PaymentMismatchError, UnknownPaymentError } from "./payments";
import { PiUnavailableError } from "./pi";
import { AccountGoneError } from "./trips";

export const paymentIdSchema = z.string().regex(/^[\w-]{1,100}$/);
export const txidSchema = z.string().regex(/^\w{1,128}$/);

/** Logs the payment id for docs/runbook.md. Never the user, a token, or a key. */
export async function paymentStep(
  step: string,
  paymentId: string,
  run: () => Promise<Response>,
): Promise<Response> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof UnknownPaymentError) return errorResponse("NOT_FOUND", "Pi does not know this payment");
    if (error instanceof AccountGoneError) return errorResponse("UNAUTHORIZED", "Sign in first");
    if (error instanceof PaymentMismatchError) {
      console.warn(`Payment ${paymentId} refused at ${step}: ${error.message}`);
      return errorResponse("PAYMENT_MISMATCH", "This payment does not match an open order");
    }
    if (!(error instanceof PiUnavailableError)) throw error;
    const cause = error.cause instanceof Error ? ` (${error.cause.message})` : "";
    console.error(`Payment ${paymentId} failed at ${step}: ${error.message}${cause}`);
    return errorResponse("PI_UNAVAILABLE", "Pi did not answer. Try again.");
  }
}
