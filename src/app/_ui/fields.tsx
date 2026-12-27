import type { ChangeEvent, ReactNode } from "react";
import type { Locale } from "@/i18n";
import { formatNumber, parseAmount } from "@/i18n/format";

const box =
  "flex h-12 w-full items-center rounded-md border border-line bg-white focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-deep";
const control = "h-full w-full min-w-0 bg-transparent px-3 outline-none";

export function Field({ label, dir, children }: { label: string; dir?: "ltr"; children: ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-1">
      <span>{label}</span>
      <span dir={dir} className={box}>
        {children}
      </span>
    </label>
  );
}

export function SelectField(props: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <Field label={props.label}>
      <select value={props.value} onChange={(event) => props.onChange(event.target.value)} className={control}>
        {props.options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function DateField(props: { label: string; value: string; min?: string; max?: string; onChange: (value: string) => void }) {
  return (
    <Field label={props.label}>
      <input
        type="date"
        value={props.value}
        min={props.min}
        max={props.max}
        onChange={(event) => props.onChange(event.target.value)}
        className={control}
      />
    </Field>
  );
}

export function MoneyField(props: {
  label: string;
  /** Currency sign in front of the number. */
  sign?: string;
  value: number;
  locale: Locale;
  onChange: (value: number) => void;
}) {
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    // Separators move while typing, so keep the caret after the same digit, counted from the end.
    const digitsAfter = input.value.slice(input.selectionStart ?? input.value.length).replace(/\D/g, "").length;
    props.onChange(parseAmount(input.value));
    requestAnimationFrame(() => {
      let position = input.value.length;
      for (let left = digitsAfter; left > 0 && position > 0; position--) {
        if (/\d/.test(input.value.charAt(position - 1))) left--;
      }
      input.setSelectionRange(position, position);
    });
  }

  return (
    <Field label={props.label} dir="ltr">
      <span className="pl-3">{props.sign ?? "Rp"}</span>
      <input
        inputMode="numeric"
        autoComplete="off"
        placeholder="0"
        value={props.value === 0 ? "" : formatNumber(props.locale, props.value)}
        onChange={handleChange}
        className={`${control} pl-1 tabular-nums`}
      />
    </Field>
  );
}

/** Shows exactly what was typed. The parent reads the number from it. */
export function TextField(props: { label: string; sign: string; value: string; onChange: (value: string) => void }) {
  return (
    <Field label={props.label} dir="ltr">
      <span className="pl-3">{props.sign}</span>
      <input
        inputMode="decimal"
        autoComplete="off"
        placeholder="0"
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
        className={`${control} pl-1 tabular-nums`}
      />
    </Field>
  );
}

export function StepperField(props: {
  label: string;
  value: number;
  text: string;
  min: number;
  max: number;
  lessLabel: string;
  moreLabel: string;
  onChange: (value: number) => void;
}) {
  const button = "h-full w-11 shrink-0 text-xl disabled:opacity-40";
  return (
    <div role="group" aria-label={props.label} className="flex min-w-0 flex-col gap-1">
      <span aria-hidden>{props.label}</span>
      <div className={box}>
        <button
          type="button"
          aria-label={props.lessLabel}
          disabled={props.value <= props.min}
          onClick={() => props.onChange(props.value - 1)}
          className={button}
        >
          −
        </button>
        <output className="min-w-0 flex-1 text-center whitespace-nowrap tabular-nums">{props.text}</output>
        <button
          type="button"
          aria-label={props.moreLabel}
          disabled={props.value >= props.max}
          onClick={() => props.onChange(props.value + 1)}
          className={button}
        >
          +
        </button>
      </div>
    </div>
  );
}
