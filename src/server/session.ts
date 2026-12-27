// Our own session: a signed token in the Authorization header. iPhones block cookies inside Pi's frame.
import { createHmac } from "node:crypto";
import { jwtVerify, SignJWT } from "jose";

const LIFETIME = "24h";
const ISSUER = "leewayfarer";

function secret(): Buffer {
  const key = Buffer.from(process.env.SESSION_SECRET ?? "", "base64");
  if (key.length < 32) throw new Error("SESSION_SECRET must be 32 random bytes in base64");
  return key;
}

export function createSession(userId: string, now = new Date()): Promise<string> {
  return new SignJWT()
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(ISSUER)
    .setSubject(userId)
    .setIssuedAt(now)
    .setExpirationTime(new Date(now.getTime() + 24 * 3_600_000))
    .sign(secret());
}

/** The user id of a valid session, or null. */
export async function readSession(request: Request, now = new Date()): Promise<string | null> {
  const token = /^Bearer (\S+)$/.exec(request.headers.get("Authorization") ?? "")?.[1];
  if (!token) return null;
  const key = secret();
  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ["HS256"],
      issuer: ISSUER,
      maxTokenAge: LIFETIME,
      currentDate: now,
    });
    return payload.sub ?? null;
  } catch {
    return null;
  }
}

/** A code that stands for `value` but cannot be turned back into it without our secret. */
export function fingerprint(value: string): string {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}
