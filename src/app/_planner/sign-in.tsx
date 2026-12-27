import { useState } from "react";
import { isPiEnvironment, signIn } from "@/client/pi";
import type { MessageKey } from "@/i18n";

type SignInState =
  | { step: "idle" }
  | { step: "loading" }
  | { step: "done"; username: string }
  | { step: "failed"; message: MessageKey };

// T-31 turns this into "Save this trip". Until then it only signs in.
export function SignIn({ t }: { t: (key: MessageKey, values?: Record<string, string>) => string }) {
  const [state, setState] = useState<SignInState>({ step: "idle" });

  async function handleSignIn() {
    if (!isPiEnvironment()) {
      setState({ step: "failed", message: "signIn.openInPiBrowser" });
      return;
    }
    setState({ step: "loading" });
    try {
      const user = await signIn();
      setState({ step: "done", username: user.username });
    } catch {
      setState({ step: "failed", message: "signIn.failed" });
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={handleSignIn}
        disabled={state.step === "loading"}
        className="min-h-12 rounded-md border-2 border-deep px-4 py-2 font-semibold disabled:opacity-60"
      >
        {t(state.step === "loading" ? "signIn.loading" : "signIn.button")}
      </button>
      <p role="status" className="min-h-6">
        {state.step === "done" && t("signIn.done", { username: state.username })}
        {state.step === "failed" && t(state.message)}
      </p>
    </>
  );
}
