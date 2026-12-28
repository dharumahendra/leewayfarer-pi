import { useRef, useState, type FormEvent } from "react";
import { deleteAccount } from "@/client/account";
import { signInOrExplain } from "@/client/session";
import type { MessageKey, Translate } from "@/i18n";
import { Field } from "../_ui/fields";

const same = (a: string, b: string) => a.trim().normalize().toUpperCase() === b.normalize().toUpperCase();

/** Asks for a typed word, because a browser dialog may not open inside Pi Browser. */
export function DeleteAccount({ t, onDeleted }: { t: Translate; onDeleted: () => void }) {
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<MessageKey | null>(null);
  const running = useRef(false); // the button is disabled only after the next render
  const word = t("account.word");
  const confirmed = same(typed, word);

  async function handleDelete(event: FormEvent) {
    event.preventDefault();
    if (!confirmed || running.current) return;
    running.current = true;
    setBusy(true);
    setProblem(null);
    const refused = await signInOrExplain();
    try {
      if (!refused) {
        await deleteAccount();
        return onDeleted();
      }
      setProblem(refused);
    } catch {
      setProblem("saving.deleteFailed");
    }
    setBusy(false);
    running.current = false;
  }

  return (
    <section className="px-4 pb-6">
      <form onSubmit={handleDelete} className="flex flex-col gap-4 rounded-md border border-port p-4">
        <h2 className="text-xl font-semibold">{t("account.delete")}</h2>
        <p>{t("account.what")}</p>
        <p>{t("account.kept")}</p>
        <Field label={t("account.type", { word })}>
          <input
            dir="auto"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            className="h-full w-full min-w-0 bg-transparent px-3 outline-none"
          />
        </Field>
        <button
          type="submit"
          disabled={busy || !confirmed}
          className="min-h-12 rounded-md bg-port px-4 py-2 font-semibold text-white disabled:opacity-60"
        >
          {t(busy ? "account.deleting" : "account.delete")}
        </button>
        <p role="status" className="empty:hidden">
          {problem && t(problem)}
        </p>
      </form>
    </section>
  );
}
