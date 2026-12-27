import { randomBytes } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { DELETE, PATCH } from "@/app/api/entries/[id]/route";
import { GET, POST } from "@/app/api/entries/route";
import { addDays, jakartaDate } from "@/core/dates";
import type { Entry, EntryInput } from "@/entry";
import { openAccount } from "@/server/accounts";
import * as schema from "@/server/db/schema";
import { createSession } from "@/server/session";

const client = new PGlite();
const db = drizzle({ client, schema });
vi.mock("@/server/db", () => ({ getDb: () => db }));

const today = jakartaDate(new Date());
const coffee: EntryInput = { type: "expense", amountIdr: 20_000, category: "food", note: "kopi", date: today };
const lunch: EntryInput = { ...coffee, amountIdr: 35_000, note: "makan" };

const newSession = async (uid = "u-1") => createSession((await openAccount(db, { uid, username: uid })).id);
function request(session: string | null, body?: unknown, query = ""): Request {
  const headers: HeadersInit = session ? { Authorization: `Bearer ${session}` } : {};
  const method = body === undefined ? "GET" : "POST";
  return new Request(`http://localhost/api/entries${query}`, { method, headers, body: JSON.stringify(body) });
}
const at = (id: string) => ({ params: Promise.resolve({ id }) });
async function add(session: string, ...items: EntryInput[]): Promise<Entry[]> {
  return (await (await POST(request(session, { items }))).json()).entries;
}
async function list(session: string, query = ""): Promise<Entry[]> {
  return (await (await GET(request(session, undefined, query))).json()).entries;
}

beforeAll(() => migrate(db, { migrationsFolder: "drizzle" }), 30_000);
afterAll(() => client.close());
beforeEach(async () => {
  vi.stubEnv("SESSION_SECRET", randomBytes(32).toString("base64"));
  vi.stubEnv("DATA_ENCRYPTION_KEY", randomBytes(32).toString("base64"));
  await db.delete(schema.users);
});
afterEach(() => vi.unstubAllEnvs());

describe("entries", () => {
  it("stores one sentence as separate entries, newest first in the list", async () => {
    const session = await newSession();
    const response = await POST(request(session, { items: [coffee, lunch] }));
    expect(response.status).toBe(201);
    const { entries } = await response.json();
    expect(entries).toEqual([
      { ...coffee, id: expect.any(String) },
      { ...lunch, id: expect.any(String) },
    ]);
    expect(await list(session)).toEqual([entries[1], entries[0]]);
  });

  it("changes and deletes one entry", async () => {
    const session = await newSession();
    const [first, second] = await add(session, coffee, lunch);
    const salary: EntryInput = { type: "income", amountIdr: 5_000_000, category: "other", note: "gaji", date: today };
    const changed = await PATCH(request(session, salary), at(first!.id));
    expect(await changed.json()).toEqual({ entry: { ...salary, id: first!.id } });
    expect((await DELETE(request(session), at(second!.id))).status).toBe(204);
    expect(await list(session)).toEqual([{ ...salary, id: first!.id }]);
    expect((await DELETE(request(session), at(second!.id))).status).toBe(404);
  });

  it("lists one whole month", async () => {
    const session = await newSession();
    const on = (date: string) => ({ ...coffee, date });
    await add(session, on("2026-10-31"), on("2026-11-01"), on("2026-11-30"), on("2026-12-01"));
    expect((await list(session, "?month=2026-11")).map((entry) => entry.date)).toEqual(["2026-11-30", "2026-11-01"]);
    expect(await list(session, "?month=2026-09")).toEqual([]);
  });

  it.each(["2026-13", "2026-1", "nonsense", ""])("answers 400 for the month %j", async (month) => {
    expect((await GET(request(await newSession(), undefined, `?month=${month}`))).status).toBe(400);
  });

  it.each<[string, object]>([
    ["zero", { amountIdr: 0 }],
    ["fraction", { amountIdr: 1.5 }],
    ["too large", { amountIdr: 1_000_000_001 }],
    ["tomorrow", { date: addDays(today, 1) }],
    ["impossible date", { date: "2026-02-30" }],
    ["unknown category", { category: "gold" }],
    ["unknown type", { type: "gift" }],
    ["long note", { note: "a".repeat(301) }],
  ])("stores nothing when one item is wrong: %s", async (_name, change) => {
    const session = await newSession();
    expect((await POST(request(session, { items: [coffee, { ...coffee, ...change }] }))).status).toBe(400);
    expect(await list(session)).toEqual([]);
    const [entry] = await add(session, coffee);
    expect((await PATCH(request(session, { ...coffee, ...change }), at(entry!.id))).status).toBe(400);
    expect(await list(session)).toEqual([entry]);
  });

  it("answers 400 for an empty list", async () => {
    expect((await POST(request(await newSession(), { items: [] }))).status).toBe(400);
  });

  it("keeps entries of one user away from another", async () => {
    const rani = await newSession("u-1");
    const budi = await newSession("u-2");
    const [entry] = await add(rani, coffee);
    expect((await PATCH(request(budi, lunch), at(entry!.id))).status).toBe(404);
    expect((await DELETE(request(budi), at(entry!.id))).status).toBe(404);
    expect(await list(budi)).toEqual([]);
    expect(await list(rani)).toEqual([entry]);
  });

  it("answers 401 without a session and 404 for an id that is not one", async () => {
    const answers = [
      await GET(request(null)),
      await POST(request(null, { items: [coffee] })),
      await PATCH(request(null, coffee), at(crypto.randomUUID())),
      await DELETE(request(null), at(crypto.randomUUID())),
    ];
    expect(answers.map((answer) => answer.status)).toEqual([401, 401, 401, 401]);
    expect((await DELETE(request(await newSession()), at("nonsense"))).status).toBe(404);
  });

  it("stores no readable amount or note, and removes them with the account", async () => {
    await add(await newSession(), { ...coffee, amountIdr: 7_654_321, note: "obat rahasia" });
    const stored = JSON.stringify(await db.select().from(schema.entries));
    expect(stored).not.toContain("7654321");
    expect(stored).not.toContain("rahasia");
    await db.delete(schema.users);
    expect(await db.select().from(schema.entries)).toEqual([]);
  });
});
