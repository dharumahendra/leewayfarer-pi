import type { Membership } from "@/core/membership";
import type { TripInput } from "@/trip";
import { signIn, type SignedIn } from "./pi";

export class TripLimitError extends Error {}

// Kept in memory only, so closing the page signs the user out. See docs/09, section 5.
let signedIn: SignedIn | null = null;

/** Call only from a click handler: this may open the Pi sign-in. */
export async function ensureSignedIn(): Promise<SignedIn> {
  signedIn ??= await signIn();
  return signedIn;
}

export async function saveTrip(
  { session }: SignedIn,
  input: TripInput,
): Promise<{ status: Membership["status"]; until: Date | null }> {
  const response = await fetch("/api/trips", {
    method: "POST",
    headers: { Authorization: `Bearer ${session}`, "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (response.status === 401) signedIn = null; // expired: the next tap signs in again
  if (response.status === 402) throw new TripLimitError();
  if (!response.ok) throw new Error(`Saving the trip failed with status ${response.status}`);
  const { membership }: { membership: { status: Membership["status"]; until: string | null } } = await response.json();
  return { status: membership.status, until: membership.until ? new Date(membership.until) : null };
}
