import { randomBytes, randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as signInRoute } from "@/app/api/auth/pi/route";
import { GET as historyRoute, POST as orderRoute } from "@/app/api/orders/route";
import { POST as approveRoute } from "@/app/api/payments/approve/route";
import { POST as cancelRoute } from "@/app/api/payments/cancel/route";
import { POST as completeRoute } from "@/app/api/payments/complete/route";
import { POST as incompleteRoute } from "@/app/api/payments/incomplete/route";
import { DAY_MS } from "@/core/dates";
import { deleteAccount, openAccount } from "@/server/accounts";
import * as schema from "@/server/db/schema";
import { createSession } from "@/server/session";

const client = new PGlite();
const db = drizzle({ client, schema });
vi.mock("@/server/db", () => ({ getDb: () => db }));

type Step = "approve" | "complete" | "cancel";

/** Behaves like Pi: it remembers each payment, and a step changes it. */
class FakePi {
  calls: string[] = [];
  /** The next calls of a step fail. "lost" means that Pi did the work, but the answer never arrived. */
  failures: Record<Step, ("error" | "lost")[]> = { approve: [], complete: [], cancel: [] };
  private payments = new Map<string, ReturnType<typeof newPayment>>();

  add(id: string, change: Partial<ReturnType<typeof newPayment>>) {
    const payment = { ...newPayment(id), ...change };
    this.payments.set(id, payment);
    return payment;
  }

  fetch: typeof fetch = async (url, init) => {
    if (String(url).endsWith("/v2/me")) return Response.json({ uid: "uid-rani", username: "rani" });
    const [, id, step] = /\/v2\/payments\/([^/]+)(?:\/(\w+))?$/.exec(String(url)) ?? [];
    this.calls.push(step ?? "read");
    const payment = this.payments.get(id ?? "");
    if (!payment) return new Response(null, { status: 404 });
    if (step === "approve" || step === "complete" || step === "cancel") {
      const failure = this.failures[step].shift();
      if (failure === "error") return new Response(null, { status: 500 });
      if (step === "approve") payment.status.developer_approved = true;
      else if (step === "cancel") payment.status.cancelled = true;
      else {
        payment.status.developer_completed = true;
        payment.transaction = { txid: JSON.parse(String(init?.body)).txid };
      }
      if (failure === "lost") throw new TypeError("fetch failed");
    }
    return Response.json(payment);
  };
}

function newPayment(identifier: string) {
  return {
    identifier,
    user_uid: "uid-rani",
    amount: 10,
    metadata: {} as unknown,
    direction: "user_to_app",
    network: "Pi Testnet",
    status: {
      developer_approved: false,
      transaction_verified: false,
      developer_completed: false,
      cancelled: false,
      user_cancelled: false,
    },
    transaction: null as { txid: string } | null,
  };
}

let pi: FakePi;
let session: string;

async function signUp(uid: string) {
  const user = await openAccount(db, { uid, username: uid });
  return { user, session: await createSession(user.id) };
}

function call(route: (request: Request) => Promise<Response>, body: unknown, as: string | null = session) {
  const headers: HeadersInit = as ? { Authorization: `Bearer ${as}` } : {};
  return route(new Request("http://localhost/api", { method: "POST", headers, body: JSON.stringify(body) }));
}
const order = async (as = session): Promise<{ orderId: string; amount: string }> =>
  (await call(orderRoute, { product: "member_30d" }, as)).json();
const approve = (paymentId = "pay-1", as = session) => call(approveRoute, { paymentId }, as);
const complete = (paymentId = "pay-1", as = session) => call(completeRoute, { paymentId, txid: "tx1" }, as);

/** An order with a payment that the user started in the Pi window. */
async function startPayment(paymentId = "pay-1", change: Partial<ReturnType<typeof newPayment>> = {}) {
  const { orderId } = await order();
  pi.add(paymentId, { metadata: { orderId }, ...change });
  return orderId;
}

const rani = async () => (await db.select().from(schema.users)).find((user) => user.piUid === "uid-rani")!;
const statuses = async () => ({
  orders: (await db.select().from(schema.orders)).map((row) => row.status),
  payments: (await db.select().from(schema.payments)).map((row) => row.status),
});
/** Full days of membership left, rounded, because the clock runs during the test. */
const memberDays = async () => {
  const { memberUntil } = await rani();
  return memberUntil && Math.round((memberUntil.getTime() - Date.now()) / DAY_MS);
};

beforeAll(() => migrate(db, { migrationsFolder: "drizzle" }), 30_000);
afterAll(() => client.close());
beforeEach(async () => {
  vi.stubEnv("SESSION_SECRET", randomBytes(32).toString("base64"));
  vi.stubEnv("APP_ENV", "staging");
  vi.stubEnv("PAYMENTS_ENABLED", "true");
  vi.stubEnv("PRICE_MEMBER_PI", "10");
  vi.stubEnv("TRIAL_DAYS", "7");
  vi.stubEnv("PI_NETWORK_API_KEY", "server-key");
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  await db.delete(schema.payments);
  await db.delete(schema.rateLimits);
  await db.delete(schema.orders);
  await db.delete(schema.users);
  pi = new FakePi();
  vi.stubGlobal("fetch", pi.fetch);
  ({ session } = await signUp("uid-rani"));
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("POST /api/orders", () => {
  it("takes the price from the server, not from the phone", async () => {
    vi.stubEnv("PRICE_MEMBER_PI", "12.5");
    const response = await call(orderRoute, { product: "member_30d", amount: "0.01" });
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ orderId: expect.any(String), amount: "12.5" });
    expect(await db.select().from(schema.orders)).toMatchObject([
      { userId: (await rani()).id, product: "member_30d", amountPi: "12.5", status: "created", completedAt: null },
    ]);
  });

  it.each(["", "0", "-1", "ten"])("creates nothing with the price %j in the settings", async (price) => {
    vi.stubEnv("PRICE_MEMBER_PI", price);
    await expect(call(orderRoute, { product: "member_30d" })).rejects.toThrow("PRICE_MEMBER_PI");
    expect(await db.select().from(schema.orders)).toEqual([]);
  });

  it.each([null, {}, { product: "group_join" }, { product: "free" }])("answers 400 for %j", async (body) => {
    expect((await call(orderRoute, body)).status).toBe(400);
  });

  it("refuses new orders while payments are closed, but finishes the ones that started", async () => {
    await startPayment();
    vi.stubEnv("PAYMENTS_ENABLED", "false");
    const response = await call(orderRoute, { product: "member_30d" });
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ error: { code: "PAYMENTS_CLOSED" } });
    expect((await approve()).status).toBe(204);
    expect((await complete()).status).toBe(200);
  });
});

describe("paying", () => {
  it("gives 30 days after Pi completed the payment, and nothing before", async () => {
    await startPayment();
    expect((await approve()).status).toBe(204);
    expect(await statuses()).toEqual({ orders: ["approved"], payments: ["approved"] });
    expect(await memberDays()).toBeNull();

    const response = await complete();
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ membership: { status: "active" } });
    expect(await memberDays()).toBe(30);
    expect(await statuses()).toEqual({ orders: ["completed"], payments: ["completed"] });
    expect((await db.select().from(schema.payments))[0]).toMatchObject({ txid: "tx1", network: "Pi Testnet" });
    expect(pi.calls).toEqual(["read", "approve", "read", "complete"]);
  });

  it("gives 30 days once when Pi repeats the calls, also at the same time", async () => {
    await startPayment();
    const approvals = await Promise.all([approve(), approve(), approve()]);
    expect(approvals.map((response) => response.status)).toEqual([204, 204, 204]);
    const answers = await Promise.all([complete(), complete(), complete()]);
    expect(answers.map((response) => response.status)).toEqual([200, 200, 200]);
    expect((await complete()).status).toBe(200);
    expect(await memberDays()).toBe(30);
  });

  it("does not reopen a completed order when an approval comes late", async () => {
    await startPayment();
    await approve();
    await complete();
    expect((await approve()).status).toBe(204);
    expect(await statuses()).toEqual({ orders: ["completed"], payments: ["completed"] });
  });

  it("adds a second payment after the first, and starts after a running trial", async () => {
    await db.update(schema.users).set({ trialStartedAt: new Date() });
    for (const id of ["pay-1", "pay-2"]) {
      await startPayment(id);
      await approve(id);
      await complete(id);
    }
    expect(await memberDays()).toBe(7 + 30 + 30);
  });

  it("keeps the price of the order when the settings change in between", async () => {
    await startPayment();
    vi.stubEnv("PRICE_MEMBER_PI", "20");
    expect((await approve()).status).toBe(204);
  });
});

describe("refusing", () => {
  it.each([
    ["a changed amount", { amount: 0.01 }],
    ["another payer", { user_uid: "uid-budi" }],
    ["the wrong direction", { direction: "app_to_user" }],
    ["Mainnet on Staging", { network: "Pi Network" }],
    ["no metadata", { metadata: null }],
    ["an unknown order", { metadata: { orderId: randomUUID() } }],
    ["the test payment of T-13", { metadata: { purpose: "t13-payment-proof" } }],
  ])("refuses %s, without approving or completing at Pi", async (_name, change) => {
    await startPayment("pay-1", change);
    expect((await approve()).status).toBe(409);
    expect((await complete()).status).toBe(409);
    expect(pi.calls).toEqual(["read", "read"]);
    expect(await memberDays()).toBeNull();
  });

  it("refuses Test Pi in Production, and everything in an unknown environment", async () => {
    await startPayment();
    for (const environment of ["production", ""]) {
      vi.stubEnv("APP_ENV", environment);
      expect((await approve()).status).toBe(409);
    }
    vi.stubEnv("APP_ENV", "production");
    await startPayment("pay-2", { network: "Pi Network" });
    expect((await approve("pay-2")).status).toBe(204);
  });

  it("refuses to use the order or the payment of someone else", async () => {
    const budi = await signUp("uid-budi");
    const orderId = await startPayment();
    expect((await approve("pay-1", budi.session)).status).toBe(409);
    pi.add("pay-2", { user_uid: "uid-budi", metadata: { orderId } });
    expect((await approve("pay-2", budi.session)).status).toBe(409);
    expect(pi.calls).not.toContain("approve");
  });

  it("takes one payment per order", async () => {
    const orderId = await startPayment();
    await approve();
    pi.add("pay-2", { metadata: { orderId } });
    expect((await approve("pay-2")).status).toBe(409);
    expect((await complete("pay-2")).status).toBe(409);
    expect((await complete()).status).toBe(200);
  });

  it.each(["cancelled", "user_cancelled"] as const)("refuses a payment that is %s", async (flag) => {
    await startPayment();
    await approve();
    const { status } = newPayment("pay-1");
    const [row] = await db.select().from(schema.orders);
    pi.add("pay-1", { metadata: { orderId: row!.id }, status: { ...status, developer_approved: true, [flag]: true } });
    expect((await approve()).status).toBe(409);
    expect((await complete()).status).toBe(409);
    expect(await memberDays()).toBeNull();
  });

  it("gives nothing for a payment that we never approved", async () => {
    await startPayment();
    expect((await complete()).status).toBe(409);
    expect(pi.calls).toEqual(["read"]);
  });

  it("answers 404 for an unknown payment, 401 without a session, and 400 for a broken id", async () => {
    expect((await approve("nope")).status).toBe(404);
    expect((await call(approveRoute, { paymentId: "pay-1" }, null)).status).toBe(401);
    expect((await call(completeRoute, { paymentId: "pay-1", txid: "tx1" }, null)).status).toBe(401);
    expect((await call(orderRoute, { product: "member_30d" }, null)).status).toBe(401);
    pi.calls = [];
    for (const paymentId of ["../me", "", undefined]) expect((await call(approveRoute, { paymentId })).status).toBe(400);
    expect((await call(completeRoute, { paymentId: "pay-1" })).status).toBe(400);
    expect(pi.calls).toEqual([]);
  });
});

describe("when Pi fails", () => {
  it("gives nothing after an error, and works on the next try", async () => {
    await startPayment();
    pi.failures = { approve: ["error"], complete: ["error"], cancel: [] };
    expect((await approve()).status).toBe(502);
    expect((await approve()).status).toBe(204);
    expect((await complete()).status).toBe(502);
    expect(await memberDays()).toBeNull();
    expect(await statuses()).toEqual({ orders: ["approved"], payments: ["approved"] });
    expect((await complete()).status).toBe(200);
    expect(await memberDays()).toBe(30);
  });

  it("gives 30 days once when Pi did the work but its answer was lost", async () => {
    await startPayment();
    pi.failures = { approve: ["lost"], complete: ["lost"], cancel: [] };
    expect((await approve()).status).toBe(502);
    expect((await approve()).status).toBe(204);
    expect((await complete()).status).toBe(200);
    expect((await complete()).status).toBe(200);
    expect(await memberDays()).toBe(30);
  });

  it("never writes the key or the uid to the log", async () => {
    await startPayment("pay-1", { amount: 1 });
    await approve();
    vi.stubGlobal("fetch", async () => new Response(null, { status: 401 }));
    expect((await approve()).status).toBe(502);
    const log = JSON.stringify([vi.mocked(console.error).mock.calls, vi.mocked(console.warn).mock.calls]);
    expect(log).toContain("pay-1");
    for (const secret of ["server-key", "uid-rani"]) expect(log).not.toContain(secret);
  });
});

describe("GET /api/orders", () => {
  const history = async (as = session) =>
    (await historyRoute(new Request("http://localhost/api/orders", { headers: { Authorization: `Bearer ${as}` } }))).json();
  const daysAway = (iso: string) => Math.round((Date.parse(iso) - Date.now()) / DAY_MS);

  it("lists completed payments only, newest first, and says when the next one would end", async () => {
    expect(await history()).toMatchObject({ membership: { status: "none" }, pending: false, orders: [] });
    for (const id of ["pay-1", "pay-2"]) {
      vi.stubEnv("PRICE_MEMBER_PI", id === "pay-1" ? "10" : "2.5");
      await startPayment(id, { amount: id === "pay-1" ? 10 : 2.5 });
      await approve(id);
      await complete(id);
    }
    await startPayment("pay-3", { amount: 2.5 });
    await approve("pay-3");
    const answer = await history();
    expect(answer).toMatchObject({ membership: { status: "active" }, pending: false });
    expect(answer.orders.map((row: { amount: string }) => row.amount)).toEqual(["2.5", "10"]);
    expect(Object.keys(answer.orders[0]).sort()).toEqual(["amount", "id", "paidAt", "product"]);
    expect(daysAway(answer.nextUntil)).toBe(90);
    const budi = await signUp("uid-budi");
    expect(await history(budi.session)).toMatchObject({ membership: { status: "none" }, orders: [] });
  });

  it("warns against paying again while Pi cannot be asked, then records the payment", async () => {
    const orderId = await startPayment();
    await approve();
    pi.add("pay-1", { metadata: { orderId }, transaction: { txid: "tx9" } });
    pi.failures.complete = ["error"];
    expect(await history()).toMatchObject({ pending: true, orders: [] });
    expect(await history()).toMatchObject({ pending: false, membership: { status: "active" }, orders: [{ amount: "10" }] });
  });
});

describe("a payment that we missed", () => {
  const signIn = () => call(signInRoute, { accessToken: "token" }, null);
  const paid = { ...newPayment("pay-1").status, developer_approved: true, transaction_verified: true };
  /** Approved by us. Then the user paid, and we never heard of it. */
  async function missed(status: Partial<typeof paid>, transaction: { txid: string } | null = { txid: "tx9" }) {
    const orderId = await startPayment();
    await approve();
    pi.add("pay-1", { metadata: { orderId }, status: { ...paid, ...status }, transaction });
    pi.calls = [];
  }

  it("is recorded at the next sign-in when Pi already completed it, once", async () => {
    await missed({ developer_completed: true });
    const response = await signIn();
    expect(await response.json()).toMatchObject({ membership: { status: "active" } });
    expect(await memberDays()).toBe(30);
    expect(await statuses()).toEqual({ orders: ["completed"], payments: ["completed"] });
    expect((await db.select().from(schema.payments))[0]).toMatchObject({ txid: "tx9" });
    await signIn();
    expect(await memberDays()).toBe(30);
    expect(pi.calls).toEqual(["read"]);
  });

  it("is completed at the next sign-in when the user paid and the connection broke", async () => {
    await missed({});
    await Promise.all([signIn(), signIn()]);
    expect(await memberDays()).toBe(30);
  });

  it("gives nothing while the user has not paid, or after cancelling", async () => {
    await missed({}, null);
    await signIn();
    expect(await statuses()).toEqual({ orders: ["approved"], payments: ["approved"] });
    const [row] = await db.select().from(schema.orders);
    pi.add("pay-1", { metadata: { orderId: row!.id }, status: { ...paid, user_cancelled: true } });
    await signIn();
    expect(await statuses()).toEqual({ orders: ["cancelled"], payments: ["cancelled"] });
    expect(await memberDays()).toBeNull();
  });

  it("does not stop the sign-in when Pi fails, and works at the next one", async () => {
    await missed({});
    pi.failures.complete = ["error"];
    const response = await signIn();
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ membership: { status: "none" } });
    await signIn();
    expect(await memberDays()).toBe(30);
  });
});

describe.each([
  ["cancel", cancelRoute],
  ["incomplete", incompleteRoute],
])("POST /api/payments/%s", (_name, route) => {
  const close = (paymentId = "pay-1", as: string | null = session) => call(route, { paymentId }, as);

  it("cancels at Pi when the user did not pay, and lets them pay again", async () => {
    await startPayment();
    await approve();
    pi.calls = [];
    expect((await close()).status).toBe(204);
    expect((await close()).status).toBe(204);
    expect(pi.calls).toEqual(["read", "cancel", "read"]);
    expect(await statuses()).toEqual({ orders: ["cancelled"], payments: ["cancelled"] });
    expect(await memberDays()).toBeNull();

    await startPayment("pay-2");
    expect((await approve("pay-2")).status).toBe(204);
    expect((await complete("pay-2")).status).toBe(200);
    expect(await memberDays()).toBe(30);
  });

  it("completes instead when the user did pay, and gives 30 days once", async () => {
    const orderId = await startPayment();
    await approve();
    pi.add("pay-1", { metadata: { orderId }, transaction: { txid: "tx9" } });
    pi.calls = [];
    const answers = await Promise.all([close(), close()]);
    expect(answers.map((response) => response.status)).toEqual([204, 204]);
    expect(pi.calls).not.toContain("cancel");
    expect(await memberDays()).toBe(30);
    await complete();
    expect(await memberDays()).toBe(30);
  });

  it("closes an order that was never approved, which can then not be approved", async () => {
    const orderId = await startPayment();
    expect((await close()).status).toBe(204);
    expect(await statuses()).toEqual({ orders: ["cancelled"], payments: [] });
    pi.add("pay-2", { metadata: { orderId } });
    expect((await approve("pay-2")).status).toBe(409);
  });

  it("leaves an order alone that another payment belongs to", async () => {
    const orderId = await startPayment();
    await approve();
    pi.add("pay-2", { metadata: { orderId } });
    expect((await close("pay-2")).status).toBe(204);
    expect(await statuses()).toEqual({ orders: ["approved"], payments: ["approved"] });
    expect((await complete()).status).toBe(200);
  });

  it("cancels an open payment that has no order, so it cannot block the user", async () => {
    pi.add("old", { metadata: { purpose: "t13-payment-proof" }, amount: 1 });
    expect((await close("old")).status).toBe(204);
    expect(pi.calls).toEqual(["read", "cancel"]);
  });

  it("refuses the payment of someone else, and a missing session", async () => {
    await startPayment();
    const budi = await signUp("uid-budi");
    expect((await close("pay-1", budi.session)).status).toBe(409);
    expect((await close("pay-1", null)).status).toBe(401);
    expect((await close("nope")).status).toBe(404);
    expect(pi.calls).not.toContain("cancel");
  });

  it("changes nothing when Pi fails, and accepts a cancellation whose answer was lost", async () => {
    await startPayment();
    await approve();
    pi.failures.cancel = ["error", "lost"];
    expect((await close()).status).toBe(502);
    expect(await statuses()).toEqual({ orders: ["approved"], payments: ["approved"] });
    expect((await close()).status).toBe(204);
    expect(await statuses()).toEqual({ orders: ["cancelled"], payments: ["cancelled"] });
  });

  it("gives the membership to the new account when the old one was deleted while paying", async () => {
    const orderId = await startPayment();
    await approve();
    pi.add("pay-1", { metadata: { orderId }, transaction: { txid: "tx9" } });
    await deleteAccount(db, await rani());
    const budi = await signUp("uid-budi");
    expect((await close("pay-1", budi.session)).status).toBe(409);
    const again = await signUp("uid-rani");
    expect((await close("pay-1", again.session)).status).toBe(204);
    expect(await memberDays()).toBe(30);
  });

  it("does not give a deleted membership back", async () => {
    await startPayment();
    await approve();
    await complete();
    await deleteAccount(db, await rani());
    const again = await signUp("uid-rani");
    expect((await close("pay-1", again.session)).status).toBe(409);
    expect(await memberDays()).toBeNull();
  });
});

it("keeps the payment after the account is deleted, without anything that leads to the user", async () => {
  await startPayment();
  await approve();
  await complete();
  const user = await rani();
  await deleteAccount(db, user);
  const left = { orders: await db.select().from(schema.orders), payments: await db.select().from(schema.payments) };
  expect(left).toMatchObject({ orders: [{ userId: null, status: "completed" }], payments: [{ txid: "tx1" }] });
  for (const trace of [user.id, "uid-rani"]) expect(JSON.stringify(left)).not.toContain(trace);
});
