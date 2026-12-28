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

/** Our server asks Pi whether the user paid, then completes or cancels the payment. */
async function closeUnfinished(session: string, paymentId: string): Promise<void> {
  try {
    const response = await fetch("/api/payments/incomplete", {
      method: "POST",
      headers: { Authorization: `Bearer ${session}`, "Content-Type": "application/json" },
      body: JSON.stringify({ paymentId }),
    });
    if (!response.ok) throw new Error(`status ${response.status}`);
  } catch (error) {
    // Pi reports it again at the next sign-in.
    console.warn("A Pi payment is still open", error);
  }
}

/** "pending": the user paid, but our server could not finish it yet. */
export type PayOutcome = "completed" | "cancelled" | "pending";

/** Call after signIn(). Pi repeats a failed server step by itself, so those only get logged. */
export function pay(
  data: { amount: number; memo: string; metadata: { orderId: string } },
  steps: {
    approve: (paymentId: string) => Promise<unknown>;
    complete: (paymentId: string, txid: string) => Promise<unknown>;
    cancel: (paymentId: string) => Promise<unknown>;
    onPaid: () => void;
  },
): Promise<PayOutcome> {
  return new Promise((resolve, reject) => {
    getSdk().createPayment(data, {
      onReadyForServerApproval: (paymentId) => {
        steps.approve(paymentId).catch(console.warn);
      },
      onReadyForServerCompletion: (paymentId, txid) => {
        steps.onPaid();
        steps.complete(paymentId, txid).then(
          () => resolve("completed"),
          (error: unknown) => {
            console.warn(error);
            resolve("pending");
          },
        );
      },
      onCancel: (paymentId) => {
        steps
          .cancel(paymentId)
          .catch(console.warn)
          .finally(() => resolve("cancelled"));
      },
      onError: (error, payment) => (payment?.transaction ? resolve("pending") : reject(error)),
    });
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
  // Pi reports a payment that never ended while the sign-in still runs, so it has to wait for our session.
  const unfinished: string[] = [];
  let session: string | null = null;
  const { accessToken } = await getSdk().authenticate(["username", "payments"], ({ identifier }) => {
    if (session) void closeUnfinished(session, identifier);
    else unfinished.push(identifier);
  });
  const response = await fetch("/api/auth/pi", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ accessToken }),
  });
  if (response.status === 429) throw new TooManyAttemptsError();
  if (!response.ok) throw new Error(`Sign-in failed with status ${response.status}`);
  const signedIn: SignedIn = await response.json();
  ({ session } = signedIn);
  // Pi refuses a new payment while one is open, so this comes first.
  await Promise.all(unfinished.map((paymentId) => closeUnfinished(signedIn.session, paymentId)));
  return signedIn;
}
