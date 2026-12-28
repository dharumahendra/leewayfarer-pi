import Link from "next/link";
import { CITIES } from "@/cities";
import type { DailyBudget, Spending } from "@/core/budget";
import type { Locale, MessageKey, Translate } from "@/i18n";
import { formatDays, formatIdr } from "@/i18n/format";

const link = "min-h-11 content-center underline underline-offset-4";

/** What may still be spent today, and where the written-down spending leads. The course above follows the plan instead. */
export function SpendingBox({ locale, t, spending }: { locale: Locale; t: Translate; spending: Spending | null }) {
  const needsIncome = spending?.budget.status === "needs_income";

  function renderBody() {
    if (!spending) {
      return (
        <>
          <p>{t("spending.free")}</p>
          <Link href="/member" className={link}>
            {t("member.open")}
          </Link>
        </>
      );
    }
    return (
      <>
        <Budget locale={locale} t={t} budget={spending.budget} />
        {!needsIncome && <Pace locale={locale} t={t} pace={spending.pace} />}
      </>
    );
  }

  return (
    <section className="flex flex-col items-start gap-2 px-4 pt-6">
      <h2 className="text-xl font-semibold">{t("spending.title")}</h2>
      {renderBody()}
      <Link href="/entries" className={link}>
        {t(needsIncome ? "recurring.add" : "spending.addEntry")}
      </Link>
    </section>
  );
}

function Budget({ locale, t, budget }: { locale: Locale; t: Translate; budget: DailyBudget }) {
  const idr = (value: number) => formatIdr(locale, value);
  switch (budget.status) {
    case "needs_income":
      return <p>{t("spending.needsIncome")}</p>;
    case "over":
      return <p className="font-semibold">{t("spending.over", { amount: idr(budget.overByIdr) })}</p>;
    case "used_up":
      return (
        <p className="font-semibold">
          {budget.tomorrowIdr === null
            ? t("spending.usedUpLastDay")
            : t("spending.usedUp", { amount: idr(budget.tomorrowIdr) })}
        </p>
      );
    case "ok":
      return (
        <div>
          <p>{t("spending.left")}</p>
          <p className="text-[2rem] leading-tight font-bold tabular-nums">{idr(budget.leftTodayIdr)}</p>
        </div>
      );
  }
}

function Pace({ locale, t, pace }: { locale: Locale; t: Translate; pace: Spending["pace"] }) {
  if (!pace) return null;
  const { result } = pace;
  if (result.status === "needs_entries") {
    return <p>{t("spending.needsEntries", { days: formatDays(locale, result.daysMissing) })}</p>;
  }

  function outcome() {
    if (result.status !== "ok") return t("spending.notSaving");
    const { daysLate } = result;
    const key: MessageKey = daysLate > 0 ? "spending.late" : daysLate < 0 ? "spending.early" : "spending.onTime";
    // The nearest trip, which may not be the one on the screen.
    const city = CITIES.find((option) => option.id === pace!.cityId)?.name[locale] ?? pace!.cityId;
    return t(key, { city, days: formatDays(locale, Math.abs(daysLate)) });
  }

  return (
    <div>
      <p>{outcome()}</p>
      <p>{t("spending.basis", { days: formatDays(locale, result.loggedDays) })}</p>
    </div>
  );
}
