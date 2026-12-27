"use client";

import { useState } from "react";
import { isPiEnvironment, signIn } from "@/client/pi";
import { LOCALES, translate, type Locale, type MessageKey } from "@/i18n";

type SignInState =
  | { step: "idle" }
  | { step: "loading" }
  | { step: "done"; username: string }
  | { step: "failed"; message: MessageKey };

// Skeleton for T-10. Screen S-01 replaces this in T-23.
export default function Home() {
  const [locale, setLocale] = useState<Locale>("id");
  const [state, setState] = useState<SignInState>({ step: "idle" });
  const t = (key: MessageKey, values?: Record<string, string>) => translate(locale, key, values);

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
    <main lang={locale} className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-4 py-6">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Leewayfarer</h1>
        <div className="flex">
          {LOCALES.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={option === locale}
              onClick={() => setLocale(option)}
              className="min-h-11 min-w-11 uppercase aria-pressed:font-bold aria-pressed:underline"
            >
              {option}
            </button>
          ))}
        </div>
      </header>

      <p className="text-lg">{t("home.tagline")}</p>
      <p>{t("home.mathOnly")}</p>

      <button
        type="button"
        onClick={handleSignIn}
        disabled={state.step === "loading"}
        className="min-h-11 rounded-lg bg-slate-900 px-4 py-3 font-medium text-white disabled:opacity-60"
      >
        {t(state.step === "loading" ? "signIn.loading" : "signIn.button")}
      </button>

      <p role="status">
        {state.step === "done" && t("signIn.done", { username: state.username })}
        {state.step === "failed" && t(state.message)}
      </p>
    </main>
  );
}
