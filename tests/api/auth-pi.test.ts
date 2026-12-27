import { randomBytes } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { SignJWT } from "jose";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/auth/pi/route";
import { GET } from "@/app/api/me/route";
import * as schema from "@/server/db/schema";
import { allowAttempt } from "@/server/rate-limit";
import { createSession, readSession } from "@/server/session";

const client = new PGlite();
const db = drizzle({ client, schema });
vi.mock("@/server/db", () => ({ getDb: () => db }));

const SECRET = randomBytes(32).toString("base64");
const withToken = JSON.stringify({ accessToken: "token-from-pi" });

function post(body: string, address = "203.0.113.7"): Promise<Response> {
  const headers = { "x-forwarded-for": address };
  return POST(new Request("http://localhost/api/auth/pi", { method: "POST", body, headers }));
}
const withSession = (session?: string) =>
  new Request("http://localhost/api/me", { headers: session ? { Authorization: `Bearer ${session}` } : {} });

function mockPi(answer: () => Promise<Response>) {
  const fetchMock = vi.fn<typeof fetch>(answer);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}
const asUser = (uid: string, username: string) => mockPi(async () => Response.json({ uid, username }));

async function signIn(uid: string, username: string): Promise<string> {
  asUser(uid, username);
  const body: { session: string } = await (await post(withToken)).json();
  return body.session;
}

beforeAll(() => migrate(db, { migrationsFolder: "drizzle" }), 30_000);
afterAll(() => client.close());
beforeEach(async () => {
  vi.stubEnv("SESSION_SECRET", SECRET);
  await db.delete(schema.users);
  await db.delete(schema.rateLimits);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("POST /api/auth/pi", () => {
  it("opens an account with the identity that Pi reports, not one from the client", async () => {
    const fetchMock = asUser("u-1", "rani");
    const response = await post(JSON.stringify({ accessToken: "token-from-pi", username: "someone-else" }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      session: expect.any(String),
      user: { username: "rani", locale: "id", notifications: false },
      membership: { status: "none", until: null },
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.minepi.com/v2/me",
      expect.objectContaining({ headers: { Authorization: "Bearer token-from-pi" } }),
    );
  });

  it("keeps one account per Pi uid and follows a new username", async () => {
    await signIn("u-1", "rani");
    await signIn("u-1", "rani_baru");
    await signIn("u-2", "budi");
    const rows = await db.select().from(schema.users).orderBy(schema.users.piUid);
    expect(rows.map((row) => [row.piUid, row.username])).toEqual([
      ["u-1", "rani_baru"],
      ["u-2", "budi"],
    ]);
  });

  it("answers 401 for a fake token and stores no account", async () => {
    mockPi(async () => new Response(null, { status: 401 }));
    const response = await post(withToken);
    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({ error: { code: "UNAUTHORIZED" } });
    expect(await db.select().from(schema.users)).toEqual([]);
  });

  it.each([
    ["is down", async () => Promise.reject(new TypeError("fetch failed"))],
    ["answers 500", async () => new Response(null, { status: 500 })],
    ["answers with an unknown shape", async () => Response.json({ hello: "world" })],
  ])("answers 502 when Pi %s", async (_name, answer) => {
    mockPi(answer);
    expect((await post(withToken)).status).toBe(502);
  });

  it.each(["", "{}", '{"accessToken":""}', "not json"])("answers 400 for body %j without calling Pi", async (body) => {
    const fetchMock = asUser("u-1", "rani");
    expect((await post(body)).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("answers 429 after too many attempts from one address, without calling Pi", async () => {
    asUser("u-1", "rani");
    await post(withToken);
    await db.update(schema.rateLimits).set({ count: 60 });
    const fetchMock = asUser("u-1", "rani");
    const response = await post(withToken);
    expect(response.status).toBe(429);
    expect(await response.json()).toMatchObject({ error: { code: "RATE_LIMITED" } });
    expect(fetchMock).not.toHaveBeenCalled();
    expect((await post(withToken, "198.51.100.4")).status).toBe(200);
  });

  it("never stores the address itself", async () => {
    await signIn("u-1", "rani");
    const rows = await db.select().from(schema.rateLimits);
    expect(rows).toHaveLength(1);
    expect(JSON.stringify(rows)).not.toContain("203.0.113.7");
  });
});

describe("allowAttempt", () => {
  it("counts up to the limit, then starts again after ten minutes", async () => {
    const start = new Date("2026-12-28T00:00:00Z");
    const at = (minutes: number) => allowAttempt(db, "k", 2, new Date(start.getTime() + minutes * 60_000));
    expect([await at(0), await at(1), await at(2)]).toEqual([true, true, false]);
    expect(await at(10.1)).toBe(true);
  });

  it("counts attempts that arrive together", async () => {
    const answers = await Promise.all(Array.from({ length: 5 }, () => allowAttempt(db, "k", 3)));
    expect(answers.filter(Boolean)).toHaveLength(3);
  });
});

describe("GET /api/me", () => {
  it("answers with the owner of the session", async () => {
    await signIn("u-2", "budi");
    const response = await GET(withSession(await signIn("u-1", "rani")));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ user: { username: "rani" }, membership: { status: "none" } });
  });

  it("shows a running trial", async () => {
    const session = await signIn("u-1", "rani");
    await db.update(schema.users).set({ trialStartedAt: new Date() });
    expect(await (await GET(withSession(session))).json()).toMatchObject({ membership: { status: "trial" } });
  });

  it("answers 401 without a session, with a broken one, and after the account is gone", async () => {
    const session = await signIn("u-1", "rani");
    for (const bad of [undefined, "nonsense", `${session.slice(0, -4)}AAAA`]) {
      expect((await GET(withSession(bad))).status).toBe(401);
    }
    await db.delete(schema.users);
    expect((await GET(withSession(session))).status).toBe(401);
  });
});

describe("session", () => {
  const now = new Date("2026-12-28T00:00:00Z");
  const later = (hours: number) => new Date(now.getTime() + hours * 3_600_000);

  it("lasts 24 hours", async () => {
    const request = withSession(await createSession("user-1", now));
    expect(await readSession(request, later(23.9))).toBe("user-1");
    expect(await readSession(request, later(24.1))).toBeNull();
  });

  it("rejects a token signed with another secret, or not signed at all", async () => {
    const claims = () => new SignJWT().setIssuer("leewayfarer").setSubject("user-1").setIssuedAt(now).setExpirationTime(later(1));
    const forged = await claims().setProtectedHeader({ alg: "HS256" }).sign(randomBytes(32));
    expect(await readSession(withSession(forged), now)).toBeNull();
    const part = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const unsigned = `${part({ alg: "none" })}.${part({ iss: "leewayfarer", sub: "user-1", iat: now.getTime() / 1_000 })}.`;
    expect(await readSession(withSession(unsigned), now)).toBeNull();
  });

  it.each(["", "c2hvcnQ="])("refuses to work with the secret %j", async (value) => {
    vi.stubEnv("SESSION_SECRET", value);
    await expect(async () => createSession("user-1")).rejects.toThrow("SESSION_SECRET");
  });
});
