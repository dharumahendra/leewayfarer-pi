import { useRef, useState, type ReactNode } from "react";
import type { MessageKey, Translate } from "@/i18n";

/** Save, cancel, and delete around some fields. The actions return a message, or null when they worked. */
export function EditForm(props: {
  t: Translate;
  valid: boolean;
  onSave: () => Promise<MessageKey | null>;
  onDelete?: () => Promise<MessageKey | null>;
  onClose: () => void;
  children: ReactNode;
}) {
  const { t, onDelete } = props;
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<MessageKey | null>(null);
  const running = useRef(false); // the buttons are disabled only after the next render

  async function run(action: () => Promise<MessageKey | null>) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setMessage(null);
    const problem = await action();
    running.current = false;
    if (!problem) return props.onClose();
    setMessage(problem);
    setBusy(false);
  }

  const plain = "min-h-11 px-3 underline underline-offset-4 disabled:opacity-60";
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (props.valid) void run(props.onSave);
      }}
      className="flex flex-col gap-4 rounded-md bg-shallow p-4 text-deep"
    >
      <div className="grid grid-cols-2 gap-3">{props.children}</div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          disabled={busy || !props.valid}
          className="min-h-11 rounded-md bg-deep px-5 font-semibold text-white disabled:opacity-60"
        >
          {t(busy ? "save.loading" : "saving.save")}
        </button>
        <button type="button" onClick={props.onClose} disabled={busy} className={plain}>
          {t("saving.cancel")}
        </button>
        {onDelete && (
          <button type="button" onClick={() => run(onDelete)} disabled={busy} className={`${plain} ms-auto text-port`}>
            {t("saving.delete")}
          </button>
        )}
      </div>
      <p role="status" className="empty:hidden">
        {message && t(message)}
      </p>
    </form>
  );
}
