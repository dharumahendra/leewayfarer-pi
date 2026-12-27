"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { CITIES, type CostLevel } from "@/cities";
import { fetchRate, type Rate } from "@/client/rates";
import { addDays, daysBetween, jakartaDate, type IsoDate } from "@/core/dates";
import { calculatePlan, calculateTarget } from "@/core/plan";
import type { Currency } from "@/currencies";
import { LOCALES, translate, type Locale, type MessageKey } from "@/i18n";
import { formatDate, formatIdr, formatUnit } from "@/i18n/format";
import { Course } from "./course";
import { DateField, MoneyField, SelectField, StepperField } from "./fields";
import { SignIn } from "./sign-in";

const MAX_DAYS = 90;
const BUFFER_PCT = 5;

// A sample trip, so the first visit shows real numbers. The ticket stays empty: we have no source for its price.
const SAMPLE = {
  cityId: "osaka",
  level: "sedang" as CostLevel,
  departDate: null as IsoDate | null, // null: SAMPLE_DAYS_AHEAD from today
  days: 5,
  flightIdr: 0,
  capacityIdr: 100_000,
  savedIdr: 2_000_000,
};
const SAMPLE_DAYS_AHEAD = 160;

const never = () => () => {};
// The page is prerendered, so anything that depends on the visitor is read only in the browser.
const useToday = () => useSyncExternalStore(never, () => jakartaDate(new Date()), () => null);
const useBrowserLocale = () =>
  useSyncExternalStore<Locale>(never, () => (/^id\b/i.test(navigator.language) ? "id" : "en"), () => "id");

function useRate(currency: Currency) {
  const [results, setResults] = useState<Partial<Record<Currency, Rate | "failed">>>({});
  const result = results[currency];

  useEffect(() => {
    if (result) return;
    let ignore = false;
    const store = (value: Rate | "failed") => {
      if (!ignore) setResults((all) => ({ ...all, [currency]: value }));
    };
    fetchRate(currency).then(store, () => store("failed"));
    return () => {
      ignore = true;
    };
  }, [currency, result]);

  return { result, retry: () => setResults((all) => ({ ...all, [currency]: undefined })) };
}

export function Planner() {
  const today = useToday();
  const browserLocale = useBrowserLocale();
  const [chosenLocale, setLocale] = useState<Locale | null>(null);
  const [trip, setTrip] = useState(SAMPLE);
  const locale = chosenLocale ?? browserLocale;

  const t = (key: MessageKey, values?: Record<string, string>) => translate(locale, key, values);
  const daysText = (count: number) => t(count === 1 ? "unit.day" : "unit.days", { count: String(count) });
  const idr = (value: number) => formatIdr(locale, value);
  const change = (part: Partial<typeof SAMPLE>) => setTrip((current) => ({ ...current, ...part }));

  const city = CITIES.find((option) => option.id === trip.cityId) ?? CITIES[0]!;
  const level: CostLevel = city.dailyCost.hemat === null ? "sedang" : trip.level;
  const levels: CostLevel[] = city.dailyCost.hemat === null ? ["sedang"] : ["hemat", "sedang"];
  const departDate = trip.departDate ?? (today ? addDays(today, SAMPLE_DAYS_AHEAD) : "");
  const { result: rate, retry } = useRate(city.currency);

  function renderResult() {
    if (rate === "failed") {
      return (
        <div className="flex flex-col items-start gap-3">
          <p>{t("rate.failed")}</p>
          <button type="button" onClick={retry} className="min-h-11 rounded-md border border-white px-4">
            {t("rate.retry")}
          </button>
        </div>
      );
    }
    if (!rate || !today) return <p>{t("rate.loading")}</p>;

    const targetIdr = calculateTarget({
      dailyCostForeign: city.dailyCost[level] ?? city.dailyCost.sedang,
      days: trip.days,
      rate: rate.rate,
      flightIdr: trip.flightIdr,
      otherIdr: 0,
      bufferPct: BUFFER_PCT,
    });
    return (
      <>
        <div>
          <p>{t(trip.flightIdr > 0 ? "plan.target" : "plan.targetWithoutTicket")}</p>
          <p className="text-[2.5rem] leading-tight font-bold tabular-nums">{idr(targetIdr)}</p>
          <p>
            {t("rate.line", {
              unit: formatUnit(city.currency),
              rate: formatIdr(locale, rate.rate, 2),
              date: formatDate(locale, rate.date, false),
            })}
          </p>
        </div>
        {renderPlan(targetIdr, today)}
      </>
    );
  }

  function renderPlan(targetIdr: number, todayDate: IsoDate) {
    if (!departDate || daysBetween(todayDate, departDate) <= 0) return <p>{t("plan.datePassed")}</p>;
    const plan = calculatePlan({
      targetIdr,
      savedIdr: trip.savedIdr,
      capacityIdrPerDay: trip.capacityIdr,
      today: todayDate,
      departDate,
    });
    if (plan.status !== "active") return <p className="text-xl font-semibold">{t("plan.reached")}</p>;

    const { forecast, daysLeft } = plan;
    const needed = t("plan.needed", { amount: idr(plan.neededPerDayIdr) });
    if (!forecast) return <p className="text-xl font-semibold">{needed}</p>;

    const { daysToReach, reachDate, daysLate } = forecast;
    const outcome: MessageKey = daysLate > 0 ? "plan.late" : daysLate < 0 ? "plan.early" : "plan.onTime";
    return (
      <>
        <Course
          daysLeft={daysLeft}
          daysToReach={daysToReach}
          departLabel={t("plan.departLabel", { date: formatDate(locale, departDate) })}
          reachLabel={t("plan.reachLabel", { date: formatDate(locale, reachDate) })}
        />
        <div className="flex flex-col gap-1">
          <p className="text-xl font-semibold">
            {t(outcome, { reach: daysText(daysToReach), gap: daysText(Math.abs(daysLate)) })}
          </p>
          <p>{needed}</p>
        </div>
      </>
    );
  }

  return (
    <main lang={locale} className="mx-auto flex min-h-dvh max-w-md flex-col">
      <header className="flex items-center justify-between px-4 pt-2">
        <p className="font-semibold">Leewayfarer</p>
        <div className="flex">
          {LOCALES.map((option) => (
            <button
              key={option}
              type="button"
              lang={option}
              aria-pressed={option === locale}
              aria-label={translate(option, "language.name")}
              onClick={() => setLocale(option)}
              className="min-h-11 min-w-11 uppercase aria-pressed:font-bold aria-pressed:underline aria-pressed:underline-offset-4"
            >
              {option}
            </button>
          ))}
        </div>
      </header>

      <section className="flex flex-col gap-4 px-4 pt-2 pb-6">
        <h1 className="text-[1.75rem] leading-tight font-bold">{t("home.question")}</h1>
        <p>{t("home.sample")}</p>
        <div className="grid grid-cols-2 gap-x-3 gap-y-4">
          <SelectField
            label={t("field.city")}
            value={city.id}
            options={CITIES.map((option) => ({ value: option.id, label: option.name[locale] }))}
            onChange={(cityId) => change({ cityId })}
          />
          <SelectField
            label={t("field.level")}
            value={level}
            options={levels.map((option) => ({ value: option, label: t(`city.level.${option}`) }))}
            onChange={(value) => change({ level: value as CostLevel })}
          />
          <DateField
            label={t("field.depart")}
            value={departDate}
            min={today ? addDays(today, 1) : undefined}
            onChange={(value) => change({ departDate: value })}
          />
          <StepperField
            label={t("field.days")}
            value={trip.days}
            text={daysText(trip.days)}
            min={1}
            max={MAX_DAYS}
            lessLabel={t("field.daysLess")}
            moreLabel={t("field.daysMore")}
            onChange={(days) => change({ days })}
          />
          <MoneyField
            label={t("field.capacity")}
            value={trip.capacityIdr}
            locale={locale}
            onChange={(capacityIdr) => change({ capacityIdr })}
          />
          <MoneyField
            label={t("field.saved")}
            value={trip.savedIdr}
            locale={locale}
            onChange={(savedIdr) => change({ savedIdr })}
          />
          <div className="col-span-2">
            <MoneyField
              label={t("field.flight")}
              value={trip.flightIdr}
              locale={locale}
              onChange={(flightIdr) => change({ flightIdr })}
            />
          </div>
        </div>
      </section>

      <section aria-live="polite" className="flex min-h-80 flex-col gap-5 bg-deep px-4 py-6 text-white">
        {renderResult()}
      </section>

      <footer className="flex flex-col gap-4 px-4 py-6">
        <p>{t("home.mathOnly")}</p>
        <SignIn t={t} />
      </footer>
    </main>
  );
}
