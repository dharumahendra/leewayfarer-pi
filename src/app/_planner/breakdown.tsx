import type { ReactNode } from "react";
import type { City, CostLevel } from "@/cities";
import type { Rate } from "@/client/rates";
import type { CostParts } from "@/core/plan";
import type { Locale, Translate } from "@/i18n";
import { currencySign, formatDate, formatDays, formatIdr, formatPeriod, formatUnit } from "@/i18n/format";
import { MoneyField, StepperField } from "./fields";
import type { RefreshStep } from "./use-rate";

export const MAX_BUFFER_PCT = 20;
export const DEFAULT_BUFFER_PCT = 5;

const link = "underline underline-offset-4";
const button = "min-h-11 self-start rounded-md border border-line bg-white px-4 disabled:opacity-60";

/** Every link leaves the app, so it opens in a new window. */
function OutLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={link} dir="auto">
      {children}
    </a>
  );
}

function Row(props: { label: string; amount: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 border-t border-strait py-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 font-semibold">
        <p>{props.label}</p>
        <p className="tabular-nums">{props.amount}</p>
      </div>
      {props.children}
    </div>
  );
}

/** Required by the licences of the data: source, date read, licence, and what we changed. */
function CitySource({ city, level, locale, t }: { city: City; level: CostLevel; locale: Locale; t: Translate }) {
  return (
    <div className="flex flex-col gap-2">
      <p>
        {t(`city.level.${level}Hint`)} {t("detail.period", { period: formatPeriod(locale, city.period) })}
      </p>
      {city.notes.map((note) => (
        <p key={note}>{t(`city.note.${note}`)}</p>
      ))}
      <p>{t("city.adapted")}</p>
      <ul className="flex flex-col gap-2">
        {city.sources.map((source) => (
          <li key={source.url}>
            {t("detail.source")}: <OutLink href={source.url}>{source.label}</OutLink>.{" "}
            {t("detail.readOn", { date: formatDate(locale, source.readOn) })} {t("detail.licence")}:{" "}
            <OutLink href={source.licence.url}>{source.licence.label}</OutLink>.
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Breakdown(props: {
  /** Kept by the parent: this component is gone for a moment while the rate of another city loads. */
  open: boolean;
  onToggle: (open: boolean) => void;
  locale: Locale;
  t: Translate;
  city: City;
  level: CostLevel;
  days: number;
  dailyCost: number;
  /** True when the visitor replaced our daily cost. */
  ownDailyCost: boolean;
  otherIdr: number;
  bufferPct: number;
  parts: CostParts;
  rate: Rate;
  refreshStep: RefreshStep;
  onRefresh: () => void;
  onChange: (part: { dailyCostForeign?: number | null; otherIdr?: number; bufferPct?: number }) => void;
}) {
  const { locale, t, city, parts, rate } = props;
  const idr = (value: number) => formatIdr(locale, value);
  const rateDate = formatDate(locale, rate.date, false);

  return (
    <details
      open={props.open}
      onToggle={(event) => props.onToggle(event.currentTarget.open)}
      className="px-4 pt-4"
    >
      <summary className="min-h-11 cursor-pointer content-center font-semibold">{t("detail.open")}</summary>

      <Row label={t("detail.stay", { days: formatDays(locale, props.days) })} amount={idr(parts.foreignIdr)}>
        <MoneyField
          label={t("detail.daily")}
          sign={currencySign(city.currency)}
          value={props.dailyCost}
          locale={locale}
          onChange={(dailyCostForeign) => props.onChange({ dailyCostForeign })}
        />
        {props.ownDailyCost ? (
          <>
            <p>{t("detail.yours")}</p>
            <button type="button" onClick={() => props.onChange({ dailyCostForeign: null })} className={button}>
              {t("detail.reset")}
            </button>
          </>
        ) : (
          <CitySource city={city} level={props.level} locale={locale} t={t} />
        )}
      </Row>

      <Row
        label={t("rate.line", {
          unit: formatUnit(city.currency),
          rate: formatIdr(locale, rate.rate, 2),
          date: rateDate,
        })}
        amount=""
      >
        <p>
          {t("rate.source")}: <OutLink href="https://frankfurter.dev">Frankfurter</OutLink>
        </p>
        <button
          type="button"
          onClick={props.onRefresh}
          disabled={props.refreshStep === "refreshing"}
          className={button}
        >
          {t(props.refreshStep === "refreshing" ? "rate.loading" : "rate.refresh")}
        </button>
        <p role="status">
          {props.refreshStep === "refreshed" && t("rate.refreshed")}
          {props.refreshStep === "failed" && t("rate.refreshFailed", { date: rateDate })}
        </p>
      </Row>

      <Row label={t("detail.flight")} amount={idr(parts.flightIdr)}>
        <p>{t(parts.flightIdr > 0 ? "detail.yours" : "detail.notFilled")}</p>
      </Row>

      <Row label={t("detail.other")} amount={idr(parts.otherIdr)}>
        <MoneyField
          label={t("detail.otherHint")}
          value={props.otherIdr}
          locale={locale}
          onChange={(otherIdr) => props.onChange({ otherIdr })}
        />
        <p>{t(props.otherIdr > 0 ? "detail.yours" : "detail.notFilled")}</p>
      </Row>

      <Row label={t("detail.buffer")} amount={idr(parts.bufferIdr)}>
        <StepperField
          label={t("detail.bufferHint")}
          value={props.bufferPct}
          text={`${props.bufferPct}%`}
          min={0}
          max={MAX_BUFFER_PCT}
          lessLabel={t("detail.bufferLess")}
          moreLabel={t("detail.bufferMore")}
          onChange={(bufferPct) => props.onChange({ bufferPct })}
        />
        <p>{t(props.bufferPct === DEFAULT_BUFFER_PCT ? "detail.ours" : "detail.yours")}</p>
      </Row>

      <Row label={t("plan.target")} amount={idr(parts.targetIdr)} />
    </details>
  );
}
