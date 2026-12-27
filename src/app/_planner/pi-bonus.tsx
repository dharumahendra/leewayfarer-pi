import { useEffect, useState } from "react";
import { fetchPiPrice, type PiPrice } from "@/client/rates";
import { calculatePiBonus } from "@/core/pi-bonus";
import type { Locale, Translate } from "@/i18n";
import { formatDateTime, formatDays, formatIdr, formatNumber, parseDecimal } from "@/i18n/format";
import { TextField } from "./fields";
import { OutLink } from "./out-link";

/**
 * An estimate next to the plan, never part of it: this only reads what is left to save.
 * The price time and the warning are always shown together with the value (FR-PIB-03).
 */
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
  const [price, setPrice] = useState<PiPrice | "failed" | null>(null);

  useEffect(() => {
    if (!open || price) return;
    let ignore = false;
    const store = (value: PiPrice | "failed") => {
      if (!ignore) setPrice(value);
    };
    fetchPiPrice().then(store, () => store("failed"));
    return () => {
      ignore = true;
    };
  }, [open, price]);

  function renderBonus() {
    if (price === "failed") {
      return (
        <>
          <p>{t("bonus.failed")}</p>
          <button
            type="button"
            onClick={() => setPrice(null)}
            className="min-h-11 self-start rounded-md border border-line bg-white px-4"
          >
            {t("rate.retry")}
          </button>
        </>
      );
    }
    if (!price) return <p>{t("bonus.loading")}</p>;

    const piAmount = parseDecimal(props.amountText);
    const bonus = calculatePiBonus({
      piAmount,
      piPriceIdr: price.idr,
      pricedAt: price.pricedAt,
      now: price.receivedAt,
      remainingIdr: props.remainingIdr ?? 0,
      capacityIdrPerDay: props.remainingIdr === null ? 0 : props.capacityIdrPerDay,
    });
    if (bonus.status === "hidden") return bonus.reason === "price_stale" && <p>{t("bonus.stale")}</p>;

    return (
      <div className="flex flex-col gap-2 rounded-md bg-sand p-4">
        <p className="text-xl font-semibold tabular-nums">
          {t("bonus.value", { pi: formatNumber(locale, piAmount, 7), value: formatIdr(locale, bonus.valueIdr) })}
        </p>
        {bonus.daysSaved ? (
          <p className="font-semibold">{t("bonus.sooner", { days: formatDays(locale, bonus.daysSaved) })}</p>
        ) : null}
        <p>{t("bonus.warning")}</p>
        <p>{t("bonus.notInTarget")}</p>
        <p>
          {t("bonus.priceTime", { time: formatDateTime(locale, bonus.pricedAt) })} {t("bonus.source")}:{" "}
          <OutLink href="https://www.coingecko.com/en/coins/pi-network">CoinGecko</OutLink>
        </p>
      </div>
    );
  }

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
        <div role="status" className="flex flex-col gap-3">
          {renderBonus()}
        </div>
      </div>
    </details>
  );
}
