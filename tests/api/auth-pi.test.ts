import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/auth/pi/route";

function post(body: string): Promise<Response> {
  return POST(new Request("http://localhost/api/auth/pi", { method: "POST", body }));
}
const withToken = JSON.stringify({ accessToken: "token-from-pi" });

function mockPi(answer: () => Promise<Response>) {
  const fetchMock = vi.fn<typeof fetch>(answer);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe("POST /api/auth/pi", () => {
  it("returns the username that Pi reports, not one from the client", async () => {
    const fetchMock = mockPi(async () => Response.json({ uid: "u-1", username: "rani" }));
    const response = await post(JSON.stringify({ accessToken: "token-from-pi", username: "someone-else" }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ user: { username: "rani" } });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.minepi.com/v2/me",
      expect.objectContaining({ headers: { Authorization: "Bearer token-from-pi" } }),
    );
  });

  it("answers 401 for a fake token", async () => {
    mockPi(async () => new Response(null, { status: 401 }));
    const response = await post(withToken);
    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({ error: { code: "UNAUTHORIZED" } });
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
    const fetchMock = mockPi(async () => Response.json({}));
    expect((await post(body)).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
