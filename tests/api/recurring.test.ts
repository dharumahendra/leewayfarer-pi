import { randomBytes } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/entries/route";
import { DELETE, PATCH } from "@/app/api/recurring/[id]/route";
import { POST } from "@/app/api/recurring/route";
import { addMonths, jakartaMonth } from "@/core/dates";
import type { Recurring, RecurringInput } from "@/entry";
import { openAccount } from "@/server/accounts";
import * as schema from "@/server/db/schema";
import { createSession } from "@/server/session";

const client = new PGlite();
const db = drizzle({ client, schema });
vi.mock("@/server/db", () => ({ getDb: () => db }));

const thisMonth = jakartaMonth(new Date());
const lastMonth = addMonths(thisMonth, -1);
const salary: RecurringInput = { type: "income", amountIdr: 6_500_000, category: "other", note: "gaji" };
const rent: RecurringInput = { type: "expense", amountIdr: 1_500_000, category: "bills", note: "kos" };

const newSession = async (uid = "u-1") => createSession((await openAccount(db, { uid, username: uid })).id);
function request(session: string | null, body?: unknown, query = ""): Request {
  const headers: HeadersInit = session ? { Authorization: `Bearer ${session}` } : {};
  const method = body === undefined ? "GET" : "POST";
  return new Request(`http://localhost/api/recurring${query}`, { method, headers, body: JSON.stringify(body) });
}
const at = (id: string) => ({ params: Promise.resolve({ id }) });
const add = async (session: string, input: RecurringInput): Promise<Recurring> =>
  (await (await POST(request(session, input))).json()).recurring;
const inMonth = async (session: string, month: string): Promise<Recurring[]> =>
  (await (await GET(request(session, undefined, `?month=${month}`))).json()).recurring;
const startedLastMonth = () => db.update(schema.recurring).set({ startMonth: lastMonth });

beforeAll(() => migrate(db, { migrationsFolder: "drizzle" }), 30_000);
afterAll(() => client.close());
beforeEach(async () => {
  vi.stubEnv("SESSION_SECRET", randomBytes(32).toString("base64"));
  vi.stubEnv("DATA_ENCRYPTION_KEY", randomBytes(32).toString("base64"));
  await db.delete(schema.users);
});
afterEach(() => vi.unstubAllEnvs());

describe("recurring items", () => {
  it("count from the month they are added, in every month after it", async () => {
    const session = await newSession();
    const response = await POST(request(session, salary));
    expect(response.status).toBe(201);
    const first = (await response.json()).recurring;
    expect(first).toEqual({ ...salary, id: expect.any(String) });
    const second = await add(session, rent);

    expect(await inMonth(session, thisMonth)).toEqual([first, second]);
    expect(await inMonth(session, addMonths(thisMonth, 5))).toEqual([first, second]);
    expect(await inMonth(session, lastMonth)).toEqual([]);
  });

  it("change in place in the month they started", async () => {
    const session = await newSession();
    const { id } = await add(session, rent);
    const changed = await PATCH(request(session, { ...rent, amountIdr: 1_600_000 }), at(id));
    expect(await changed.json()).toEqual({ recurring: { ...rent, amountIdr: 1_600_000, id } });
    expect(await db.select().from(schema.recurring)).toHaveLength(1);
  });

  it("keep the old amount in earlier months, and their place in the list", async () => {
    const session = await newSession();
    const old = await add(session, salary);
    const kept = await add(session, rent);
    await startedLastMonth();

    const { recurring } = await (await PATCH(request(session, { ...salary, amountIdr: 7_000_000 }), at(old.id))).json();
    expect(await inMonth(session, lastMonth)).toEqual([old, kept]);
    expect(await inMonth(session, thisMonth)).toEqual([{ ...salary, amountIdr: 7_000_000, id: recurring.id }, kept]);
    // The version that ended can no longer be changed.
    expect((await PATCH(request(session, salary), at(old.id))).status).toBe(404);
    expect((await DELETE(request(session), at(old.id))).status).toBe(404);
  });

  it("stay in earlier months after they are deleted", async () => {
    const session = await newSession();
    const old = await add(session, rent);
    await startedLastMonth();
    const fresh = await add(session, salary);
    for (const { id } of [old, fresh]) expect((await DELETE(request(session), at(id))).status).toBe(204);
    expect(await inMonth(session, lastMonth)).toEqual([old]);
    expect(await inMonth(session, thisMonth)).toEqual([]);
    expect(await db.select().from(schema.recurring)).toHaveLength(1);
  });

  it("can be read in every month after the membership ended", async () => {
    const session = await newSession();
    const item = await add(session, rent);
    await startedLastMonth();
    await db.update(schema.users).set({ trialStartedAt: new Date("2026-01-01"), memberUntil: new Date("2026-02-01") });
    expect(await inMonth(session, lastMonth)).toEqual([item]);
  });

  it.each<[string, object]>([
    ["zero", { amountIdr: 0 }],
    ["fraction", { amountIdr: 1.5 }],
    ["too large", { amountIdr: 1_000_000_001 }],
    ["unknown category", { category: "gold" }],
    ["unknown type", { type: "gift" }],
    ["long note", { note: "a".repeat(301) }],
  ])("answer 400 and change nothing: %s", async (_name, change) => {
    const session = await newSession();
    const item = await add(session, rent);
    expect((await POST(request(session, { ...rent, ...change }))).status).toBe(400);
    expect((await PATCH(request(session, { ...rent, ...change }), at(item.id))).status).toBe(400);
    expect(await inMonth(session, thisMonth)).toEqual([item]);
  });

  it("are closed to another user and without a session", async () => {
    const rani = await newSession("u-1");
    const budi = await newSession("u-2");
    const item = await add(rani, rent);
    expect((await PATCH(request(budi, salary), at(item.id))).status).toBe(404);
    expect((await DELETE(request(budi), at(item.id))).status).toBe(404);
    expect((await DELETE(request(budi), at("nonsense"))).status).toBe(404);
    expect(await inMonth(budi, thisMonth)).toEqual([]);
    expect((await POST(request(null, rent))).status).toBe(401);
    expect((await PATCH(request(null, rent), at(item.id))).status).toBe(401);
    expect((await DELETE(request(null), at(item.id))).status).toBe(401);
    expect(await inMonth(rani, thisMonth)).toEqual([item]);
  });

  it("are stored unreadable, and leave with the account", async () => {
    const item = await add(await newSession(), { ...rent, amountIdr: 7_654_321, note: "kos rahasia" });
    const stored = JSON.stringify(await db.select().from(schema.recurring).where(eq(schema.recurring.id, item.id)));
    expect(stored).not.toContain("7654321");
    expect(stored).not.toContain("rahasia");
    await db.delete(schema.users);
    expect(await db.select().from(schema.recurring)).toEqual([]);
  });
});
