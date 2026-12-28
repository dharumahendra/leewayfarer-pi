// Orders and their Pi payments. See docs/07-interfaces.md and docs/09-pi-development-guide.md, section 8.
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { extendMembership, type Membership } from "@/core/membership";
import { AccountGoneError } from "./trips";
import { toAccount, trialDays, type User } from "./accounts";
import type { Database } from "./db";
import { orders, payments, users } from "./db/schema";
import { approvePayment, completePayment, fetchPayment, type PiPayment } from "./pi";

type Order = typeof orders.$inferSelect;
export type Product = Order["product"];

/** The payment does not belong to an open order of this user, or differs from it. */
export class PaymentMismatchError extends Error {}

/** Pi does not know this payment. */
export class UnknownPaymentError extends Error {}

function memberPrice(): string {
  const price = process.env.PRICE_MEMBER_PI ?? "10";
  if (!/^\d+(\.\d{1,7})?$/.test(price) || Number(price) <= 0) throw new Error("PRICE_MEMBER_PI is not a valid price");
  return price;
}

/** The price is fixed here, so a changed price in the settings does not touch open orders. */
export async function createOrder(
  db: Database,
  user: User,
  product: Product,
): Promise<{ orderId: string; amount: string }> {
  const amount = memberPrice();
  const [order] = await db.insert(orders).values({ userId: user.id, product, amountPi: amount }).returning();
  if (!order) throw new Error("Order was not stored");
  return { orderId: order.id, amount };
}

/** Test Pi must never pay for anything in Production. Unknown environments accept nothing. */
function expectedNetwork(): string | null {
  if (process.env.APP_ENV === "production") return "Pi Network";
  if (process.env.APP_ENV === "staging") return "Pi Testnet";
  return null;
}

const metadataSchema = z.object({ orderId: z.uuid() });

/** Reads the payment from Pi, never from the phone, and finds the order it pays for. */
async function loadPayment(db: Database, user: User, paymentId: string): Promise<{ payment: PiPayment; order: Order }> {
  const payment = await fetchPayment(paymentId);
  if (!payment) throw new UnknownPaymentError();

  if (payment.user_uid !== user.piUid) throw new PaymentMismatchError("payer");
  if (payment.direction !== "user_to_app") throw new PaymentMismatchError("direction");
  if (payment.network !== expectedNetwork()) throw new PaymentMismatchError("network");
  const metadata = metadataSchema.safeParse(payment.metadata);
  if (!metadata.success) throw new PaymentMismatchError("metadata");
  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.id, metadata.data.orderId), eq(orders.userId, user.id)));
  if (!order) throw new PaymentMismatchError("order");
  if (payment.amount !== Number(order.amountPi)) throw new PaymentMismatchError("amount");
  return { payment, order };
}

function refuseCancelled({ status }: PiPayment): void {
  if (status.cancelled || status.user_cancelled) throw new PaymentMismatchError("cancelled");
}

/** What we keep of the answer from Pi. Without the uid, so nothing in it leads back to a deleted account. */
function toRaw(payment: PiPayment) {
  const { amount, direction, network, metadata, status, transaction } = payment;
  return { amount, direction, network, metadata, status, transaction };
}

async function isPaidBy(db: Database, order: Order, paymentId: string): Promise<boolean> {
  const [bound] = await db.select().from(payments).where(eq(payments.orderId, order.id));
  return bound?.paymentId === paymentId;
}

/** Lets the user pay. Safe to repeat: Pi calls again when it got no answer. */
export async function approveOrder(db: Database, user: User, paymentId: string): Promise<void> {
  const { payment, order } = await loadPayment(db, user, paymentId);
  if (payment.status.developer_completed) return;
  refuseCancelled(payment);

  // One order takes one payment. Otherwise a user could pay twice and get one membership.
  await db
    .insert(payments)
    .values({ paymentId, orderId: order.id, network: payment.network, raw: toRaw(payment) })
    .onConflictDoNothing();
  if (!(await isPaidBy(db, order, paymentId))) throw new PaymentMismatchError("another payment");

  if (!payment.status.developer_approved) await approvePayment(paymentId);
  await db.transaction(async (tx) => {
    // Only forward: a late repeat must not reopen an order that is already completed.
    await tx
      .update(orders)
      .set({ status: "approved" })
      .where(and(eq(orders.id, order.id), eq(orders.status, "created")));
    await tx
      .update(payments)
      .set({ status: "approved", updatedAt: new Date() })
      .where(and(eq(payments.paymentId, paymentId), eq(payments.status, "created")));
  });
}

/** Tells Pi we are done. Returns only when Pi confirms it. */
async function completeAtPi(paymentId: string, txid: string): Promise<PiPayment> {
  try {
    const completed = await completePayment(paymentId, txid);
    if (completed) return completed;
  } catch (error) {
    // Pi may have completed it even though the answer was lost.
    const latest = await fetchPayment(paymentId);
    if (latest?.status.developer_completed) return latest;
    throw error;
  }
  throw new UnknownPaymentError();
}

/** Gives the user what they paid for, once per order, in one transaction with closing the order. */
function grant(
  db: Database,
  userId: string,
  order: Order,
  paid: { payment: PiPayment; paymentId: string; txid: string },
  now: Date,
): Promise<Membership> {
  return db.transaction(async (tx) => {
    // The lock makes two orders of one user wait for each other, so neither 30 days get lost.
    const [owner] = await tx.select().from(users).where(eq(users.id, userId)).for("update");
    if (!owner) throw new AccountGoneError();
    const closed = await tx
      .update(orders)
      .set({ status: "completed", completedAt: now })
      .where(and(eq(orders.id, order.id), ne(orders.status, "completed")))
      .returning({ id: orders.id });
    if (closed.length === 0) return toAccount(owner, now).membership;

    await tx
      .update(payments)
      .set({ status: "completed", txid: paid.txid, raw: toRaw(paid.payment), updatedAt: now })
      .where(eq(payments.paymentId, paid.paymentId));
    const memberUntil = extendMembership(owner, now, trialDays());
    await tx.update(users).set({ memberUntil }).where(eq(users.id, userId));
    return toAccount({ ...owner, memberUntil }, now).membership;
  });
}

/** Completes the payment at Pi, and only then gives the membership. Safe to repeat. */
export async function completeOrder(
  db: Database,
  user: User,
  paymentId: string,
  txid: string,
  now = new Date(),
): Promise<Membership> {
  const loaded = await loadPayment(db, user, paymentId);
  const { order } = loaded;
  if (!(await isPaidBy(db, order, paymentId))) throw new PaymentMismatchError("not approved by us");

  let { payment } = loaded;
  const realTxid = payment.transaction?.txid ?? txid;
  if (!payment.status.developer_completed) {
    refuseCancelled(payment);
    payment = await completeAtPi(paymentId, realTxid);
  }
  return grant(db, user.id, order, { payment, paymentId, txid: realTxid }, now);
}
