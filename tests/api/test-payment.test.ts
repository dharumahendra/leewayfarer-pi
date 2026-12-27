import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/test-payment/route";

const STATUS = {
  developer_approved: false,
  transaction_verified: false,
  developer_completed: false,
  cancelled: false,
  user_cancelled: false,
};
const PAYMENT = {
  identifier: "pay-1",
  user_uid: "u-1",
  amount: 1,
  metadata: { purpose: "t13-payment-proof" },
  direction: "user_to_app",
  network: "Pi Testnet",
  status: STATUS,
  transaction: null as { txid: string } | null,
};
const withStatus = (status: Partial<typeof STATUS>, transaction = PAYMENT.transaction) => ({
  ...PAYMENT,
  transaction,
  status: { ...STATUS, ...status },
});

/** Answers each Pi call in order and records it as "METHOD path body". */
function mockPi(...answers: (object | number)[]) {
  const calls: string[] = [];
  const fetchMock = vi.fn<typeof fetch>(async (url, init) => {
    calls.push(`${init?.method} ${String(url).split("/v2")[1]}${init?.body ? ` ${String(init.body)}` : ""}`);
    const answer = answers.shift();
    if (answer === undefined) throw new Error("Unexpected call to Pi");
    return typeof answer === "number" ? new Response(null, { status: answer }) : Response.json(answer);
  });
  vi.stubGlobal("fetch", fetchMock);
  return { calls, fetchMock };
}

const post = (body: object) =>
  POST(new Request("http://localhost/api/test-payment", { method: "POST", body: JSON.stringify(body) }));
const approve = { action: "approve", paymentId: "pay-1" };
const complete = { action: "complete", paymentId: "pay-1", txid: "tx1" };
const incomplete = { action: "incomplete", paymentId: "pay-1" };

beforeEach(() => {
  vi.stubEnv("APP_ENV", "staging");
  vi.stubEnv("PI_NETWORK_API_KEY", "server-key");
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("POST /api/test-payment", () => {
  it("does not exist outside Staging", async () => {
    vi.stubEnv("APP_ENV", "production");
    const { calls } = mockPi();
    expect((await post(approve)).status).toBe(404);
    expect(calls).toEqual([]);
  });

  it("approves a matching payment with the server key", async () => {
    const { calls, fetchMock } = mockPi(PAYMENT, PAYMENT);
    const response = await post(approve);
    expect(await response.json()).toEqual({ status: "approved" });
    expect(calls).toEqual(["GET /payments/pay-1", "POST /payments/pay-1/approve"]);
    expect(fetchMock.mock.calls[0]?.[1]?.headers).toMatchObject({ Authorization: "Key server-key" });
  });

  it("does not approve twice", async () => {
    const { calls } = mockPi(withStatus({ developer_approved: true }));
    expect((await post(approve)).status).toBe(200);
    expect(calls).toEqual(["GET /payments/pay-1"]);
  });

  it.each([
    ["another amount", { amount: 2 }],
    ["Mainnet", { network: "Pi Network" }],
    ["the wrong direction", { direction: "app_to_user" }],
    ["other metadata", { metadata: { orderId: "x" } }],
    ["no metadata", { metadata: null }],
  ])("refuses a payment with %s", async (_name, change) => {
    const { calls } = mockPi({ ...PAYMENT, ...change });
    expect((await post(approve)).status).toBe(409);
    expect(calls).toHaveLength(1);
  });

  it.each([{ cancelled: true }, { user_cancelled: true }])("refuses to approve when %j", async (status) => {
    const { calls } = mockPi(withStatus(status));
    expect((await post(approve)).status).toBe(409);
    expect(calls).toHaveLength(1);
  });

  it("completes with the txid", async () => {
    const { calls } = mockPi(withStatus({ developer_approved: true }), withStatus({ developer_completed: true }));
    expect(await (await post(complete)).json()).toEqual({ status: "completed" });
    expect(calls[1]).toBe('POST /payments/pay-1/complete {"txid":"tx1"}');
  });

  it("is safe to complete again", async () => {
    const { calls } = mockPi(withStatus({ developer_completed: true }));
    expect(await (await post(complete)).json()).toEqual({ status: "completed" });
    expect(calls).toHaveLength(1);
  });

  it("counts as completed when Pi errors but already completed it", async () => {
    mockPi(withStatus({ developer_approved: true }), 400, withStatus({ developer_completed: true }));
    expect((await post(complete)).status).toBe(200);
  });

  it.each([400, 404, 500])("does not claim success when Pi answers %i to complete", async (status) => {
    mockPi(withStatus({ developer_approved: true }), status, withStatus({ developer_approved: true }));
    expect((await post(complete)).status).toBe(502);
  });

  it("finishes an incomplete payment that has a transaction", async () => {
    const { calls } = mockPi(withStatus({ developer_approved: true }, { txid: "tx9" }), PAYMENT);
    expect(await (await post(incomplete)).json()).toEqual({ status: "completed" });
    expect(calls[1]).toBe('POST /payments/pay-1/complete {"txid":"tx9"}');
  });

  it("cancels an incomplete payment without a transaction", async () => {
    const { calls } = mockPi(PAYMENT, PAYMENT);
    expect(await (await post(incomplete)).json()).toEqual({ status: "cancelled" });
    expect(calls[1]).toBe("POST /payments/pay-1/cancel");
  });

  it("answers 404 for a payment Pi does not know", async () => {
    mockPi(404);
    expect((await post(approve)).status).toBe(404);
  });

  it("answers 502 without a server key and never logs a key", async () => {
    vi.stubEnv("PI_NETWORK_API_KEY", "");
    const { calls } = mockPi();
    expect((await post(approve)).status).toBe(502);
    expect(calls).toEqual([]);

    vi.stubEnv("PI_NETWORK_API_KEY", "server-key");
    mockPi(401);
    expect((await post(approve)).status).toBe(502);
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("server-key");
  });

  it.each([{}, { action: "refund", paymentId: "pay-1" }, { action: "approve", paymentId: "../me" }, { action: "complete", paymentId: "pay-1" }])(
    "answers 400 for %j",
    async (body) => {
      const { calls } = mockPi();
      expect((await post(body)).status).toBe(400);
      expect(calls).toEqual([]);
    },
  );
});
