import { useState } from "react";
import type { Locale, MessageKey, Translate } from "@/i18n";
import type { SavingInput } from "@/trip";
import { EditForm } from "../../_ui/edit-form";
import { DateField, MoneyField } from "../../_ui/fields";

/** One deposit, new or existing. */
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

  return (
    <EditForm
      t={t}
      valid={input.amountIdr > 0 && input.date !== "" && input.date <= props.today}
      onSave={() => props.onSave(input)}
      onDelete={props.onDelete}
      onClose={props.onClose}
    >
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
    </EditForm>
  );
}
