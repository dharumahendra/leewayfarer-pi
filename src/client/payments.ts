import type { MemberStatus } from "@/order";
import { pay, type PayOutcome } from "./pi";
import { callApi } from "./session";

export const fetchMemberStatus = () => callApi<MemberStatus>("GET", "/api/orders");

/** Opens the Pi payment window. The user must be signed in. `onPaid` runs when only our server is left to finish. */
export async function payMembership(memo: string, onPaid: () => void): Promise<PayOutcome> {
  const { orderId, amount } = await callApi<{ orderId: string; amount: string }>("POST", "/api/orders", {
    product: "member_30d",
  });
  const step = (name: string, body: object) => callApi<unknown>("POST", `/api/payments/${name}`, body);
  return pay({ amount: Number(amount), memo, metadata: { orderId } }, {
    approve: (paymentId) => step("approve", { paymentId }),
    complete: (paymentId, txid) => step("complete", { paymentId, txid }),
    cancel: (paymentId) => step("cancel", { paymentId }),
    onPaid,
  });
}
