// The only file that touches window.Pi. See docs/09-pi-development-guide.md.
import { TEST_PAYMENT_AMOUNT, TEST_PAYMENT_METADATA } from "@/test-payment";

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
  createPayment(
    data: { amount: number; memo: string; metadata: object },
    callbacks: {
      onReadyForServerApproval: (paymentId: string) => void;
      onReadyForServerCompletion: (paymentId: string, txid: string) => void;
      onCancel: (paymentId: string) => void;
      onError: (error: Error, payment?: PiPayment) => void;
    },
  ): void;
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
  // T-42 sends this to POST /api/payments/incomplete. Until then only test payments exist.
  postTestPayment({ action: "incomplete", paymentId: payment.identifier }).catch((error: unknown) =>
    console.warn("Incomplete Pi payment is still open", error),
  );
}

async function postTestPayment(body: object): Promise<void> {
  const response = await fetch("/api/test-payment", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Test payment step failed with status ${response.status}`);
}

/** T-13 proof. Call after signIn(). Pi repeats a failed server step by itself, so those only get logged. */
export function payTest(memo: string): Promise<"completed" | "cancelled"> {
  return new Promise((resolve, reject) => {
    getSdk().createPayment(
      { amount: TEST_PAYMENT_AMOUNT, memo, metadata: TEST_PAYMENT_METADATA },
      {
        onReadyForServerApproval: (paymentId) => {
          postTestPayment({ action: "approve", paymentId }).catch(console.warn);
        },
        onReadyForServerCompletion: (paymentId, txid) => {
          postTestPayment({ action: "complete", paymentId, txid }).then(() => resolve("completed"), console.warn);
        },
        onCancel: () => resolve("cancelled"),
        onError: reject,
      },
    );
  });
}

export interface SignedIn {
  /** Send as `Authorization: Bearer`. Kept in memory only: iPhones may clear storage inside Pi's frame. */
  session: string;
  user: { username: string };
}

export class TooManyAttemptsError extends Error {}

/** Call only from a click handler. Pi blocks visitors in a normal browser as soon as this runs. */
export async function signIn(): Promise<SignedIn> {
  const { accessToken } = await getSdk().authenticate(["username", "payments"], handleIncompletePayment);
  const response = await fetch("/api/auth/pi", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ accessToken }),
  });
  if (response.status === 429) throw new TooManyAttemptsError();
  if (!response.ok) throw new Error(`Sign-in failed with status ${response.status}`);
  return response.json();
}
