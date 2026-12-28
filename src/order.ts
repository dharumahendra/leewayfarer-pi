// What the member screen shows. Shared by the screen and the server.
import type { Membership } from "@/core/membership";

/** Known without signing in. */
export interface MemberOffer {
  /** Pi as decimal text. */
  amount: string;
  /** False while our Pi wallet waits for approval, or when we stop payments for a while. */
  open: boolean;
  testPi: boolean;
}

export interface PaidOrder {
  id: string;
  product: "member_30d";
  amount: string;
  /** ISO text. */
  paidAt: string;
}

/** The answer of GET /api/orders. Times are ISO text, because this travels as JSON. */
export interface MemberStatus {
  membership: { status: Membership["status"]; until: string | null };
  /** When the membership would end after paying now. */
  nextUntil: string;
  /** We could not check a payment with Pi, so the user must not pay again yet. */
  pending: boolean;
  /** Newest first. */
  orders: PaidOrder[];
}
