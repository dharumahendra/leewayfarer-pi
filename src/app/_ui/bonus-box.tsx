import { useEffect, useState } from "react";
import { fetchPiPrice, type PiPrice } from "@/client/rates";
import { calculatePiBonus } from "@/core/pi-bonus";
import type { Locale, Translate } from "@/i18n";
import { formatDateTime, formatDays, formatIdr, formatNumber } from "@/i18n/format";
import { OutLink } from "./out-link";

/**
 * An estimate next to the plan, never part of it: this only reads what is left to save.
 * The price time and the warning are always shown together with the value (FR-PIB-03).
 */
export function BonusBox(props: {
  locale: Locale;
  t: Translate;
  piAmount: number;
  /** Null while the target is not known yet. */
  remainingIdr: number | null;
  capacityIdrPerDay: number;
}) {
  const { locale, t, piAmount } = props;
  const [price, setPrice] = useState<PiPrice | "failed" | null>(null);

  useEffect(() => {
    if (price) return;
    let ignore = false;
    const store = (value: PiPrice | "failed") => {
      if (!ignore) setPrice(value);
    };
    fetchPiPrice().then(store, () => store("failed"));
    return () => {
      ignore = true;
    };
  }, [price]);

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
    <div role="status" className="flex flex-col gap-3">
      {renderBonus()}
    </div>
  );
}
