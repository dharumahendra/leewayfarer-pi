import type { MessageKey } from "@/i18n";
import { isPiEnvironment, signIn, TooManyAttemptsError } from "./pi";

/** Our server answered with an error status. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    path: string,
  ) {
    super(`${path} failed with status ${status}`);
  }
}

// Kept in memory only, so closing the page signs the user out. See docs/09, section 5.
let session: string | null = null;

export const isSignedIn = () => session !== null;

export function signOut() {
  session = null;
}

/**
 * Signs in when needed. Call only from a click handler: this may open the Pi sign-in.
 * Returns what to tell the user when it did not work, or null when they are signed in.
 */
export async function signInOrExplain(): Promise<MessageKey | null> {
  if (session) return null;
  if (!isPiEnvironment()) return "signIn.openInPiBrowser";
  try {
    session = (await signIn()).session;
    return null;
  } catch (error) {
    return error instanceof TooManyAttemptsError ? "signIn.tooMany" : "signIn.failed";
  }
}

/** Calls our API as the signed-in user. After a 401 the next tap signs in again. */
export async function callApi<T>(method: "GET" | "POST" | "PATCH" | "DELETE", path: string, body?: object): Promise<T> {
  const response = await fetch(path, {
    method,
    headers: { Authorization: `Bearer ${session}`, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  });
  if (response.status === 401) session = null;
  if (!response.ok) throw new ApiError(response.status, path);
  return response.status === 204 ? (undefined as T) : response.json();
}
