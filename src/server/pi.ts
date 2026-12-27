// The only file that calls the Pi Platform API. See docs/07-interfaces.md.
import { z } from "zod";

const PI_API = "https://api.minepi.com/v2";
const TIMEOUT_MS = 8_000;

const piUserSchema = z.object({ uid: z.string().min(1), username: z.string().min(1) });
export type PiUser = z.infer<typeof piUserSchema>;

/** Pi is unreachable or answered in a way we do not understand. */
export class PiUnavailableError extends Error {}

/** Asks Pi who owns this token. Returns null when Pi rejects the token. */
export async function fetchPiUser(accessToken: string): Promise<PiUser | null> {
  let response: Response;
  let body: unknown;
  try {
    response = await fetch(`${PI_API}/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.status === 401 || response.status === 403) return null;
    if (!response.ok) throw new Error(`status ${response.status}`);
    body = await response.json();
  } catch (cause) {
    throw new PiUnavailableError("Pi Platform request failed: GET /me", { cause });
  }

  const user = piUserSchema.safeParse(body);
  if (!user.success) throw new PiUnavailableError("Unexpected Pi Platform response: GET /me");
  return user.data;
}
