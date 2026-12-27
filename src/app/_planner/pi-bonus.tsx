import { useState } from "react";
import type { Locale, Translate } from "@/i18n";
import { parseDecimal } from "@/i18n/format";
import { BonusBox } from "../_ui/bonus-box";
import { TextField } from "../_ui/fields";

/** Closed until the visitor asks for it. The Pi price is fetched only then. */
export function PiBonus(props: {
  locale: Locale;
  t: Translate;
  /** The amount as typed, so a decimal sign is not lost while typing. */
  amountText: string;
  /** Null while the target is not known yet. */
  remainingIdr: number | null;
  capacityIdrPerDay: number;
  onChange: (amountText: string) => void;
}) {
  const { locale, t } = props;
  const [open, setOpen] = useState(false);

  return (
    <details open={open} onToggle={(event) => setOpen(event.currentTarget.open)} className="px-4 pt-2">
      <summary className="min-h-11 cursor-pointer content-center font-semibold">{t("bonus.open")}</summary>
      <div className="flex flex-col gap-3 border-t border-strait py-4">
        <TextField
          label={t("bonus.amount")}
          sign="Pi"
          value={props.amountText}
          onChange={(text) => props.onChange(text.replace(/[^\d.,]/g, "").slice(0, 16))}
        />
        <p>{t("bonus.lockedHint")}</p>
        {open && (
          <BonusBox
            locale={locale}
            t={t}
            piAmount={parseDecimal(props.amountText)}
            remainingIdr={props.remainingIdr}
            capacityIdrPerDay={props.capacityIdrPerDay}
          />
        )}
      </div>
    </details>
  );
}
