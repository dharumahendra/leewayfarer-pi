// T-13 payment proof on Staging. Grants nothing. Remove after T-41 and T-42.
import { z } from "zod";
import { errorResponse } from "@/server/http";
import {
  approvePayment,
  cancelPayment,
  completePayment,
  fetchPayment,
  PiUnavailableError,
  type PiPayment,
} from "@/server/pi";
import { TEST_PAYMENT_AMOUNT, TEST_PAYMENT_METADATA } from "@/test-payment";

const paymentId = z.string().regex(/^[\w-]{1,100}$/);
const bodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("approve"), paymentId }),
  z.object({ action: z.literal("complete"), paymentId, txid: z.string().regex(/^\w{1,128}$/) }),
  z.object({ action: z.literal("incomplete"), paymentId }),
]);
type Status = "approved" | "completed" | "cancelled";

const metadataSchema = z.object({ purpose: z.literal(TEST_PAYMENT_METADATA.purpose) });

function isTestPayment(payment: PiPayment): boolean {
  return (
    payment.direction === "user_to_app" &&
    payment.network === "Pi Testnet" &&
    payment.amount === TEST_PAYMENT_AMOUNT &&
    metadataSchema.safeParse(payment.metadata).success
  );
}

async function complete(id: string, txid: string): Promise<Status> {
  try {
    await completePayment(id, txid);
  } catch (error) {
    // Pi may have completed it even though the answer was lost.
    const latest = await fetchPayment(id);
    if (!latest?.status.developer_completed) throw error;
  }
  return "completed";
}

/** Safe to repeat: Pi calls again every 10 seconds when a step fails. Returns null when it cannot go on. */
async function advance(body: z.infer<typeof bodySchema>, payment: PiPayment): Promise<Status | null> {
  const { status, transaction } = payment;
  if (status.developer_completed) return "completed";
  if (status.cancelled || status.user_cancelled) return body.action === "incomplete" ? "cancelled" : null;

  if (body.action === "approve") {
    if (!status.developer_approved) await approvePayment(body.paymentId);
    return "approved";
  }
  if (body.action === "complete") return complete(body.paymentId, transaction?.txid ?? body.txid);
  if (transaction) return complete(body.paymentId, transaction.txid);
  await cancelPayment(body.paymentId);
  return "cancelled";
}

export async function POST(request: Request): Promise<Response> {
  if (process.env.APP_ENV !== "staging") return errorResponse("NOT_FOUND", "Not found");
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return errorResponse("INVALID_INPUT", "Unknown action or payment");

  try {
    const payment = await fetchPayment(body.data.paymentId);
    if (!payment) return errorResponse("NOT_FOUND", "Pi does not know this payment");
    if (!isTestPayment(payment)) return errorResponse("PAYMENT_MISMATCH", "Not a test payment");
    const status = await advance(body.data, payment);
    if (!status) return errorResponse("PAYMENT_MISMATCH", "This payment was cancelled");
    return Response.json({ status });
  } catch (error) {
    if (!(error instanceof PiUnavailableError)) throw error;
    const cause = error.cause instanceof Error ? ` (${error.cause.message})` : "";
    console.error(`Test payment ${body.data.action}: ${error.message}${cause}`);
    return errorResponse("PI_UNAVAILABLE", "Pi did not answer. Try again.");
  }
}
