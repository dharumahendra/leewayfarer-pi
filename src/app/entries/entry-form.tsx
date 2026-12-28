import { useState } from "react";
import { CATEGORIES, MAX_ENTRY_IDR, type Category } from "@/core/quick-entry";
import { MAX_ENTRY_TEXT, type EntryInput } from "@/entry";
import type { Locale, MessageKey, Translate } from "@/i18n";
import { EditForm } from "../_ui/edit-form";
import { DateField, Field, MoneyField, SelectField } from "../_ui/fields";

/** A single entry, or with `showDate` off a recurring item. */
export function EntryForm(props: {
  locale: Locale;
  t: Translate;
  initial: EntryInput;
  today: string;
  showDate?: boolean;
  onSave: (input: EntryInput) => Promise<MessageKey | null>;
  onDelete?: () => Promise<MessageKey | null>;
  onClose: () => void;
}) {
  const { t, showDate = true } = props;
  const [input, setInput] = useState(props.initial);
  const change = (part: Partial<EntryInput>) => setInput((current) => ({ ...current, ...part }));
  const { type, amountIdr, category, note, date } = input;

  return (
    <EditForm
      t={t}
      valid={amountIdr > 0 && amountIdr <= MAX_ENTRY_IDR && date !== "" && date <= props.today}
      onSave={() => props.onSave(input)}
      onDelete={props.onDelete}
      onClose={props.onClose}
    >
      <MoneyField
        label={t("saving.amount")}
        value={amountIdr}
        locale={props.locale}
        onChange={(value) => change({ amountIdr: value })}
      />
      {showDate && (
        <DateField
          label={t("saving.date")}
          value={date}
          max={props.today}
          onChange={(value) => change({ date: value })}
        />
      )}
      <SelectField
        label={t("entry.type")}
        value={type}
        options={[
          { value: "expense", label: t("entry.expense") },
          { value: "income", label: t("entry.income") },
        ]}
        onChange={(value) => change(value === "income" ? { type: "income", category: "other" } : { type: "expense" })}
      />
      {type === "expense" && (
        <SelectField
          label={t("entry.category")}
          value={category}
          options={CATEGORIES.map((option) => ({ value: option, label: t(`category.${option}`) }))}
          onChange={(value) => change({ category: value as Category })}
        />
      )}
      <div className="col-span-2">
        <Field label={t("entry.note")}>
          <input
            dir="auto"
            autoComplete="off"
            maxLength={MAX_ENTRY_TEXT}
            value={note}
            onChange={(event) => change({ note: event.target.value })}
            className="h-full w-full min-w-0 bg-transparent px-3 outline-none"
          />
        </Field>
      </div>
    </EditForm>
  );
}
