"use client";

import { useState, useSyncExternalStore } from "react";
import { CITIES, type CostLevel } from "@/cities";
import { addDays, daysBetween, jakartaDate, type IsoDate } from "@/core/dates";
import { calculateCostParts, calculatePlan, calculateRemaining } from "@/core/plan";
import { isRtl, LOCALES, pickLocale, translate, type Locale, type MessageKey, type Translate } from "@/i18n";
import { formatDate, formatDays, formatIdr, formatUnit, parseDecimal } from "@/i18n/format";
import { DEFAULT_BUFFER_PCT, MAX_DAYS, type TripInput } from "@/trip";
import { Breakdown } from "./breakdown";
import { Course } from "./course";
import { DateField, MoneyField, SelectField, StepperField } from "./fields";
import { PiBonus } from "./pi-bonus";
import { SaveTrip } from "./save-trip";
import { useRate } from "./use-rate";

// A sample trip, so the first visit shows real numbers. The ticket is optional and starts empty (D-27).
const SAMPLE = {
  cityId: "osaka",
  level: "sedang" as CostLevel,
  departDate: null as IsoDate | null, // null: SAMPLE_DAYS_AHEAD from today
  days: 5,
  dailyCostForeign: null as number | null, // null: our figure for the city and level
  flightIdr: 0,
  otherIdr: 0,
  bufferPct: DEFAULT_BUFFER_PCT,
  capacityIdr: 100_000,
  savedIdr: 2_000_000,
  piAmount: "",
};
const SAMPLE_DAYS_AHEAD = 160;

const never = () => () => {};
// The page is prerendered, so anything that depends on the visitor is read only in the browser.
const useToday = () => useSyncExternalStore(never, () => jakartaDate(new Date()), () => null);
const useBrowserLocale = () =>
  useSyncExternalStore<Locale>(never, () => pickLocale(navigator.languages), () => "id");

export function Planner() {
  const today = useToday();
  const browserLocale = useBrowserLocale();
  const [chosenLocale, setLocale] = useState<Locale | null>(null);
  const [trip, setTrip] = useState(SAMPLE);
  const [detailOpen, setDetailOpen] = useState(false);
  const locale = chosenLocale ?? browserLocale;

  const t: Translate = (key, values) => translate(locale, key, values);
  const daysText = (count: number) => formatDays(locale, count);
  const idr = (value: number) => formatIdr(locale, value);
  const change = (part: Partial<typeof SAMPLE>) => setTrip((current) => ({ ...current, ...part }));

  const city = CITIES.find((option) => option.id === trip.cityId) ?? CITIES[0]!;
  const level: CostLevel = city.dailyCost.hemat === null ? "sedang" : trip.level;
  const levels: CostLevel[] = city.dailyCost.hemat === null ? ["sedang"] : ["hemat", "sedang"];
  const departDate = trip.departDate ?? (today ? addDays(today, SAMPLE_DAYS_AHEAD) : "");
  const { rate, failed, retry, refresh, refreshStep } = useRate(city.currency);
  const dailyCost = trip.dailyCostForeign ?? city.dailyCost[level] ?? city.dailyCost.sedang;
  const parts =
    rate &&
    calculateCostParts({
      dailyCostForeign: dailyCost,
      days: trip.days,
      rate: rate.rate,
      flightIdr: trip.flightIdr,
      otherIdr: trip.otherIdr,
      bufferPct: trip.bufferPct,
    });

  const toSave: TripInput | null =
    today && departDate && daysBetween(today, departDate) > 0
      ? {
          cityId: city.id,
          departDate,
          days: trip.days,
          dailyCostForeign: dailyCost,
          flightIdr: trip.flightIdr,
          otherIdr: trip.otherIdr,
          bufferPct: trip.bufferPct,
          capacityIdrPerDay: trip.capacityIdr,
          openingSavedIdr: trip.savedIdr,
          piAmount: parseDecimal(trip.piAmount).toFixed(7),
        }
      : null;

  function renderResult() {
    if (failed) {
      return (
        <div className="flex flex-col items-start gap-3">
          <p>{t("rate.failed")}</p>
          <button type="button" onClick={retry} className="min-h-11 rounded-md border border-white px-4">
            {t("rate.retry")}
          </button>
        </div>
      );
    }
    if (!rate || !parts || !today) return <p>{t("rate.loading")}</p>;

    return (
      <>
        <div>
          <p>{t(trip.flightIdr > 0 ? "plan.target" : "plan.targetWithoutTicket")}</p>
          <p className="text-[2.5rem] leading-tight font-bold tabular-nums">{idr(parts.targetIdr)}</p>
          <p>
            {t("rate.line", {
              unit: formatUnit(city.currency),
              rate: formatIdr(locale, rate.rate, 2),
              date: formatDate(locale, rate.date, false),
            })}
          </p>
        </div>
        {renderPlan(parts.targetIdr, today)}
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
    <main lang={locale} dir={isRtl(locale) ? "rtl" : "ltr"} className="mx-auto flex min-h-dvh max-w-md flex-col">
      <header className="flex items-center justify-between px-4 pt-2">
        <p className="font-semibold">Leewayfarer</p>
        <select
          aria-label={t("language.label")}
          value={locale}
          onChange={(event) => setLocale(event.target.value as Locale)}
          className="min-h-11 bg-transparent"
        >
          {LOCALES.map((option) => (
            <option key={option} value={option} lang={option}>
              {translate(option, "language.name")}
            </option>
          ))}
        </select>
      </header>

      <section className="flex flex-col gap-4 px-4 pt-2 pb-6">
        <h1 className="text-[1.75rem] leading-tight font-bold">{t("home.question")}</h1>
        <p>{t("home.sample")}</p>
        <div className="grid grid-cols-2 gap-x-3 gap-y-4">
          <SelectField
            label={t("field.city")}
            value={city.id}
            options={CITIES.map((option) => ({ value: option.id, label: option.name[locale] }))}
            onChange={(cityId) => change({ cityId, dailyCostForeign: null })}
          />
          <SelectField
            label={t("field.level")}
            value={level}
            options={levels.map((option) => ({ value: option, label: t(`city.level.${option}`) }))}
            onChange={(value) => change({ level: value as CostLevel, dailyCostForeign: null })}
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
        </div>
      </section>

      <section aria-live="polite" className="flex min-h-80 flex-col gap-5 bg-deep px-4 py-6 text-white">
        {renderResult()}
      </section>

      {rate && parts && (
        <Breakdown
          open={detailOpen}
          onToggle={setDetailOpen}
          locale={locale}
          t={t}
          city={city}
          level={level}
          days={trip.days}
          dailyCost={dailyCost}
          ownDailyCost={trip.dailyCostForeign !== null}
          otherIdr={trip.otherIdr}
          bufferPct={trip.bufferPct}
          parts={parts}
          rate={rate}
          refreshStep={refreshStep}
          onRefresh={refresh}
          onChange={change}
        />
      )}

      <PiBonus
        locale={locale}
        t={t}
        amountText={trip.piAmount}
        remainingIdr={parts ? calculateRemaining(parts.targetIdr, trip.savedIdr) : null}
        capacityIdrPerDay={trip.capacityIdr}
        onChange={(piAmount) => change({ piAmount })}
      />

      <footer className="flex flex-col gap-4 px-4 py-6">
        <p>{t("home.mathOnly")}</p>
        <SaveTrip
          locale={locale}
          t={t}
          cityName={(id) => CITIES.find((option) => option.id === id)?.name[locale] ?? id}
          trip={toSave}
        />
      </footer>
    </main>
  );
}
