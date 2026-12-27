// The only file that calls the Pi Platform API. See docs/07-interfaces.md.
import { z } from "zod";

const PI_API = "https://api.minepi.com/v2";
const TIMEOUT_MS = 8_000;

const piUserSchema = z.object({ uid: z.string().min(1), username: z.string().min(1) });
export type PiUser = z.infer<typeof piUserSchema>;

/** Pi is unreachable or answered in a way we do not understand. */
export class PiUnavailableError extends Error {}

/** Asks Pi who owns this token. Returns null when Pi rejects the token. */
export async function fetchPiUser(accessToken: string): Promise<PiUser | null> {
  let response: Response;
  let body: unknown;
  try {
    response = await fetch(`${PI_API}/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.status === 401 || response.status === 403) return null;
    if (!response.ok) throw new Error(`status ${response.status}`);
    body = await response.json();
  } catch (cause) {
    throw new PiUnavailableError("Pi Platform request failed: GET /me", { cause });
  }

  const user = piUserSchema.safeParse(body);
  if (!user.success) throw new PiUnavailableError("Unexpected Pi Platform response: GET /me");
  return user.data;
}

const piPaymentSchema = z.object({
  identifier: z.string().min(1),
  user_uid: z.string().min(1),
  amount: z.number(),
  metadata: z.unknown(),
  direction: z.string(),
  network: z.string(),
  status: z.object({
    developer_approved: z.boolean(),
    transaction_verified: z.boolean(),
    developer_completed: z.boolean(),
    cancelled: z.boolean(),
    user_cancelled: z.boolean(),
  }),
  transaction: z.object({ txid: z.string().min(1) }).nullable(),
});
export type PiPayment = z.infer<typeof piPaymentSchema>;

async function callPayments(
  method: "GET" | "POST",
  paymentId: string,
  action: "" | "/approve" | "/complete" | "/cancel" = "",
  payload?: { txid: string },
): Promise<PiPayment | null> {
  // Null means Pi does not know this payment. Only a read may report that; a failed step always throws.
  const label = `${method} /payments/{id}${action}`;
  const key = process.env.PI_NETWORK_API_KEY;
  if (!key) throw new PiUnavailableError("PI_NETWORK_API_KEY is not set");

  let body: unknown;
  try {
    const response = await fetch(`${PI_API}/payments/${encodeURIComponent(paymentId)}${action}`, {
      method,
      headers: { Authorization: `Key ${key}`, "Content-Type": "application/json" },
      body: payload ? JSON.stringify(payload) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.status === 404 && method === "GET") return null;
    if (!response.ok) throw new Error(`status ${response.status}`);
    body = await response.json();
  } catch (cause) {
    throw new PiUnavailableError(`Pi Platform request failed: ${label}`, { cause });
  }

  const payment = piPaymentSchema.safeParse(body);
  if (!payment.success) throw new PiUnavailableError(`Unexpected Pi Platform response: ${label}`);
  return payment.data;
}

export const fetchPayment = (paymentId: string) => callPayments("GET", paymentId);
export const approvePayment = (paymentId: string) => callPayments("POST", paymentId, "/approve");
export const cancelPayment = (paymentId: string) => callPayments("POST", paymentId, "/cancel");
export const completePayment = (paymentId: string, txid: string) =>
  callPayments("POST", paymentId, "/complete", { txid });
