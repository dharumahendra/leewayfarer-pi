"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CITIES } from "@/cities";
import { ApiError, signInOrExplain } from "@/client/session";
import { addSaving, changeSaving, deleteSaving, fetchTrip, refreshTripRate } from "@/client/trips";
import { daysBetween, jakartaDate } from "@/core/dates";
import { translate, type Locale, type MessageKey, type Translate } from "@/i18n";
import { formatDate, formatDays, formatIdr, formatNumber, formatUnit } from "@/i18n/format";
import type { TripDetail } from "@/trip";
import { BonusBox } from "../../_ui/bonus-box";
import { Gate } from "../../_ui/gate";
import { useLocale } from "../../_ui/locale";
import { Screen } from "../../_ui/screen";
import { rememberTrip, Tabs } from "../../_ui/tabs";
import { EditTrip } from "./edit-trip";
import { Progress } from "./progress";
import { SavingForm } from "./saving-form";
import { SpendingBox } from "./spending-box";

const loadProblem = (error: unknown): MessageKey =>
  error instanceof ApiError && error.status === 404 ? "trip.notFound" : "trip.loadFailed";

/** S-02. */
export function TripScreen({ id }: { id: string }) {
  const locale = useLocale();
  const t: Translate = (key, values) => translate(locale, key, values);
  const load = useCallback(() => fetchTrip(id), [id]);
  return (
    <Gate
      locale={locale}
      t={t}
      texts={{ signIn: "trip.signIn", loading: "trip.loading" }}
      load={load}
      explain={loadProblem}
    >
      {(detail, setDetail) => <Trip locale={locale} t={t} detail={detail} onChange={setDetail} />}
    </Gate>
  );
}

function Trip(props: {
  locale: Locale;
  t: Translate;
  detail: TripDetail;
  onChange: (detail: TripDetail) => void;
}) {
  const { locale, t, detail } = props;
  const { trip, plan, today, readOnly } = detail;
  const idr = (value: number) => formatIdr(locale, value);
  const [planOpen, setPlanOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [rateStep, setRateStep] = useState<MessageKey | "refreshing" | null>(null);

  useEffect(() => rememberTrip(trip.id), [trip.id]);

  function showPlan(open: boolean) {
    setPlanOpen(open);
    window.scrollTo(0, 0);
  }

  /** Every change answers with the whole new summary, so the numbers move without loading the page again. */
  async function change(request: () => Promise<TripDetail>, failed: MessageKey): Promise<MessageKey | null> {
    const refused = await signInOrExplain();
    if (refused) return refused;
    try {
      props.onChange(await request());
      return null;
    } catch {
      return failed;
    }
  }

  async function handleRefresh() {
    setRateStep("refreshing");
    setRateStep((await change(() => refreshTripRate(trip.id), "rate.refreshFailed")) ?? "rate.refreshed");
  }

  const city = CITIES.find((option) => option.id === trip.cityId)?.name[locale] ?? trip.cityId;
  const daysLeft = daysBetween(today, trip.departDate);
  const date = formatDate(locale, trip.departDate);
  const suggested = plan.status === "active" ? plan.neededPerDayIdr : trip.capacityIdrPerDay;
  const { status, until } = detail.membership;

  function renderToday() {
    if (plan.status === "reached") return <p className="text-2xl font-bold">{t("plan.reached")}</p>;
    if (plan.status === "date_passed") return <p className="text-xl font-semibold">{t("trip.departed")}</p>;
    return (
      <div>
        <p>{t("trip.today")}</p>
        <p className="text-[2.5rem] leading-tight font-bold tabular-nums">{idr(plan.neededPerDayIdr)}</p>
        {detail.savedTodayIdr > 0 && <p>{t("trip.todayDone", { amount: idr(detail.savedTodayIdr) })}</p>}
      </div>
    );
  }

  function renderForecast() {
    if (plan.status !== "active" || !plan.forecast) return null;
    const { daysToReach, daysLate } = plan.forecast;
    const outcome: MessageKey = daysLate > 0 ? "plan.late" : daysLate < 0 ? "plan.early" : "plan.onTime";
    const values = { reach: formatDays(locale, daysToReach), gap: formatDays(locale, Math.abs(daysLate)) };
    return (
      <div>
        <p className="font-semibold">{t(outcome, values)}</p>
        <p>{t("trip.pace", { amount: idr(trip.capacityIdrPerDay) })}</p>
      </div>
    );
  }

  if (planOpen) {
    return (
      <EditTrip
        locale={locale}
        t={t}
        detail={detail}
        onSaved={(saved) => {
          props.onChange(saved);
          setRateStep(null);
          showPlan(false);
        }}
        onCancel={() => showPlan(false)}
      />
    );
  }

  return (
    <Screen locale={locale}>
      <section className="px-4 pt-2 pb-5">
        <h1 className="text-[1.75rem] leading-tight font-bold">{city}</h1>
        <p>
          {daysLeft > 0
            ? t("trip.daysLeft", { days: formatDays(locale, daysLeft), date })
            : t("plan.departLabel", { date })}
        </p>
        {readOnly && (
          <div className="mt-3 flex flex-col items-start rounded-md border border-line bg-white px-4 pt-3 pb-1">
            <p>{t("trip.readOnly")}</p>
            <Link href="/member" className="min-h-11 content-center underline underline-offset-4">
              {t("member.open")}
            </Link>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-5 bg-deep px-4 py-6 text-white">
        <div aria-live="polite" className="flex flex-col gap-5">
          {renderToday()}
          <div className="flex flex-col gap-2">
            <Progress percent={plan.percent} />
            <p className="text-xl font-semibold tabular-nums">{t("trip.percent", { percent: formatNumber(locale, plan.percent) })}</p>
            <p>{t("trip.savedOf", { saved: idr(detail.savedIdr), target: idr(detail.targetIdr) })}</p>
            {trip.flightIdr === 0 && <p>{t("trip.withoutTicket")}</p>}
          </div>
          {renderForecast()}
        </div>
        {readOnly ? null : adding ? (
          <SavingForm
            locale={locale}
            t={t}
            initial={{ amountIdr: suggested, date: today }}
            today={today}
            onSave={(input) => change(() => addSaving(trip.id, input), "save.failed")}
            onClose={() => setAdding(false)}
          />
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="min-h-12 rounded-md bg-white px-4 py-2 font-semibold text-deep"
          >
            {t("saving.add")}
          </button>
        )}
      </section>

      {/* A trip that is read-only already explains what a membership does. */}
      {!readOnly && <SpendingBox locale={locale} t={t} spending={detail.spending} />}

      <section className="px-4 py-6">
        <h2 className="pb-2 text-xl font-semibold">{t("saving.list")}</h2>
        <ul>
          {detail.savings.map((saving) => (
            <li key={saving.id} className="border-t border-strait py-2">
              {editing === saving.id ? (
                <SavingForm
                  locale={locale}
                  t={t}
                  initial={{ amountIdr: saving.amountIdr, date: saving.date }}
                  today={today}
                  onSave={(input) => change(() => changeSaving(saving.id, input), "save.failed")}
                  onDelete={() => change(() => deleteSaving(saving.id), "saving.deleteFailed")}
                  onClose={() => setEditing(null)}
                />
              ) : (
                <div className="flex items-center gap-3">
                  <span className="flex-1">{formatDate(locale, saving.date)}</span>
                  <span className="tabular-nums">{idr(saving.amountIdr)}</span>
                  {!readOnly && (
                    <button
                      type="button"
                      onClick={() => setEditing(saving.id)}
                      className="min-h-11 min-w-11 underline underline-offset-4"
                    >
                      {t("saving.edit")}
                    </button>
                  )}
                </div>
              )}
            </li>
          ))}
          <li className="flex min-h-11 items-center justify-between gap-3 border-t border-strait py-2">
            <span>{t("saving.opening")}</span>
            <span className="tabular-nums">{idr(trip.openingSavedIdr)}</span>
          </li>
        </ul>
      </section>

      {Number(trip.piAmount) > 0 && plan.status !== "reached" && (
        <section className="px-4 pb-6">
          <BonusBox
            locale={locale}
            t={t}
            piAmount={Number(trip.piAmount)}
            remainingIdr={plan.remainingIdr}
            capacityIdrPerDay={trip.capacityIdrPerDay}
          />
        </section>
      )}

      <section className="flex flex-col items-start gap-2 px-4 pb-6">
        <p>
          {t("rate.line", {
            unit: formatUnit(trip.currency),
            rate: formatIdr(locale, trip.rate, 2),
            date: formatDate(locale, trip.rateDate, false),
          })}
        </p>
        {!readOnly && (
          <button
            type="button"
            onClick={handleRefresh}
            disabled={rateStep === "refreshing"}
            className="min-h-11 rounded-md border border-line bg-white px-4 disabled:opacity-60"
          >
            {t(rateStep === "refreshing" ? "rate.loading" : "rate.refresh")}
          </button>
        )}
        <p role="status" className="empty:hidden">
          {rateStep &&
            rateStep !== "refreshing" &&
            t(rateStep, { date: formatDate(locale, trip.rateDate, false) })}
        </p>
      </section>

      <footer className="flex flex-col items-start gap-3 px-4 pb-6">
        {status === "trial" && until && (
          <p>{t("save.trial", { date: formatDate(locale, jakartaDate(new Date(until))) })}</p>
        )}
        <p>{t("home.mathOnly")}</p>
        {!readOnly && (
          <button type="button" onClick={() => showPlan(true)} className="min-h-11 underline underline-offset-4">
            {t("edit.open")}
          </button>
        )}
        <Link href="/" className="min-h-11 content-center underline underline-offset-4">
          {t("trip.new")}
        </Link>
        <Link href="/member" className="min-h-11 content-center underline underline-offset-4">
          {t("member.title")}
        </Link>
        <Link href="/settings" className="min-h-11 content-center underline underline-offset-4">
          {t("settings.title")}
        </Link>
      </footer>
      <Tabs t={t} current="trip" />
    </Screen>
  );
}
