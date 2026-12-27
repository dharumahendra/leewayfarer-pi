// The only file that touches window.Pi. See docs/09-pi-development-guide.md.

interface PiPayment {
  identifier: string;
  transaction: { txid: string } | null;
}

interface PiSdk {
  init(config: { version: "2.0"; sandbox: boolean }): void;
  authenticate(
    scopes: string[],
    onIncompletePaymentFound: (payment: PiPayment) => void,
  ): Promise<{ accessToken: string }>;
}

declare global {
  interface Window {
    Pi?: PiSdk;
  }
}

const SANDBOX = process.env.NEXT_PUBLIC_PI_SANDBOX === "true";
let initialized = false;

function getSdk(): PiSdk {
  if (!window.Pi) throw new Error("Pi SDK is not loaded");
  if (!initialized) {
    window.Pi.init({ version: "2.0", sandbox: SANDBOX });
    initialized = true;
  }
  return window.Pi;
}

/** Unproven until T-12: relies on "PiBrowser" in the user agent. The sandbox runs in a normal browser. */
export function isPiEnvironment(): boolean {
  return SANDBOX || /PiBrowser/i.test(navigator.userAgent);
}

function handleIncompletePayment(payment: PiPayment): void {
  // T-42 sends this to POST /api/payments/incomplete.
  console.warn("Incomplete Pi payment found", payment.identifier);
}

/** Call only from a click handler. Pi blocks visitors in a normal browser as soon as this runs. */
export async function signIn(): Promise<{ username: string }> {
  const { accessToken } = await getSdk().authenticate(["username", "payments"], handleIncompletePayment);
  const response = await fetch("/api/auth/pi", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ accessToken }),
  });
  if (!response.ok) throw new Error(`Sign-in failed with status ${response.status}`);
  const body: { user: { username: string } } = await response.json();
  return body.user;
}
