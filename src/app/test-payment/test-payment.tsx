"use client";

import { useState } from "react";
import { isPiEnvironment, payTest, signIn } from "@/client/pi";
import { translate, type MessageKey } from "@/i18n";

const t = (key: MessageKey) => translate("id", key);

// T-13 payment proof. Remove after T-41 and T-42.
export function TestPayment() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<MessageKey | null>(null);

  async function handlePay() {
    if (!isPiEnvironment()) {
      setMessage("signIn.openInPiBrowser");
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      await signIn();
      const result = await payTest(t("testPayment.memo"));
      setMessage(result === "completed" ? "testPayment.completed" : "testPayment.cancelled");
    } catch (error) {
      console.warn(error);
      setMessage("testPayment.failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main lang="id" className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-4 py-6">
      <h1 className="text-xl font-semibold">{t("testPayment.title")}</h1>
      <p>{t("testPayment.note")}</p>
      <button
        type="button"
        onClick={handlePay}
        disabled={busy}
        className="min-h-11 rounded-lg bg-slate-900 px-4 py-3 font-medium text-white disabled:opacity-60"
      >
        {t(busy ? "testPayment.loading" : "testPayment.button")}
      </button>
      <p role="status">{message && t(message)}</p>
    </main>
  );
}
