// Orders and their Pi payments. See docs/07-interfaces.md and docs/09-pi-development-guide.md, section 8.
import { and, desc, eq, inArray, isNull, ne } from "drizzle-orm";
import { z } from "zod";
import { extendMembership, type Membership } from "@/core/membership";
import type { MemberOffer, PaidOrder } from "@/order";
import { AccountGoneError } from "./trips";
import { toAccount, trialDays, type User } from "./accounts";
import type { Database } from "./db";
import { orders, payments, users } from "./db/schema";
import { approvePayment, cancelPayment, completePayment, fetchPayment, type PiPayment } from "./pi";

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

/** What anyone may see before signing in. */
export function memberOffer(): MemberOffer {
  return {
    amount: memberPrice(),
    open: process.env.PAYMENTS_ENABLED === "true",
    testPi: process.env.APP_ENV === "staging",
  };
}

/** Completed payments, newest first. */
export async function listPaidOrders(db: Database, user: User): Promise<PaidOrder[]> {
  const rows = await db
    .select()
    .from(orders)
    .where(and(eq(orders.userId, user.id), eq(orders.status, "completed")))
    .orderBy(desc(orders.completedAt));
  return rows.map(({ id, product, amountPi, completedAt }) => ({
    id,
    product,
    amount: amountPi,
    paidAt: completedAt!.toISOString(),
  }));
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

/** Asks Pi, never the phone. */
async function readPayment(user: User, paymentId: string): Promise<PiPayment> {
  const payment = await fetchPayment(paymentId);
  if (!payment) throw new UnknownPaymentError();
  if (payment.user_uid !== user.piUid) throw new PaymentMismatchError("payer");
  if (payment.direction !== "user_to_app") throw new PaymentMismatchError("direction");
  return payment;
}

/** The order that a payment of this user names, or null when it is not theirs. */
async function findOrder(db: Database, user: User, payment: PiPayment): Promise<Order | null> {
  const metadata = metadataSchema.safeParse(payment.metadata);
  if (!metadata.success) return null;
  const [order] = await db.select().from(orders).where(eq(orders.id, metadata.data.orderId));
  if (!order) return null;
  if (order.userId === user.id) return order;

  // The account was deleted while this payment was open, and the same Pi user made a new one.
  if (order.userId !== null || order.status === "completed") return null;
  if (!(await isPaidBy(db, order, payment.identifier))) return null;
  const [adopted] = await db
    .update(orders)
    .set({ userId: user.id })
    .where(and(eq(orders.id, order.id), isNull(orders.userId)))
    .returning();
  return adopted ?? null;
}

async function matchOrder(db: Database, user: User, payment: PiPayment): Promise<Order> {
  if (payment.network !== expectedNetwork()) throw new PaymentMismatchError("network");
  const order = await findOrder(db, user, payment);
  if (!order) throw new PaymentMismatchError("order");
  if (payment.amount !== Number(order.amountPi)) throw new PaymentMismatchError("amount");
  return order;
}

const isCancelled = ({ status }: PiPayment) => status.cancelled || status.user_cancelled;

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
  const payment = await readPayment(user, paymentId);
  const order = await matchOrder(db, user, payment);
  if (payment.status.developer_completed) return;
  if (isCancelled(payment) || order.status === "cancelled") throw new PaymentMismatchError("cancelled");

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

/** Runs a step at Pi. Returns only when Pi confirms it, also when it did the work but its answer was lost. */
async function confirmAtPi(
  paymentId: string,
  step: () => Promise<PiPayment | null>,
  isDone: (payment: PiPayment) => boolean,
): Promise<PiPayment> {
  try {
    const answer = await step();
    if (answer) return answer;
  } catch (error) {
    const latest = await fetchPayment(paymentId);
    if (latest && isDone(latest)) return latest;
    throw error;
  }
  throw new UnknownPaymentError();
}

const completeAtPi = (paymentId: string, txid: string) =>
  confirmAtPi(
    paymentId,
    () => completePayment(paymentId, txid),
    (payment) => payment.status.developer_completed,
  );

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

/** Closes the order of a cancelled payment. A completed order stays, and so does one with another payment. */
async function markCancelled(db: Database, order: Order, payment: PiPayment): Promise<void> {
  await db.transaction(async (tx) => {
    const [bound] = await tx.select().from(payments).where(eq(payments.orderId, order.id));
    if (bound && bound.paymentId !== payment.identifier) return;
    const closed = await tx
      .update(orders)
      .set({ status: "cancelled" })
      .where(and(eq(orders.id, order.id), ne(orders.status, "completed")))
      .returning({ id: orders.id });
    if (closed.length === 0) return;
    await tx
      .update(payments)
      .set({ status: "cancelled", raw: toRaw(payment), updatedAt: new Date() })
      .where(eq(payments.orderId, order.id));
  });
}

/** Completes a payment when the user paid. Safe to repeat. */
async function finishPaid(db: Database, user: User, payment: PiPayment, txid: string, now: Date): Promise<Membership> {
  const order = await matchOrder(db, user, payment);
  const paymentId = payment.identifier;
  if (!(await isPaidBy(db, order, paymentId))) throw new PaymentMismatchError("not approved by us");
  const done = payment.status.developer_completed;
  if (!done && isCancelled(payment)) throw new PaymentMismatchError("cancelled");
  const completed = done ? payment : await completeAtPi(paymentId, txid);
  return grant(db, user.id, order, { payment: completed, paymentId, txid }, now);
}

/**
 * Ends a payment that did not run to its end: completes it when the user paid, and cancels it when not.
 * An open payment keeps the user from paying again, so one without an order of ours is cancelled as well.
 */
export async function closePayment(db: Database, user: User, paymentId: string): Promise<void> {
  const payment = await readPayment(user, paymentId);
  if (payment.transaction) {
    await finishPaid(db, user, payment, payment.transaction.txid, new Date());
    return;
  }
  const cancelled = isCancelled(payment)
    ? payment
    : await confirmAtPi(paymentId, () => cancelPayment(paymentId), isCancelled);
  const order = await findOrder(db, user, payment);
  if (order) await markCancelled(db, order, cancelled);
}

/** Looks at one payment that we have not seen the end of. Leaves it open while the user may still pay. */
async function checkPayment(db: Database, user: User, paymentId: string): Promise<void> {
  const payment = await readPayment(user, paymentId);
  if (payment.transaction) {
    await finishPaid(db, user, payment, payment.transaction.txid, new Date());
  } else if (isCancelled(payment)) {
    const order = await findOrder(db, user, payment);
    if (order) await markCancelled(db, order, payment);
  }
}

const MAX_CHECKS = 5;

/**
 * Asks Pi about payments that we never saw the end of. Pi does not report a payment again once it is
 * completed there, so without this a user could pay and get nothing when our own database failed.
 * Never throws: a failed check must not stop the sign-in, and runs again at the next one.
 * `pending` says that a payment could not be checked, so the user must not pay again yet.
 */
export async function recordMissedPayments(db: Database, user: User): Promise<{ user: User; pending: boolean }> {
  try {
    const open = await db
      .select({ paymentId: payments.paymentId })
      .from(payments)
      .innerJoin(orders, eq(payments.orderId, orders.id))
      .where(and(eq(orders.userId, user.id), inArray(orders.status, ["created", "approved"])))
      .orderBy(desc(payments.updatedAt))
      .limit(MAX_CHECKS);
    if (open.length === 0) return { user, pending: false };
    const unknown = await Promise.all(
      open.map(({ paymentId }) =>
        checkPayment(db, user, paymentId).then(
          () => false,
          (error: unknown) => {
            console.error(`Payment ${paymentId} is still open: ${error instanceof Error ? error.message : "unknown"}`);
            // A payment that Pi refuses to match stays that way, so it must not block the user forever.
            return !(error instanceof PaymentMismatchError || error instanceof UnknownPaymentError);
          },
        ),
      ),
    );
    const [latest] = await db.select().from(users).where(eq(users.id, user.id));
    return { user: latest ?? user, pending: unknown.includes(true) };
  } catch (error) {
    console.error(`Open payments were not checked: ${error instanceof Error ? error.name : "unknown"}`);
    return { user, pending: true };
  }
}

/** Completes the payment at Pi, and only then gives the membership. Safe to repeat. */
export async function completeOrder(
  db: Database,
  user: User,
  paymentId: string,
  txid: string,
  now = new Date(),
): Promise<Membership> {
  const payment = await readPayment(user, paymentId);
  return finishPaid(db, user, payment, payment.transaction?.txid ?? txid, now);
}
