import { useRef, useState } from "react";
import type { Locale, MessageKey, Translate } from "@/i18n";
import type { SavingInput } from "@/trip";
import { DateField, MoneyField } from "../../_ui/fields";

/** One deposit, new or existing. `onSave` and `onDelete` return a message, or null when it worked. */
export function SavingForm(props: {
  locale: Locale;
  t: Translate;
  initial: SavingInput;
  today: string;
  onSave: (input: SavingInput) => Promise<MessageKey | null>;
  onDelete?: () => Promise<MessageKey | null>;
  onClose: () => void;
}) {
  const { t } = props;
  const [input, setInput] = useState(props.initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<MessageKey | null>(null);
  const running = useRef(false); // the buttons are disabled only after the next render
  const valid = input.amountIdr > 0 && input.date !== "" && input.date <= props.today;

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
        if (valid) void run(() => props.onSave(input));
      }}
      className="flex flex-col gap-4 rounded-md bg-shallow p-4 text-deep"
    >
      <div className="grid grid-cols-2 gap-3">
        <MoneyField
          label={t("saving.amount")}
          value={input.amountIdr}
          locale={props.locale}
          onChange={(amountIdr) => setInput((current) => ({ ...current, amountIdr }))}
        />
        <DateField
          label={t("saving.date")}
          value={input.date}
          max={props.today}
          onChange={(date) => setInput((current) => ({ ...current, date }))}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          disabled={busy || !valid}
          className="min-h-11 rounded-md bg-deep px-5 font-semibold text-white disabled:opacity-60"
        >
          {t(busy ? "save.loading" : "saving.save")}
        </button>
        <button type="button" onClick={props.onClose} disabled={busy} className={plain}>
          {t("saving.cancel")}
        </button>
        {props.onDelete && (
          <button type="button" onClick={() => run(props.onDelete!)} disabled={busy} className={`${plain} ms-auto text-port`}>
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
