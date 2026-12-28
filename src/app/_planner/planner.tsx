"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { CITIES, type CostLevel } from "@/cities";
import { addDays, daysBetween, jakartaDate, type IsoDate } from "@/core/dates";
import { calculateCostParts, calculatePlan, calculateRemaining } from "@/core/plan";
import { translate, type MessageKey, type Translate } from "@/i18n";
import { formatDate, formatDays, formatIdr, formatUnit, parseDecimal } from "@/i18n/format";
import { DEFAULT_BUFFER_PCT, MAX_DAYS, type Trip, type TripInput } from "@/trip";
import { Course } from "../_ui/course";
import { DateField, MoneyField, SelectField, StepperField } from "../_ui/fields";
import { useLocale } from "../_ui/locale";
import { Screen } from "../_ui/screen";
import { Breakdown } from "./breakdown";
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

export interface Editing {
  trip: Trip;
  /** Recorded deposits. They count, but are changed on the trip screen. */
  depositsIdr: number;
  renderActions: (trip: TripInput | null) => ReactNode;
}

function fromTrip(trip: Trip): typeof SAMPLE {
  const daily = trip.dailyCostForeign;
  const ours = CITIES.find((city) => city.id === trip.cityId)?.dailyCost;
  const level: CostLevel = ours?.hemat === daily ? "hemat" : "sedang";
  return {
    cityId: trip.cityId,
    level,
    departDate: trip.departDate,
    days: trip.days,
    dailyCostForeign: ours?.[level] === daily ? null : daily,
    flightIdr: trip.flightIdr,
    otherIdr: trip.otherIdr,
    bufferPct: trip.bufferPct,
    capacityIdr: trip.capacityIdrPerDay,
    savedIdr: trip.openingSavedIdr,
    piAmount: Number(trip.piAmount) > 0 ? trip.piAmount.replace(/\.?0+$/, "") : "",
  };
}

/** S-01, and the same form again to change a saved trip. */
export function Planner({ editing }: { editing?: Editing }) {
  const today = useToday();
  const locale = useLocale();
  const [trip, setTrip] = useState(() => (editing ? fromTrip(editing.trip) : SAMPLE));
  const [detailOpen, setDetailOpen] = useState(false);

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
  const savedIdr = trip.savedIdr + (editing?.depositsIdr ?? 0);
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
      savedIdr,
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
    <Screen locale={locale}>
      <section className="flex flex-col gap-4 px-4 pt-2 pb-6">
        <h1 className="text-[1.75rem] leading-tight font-bold">{t(editing ? "edit.open" : "home.question")}</h1>
        <p>{t(editing ? "edit.hint" : "home.sample")}</p>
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
            label={t(editing ? "saving.opening" : "field.saved")}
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
        remainingIdr={parts ? calculateRemaining(parts.targetIdr, savedIdr) : null}
        capacityIdrPerDay={trip.capacityIdr}
        onChange={(piAmount) => change({ piAmount })}
      />

      <footer className="flex flex-col gap-4 px-4 py-6">
        <p>{t("home.mathOnly")}</p>
        {editing ? (
          editing.renderActions(toSave)
        ) : (
          <>
            <SaveTrip locale={locale} t={t} trip={toSave} />
            <Link href="/settings" className="min-h-11 self-start content-center underline underline-offset-4">
              {t("settings.title")}
            </Link>
          </>
        )}
      </footer>
    </Screen>
  );
}
