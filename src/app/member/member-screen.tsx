"use client";

import { useEffect, useRef, useState } from "react";
import { fetchMemberStatus, payMembership } from "@/client/payments";
import { isSignedIn, signInOrExplain, signOut } from "@/client/session";
import { jakartaDate } from "@/core/dates";
import { MEMBER_DAYS } from "@/core/membership";
import { translate, type MessageKey, type Translate } from "@/i18n";
import { formatDate, formatDays, formatNumber } from "@/i18n/format";
import type { MemberOffer, MemberStatus } from "@/order";
import { useLocale } from "../_ui/locale";
import { Screen } from "../_ui/screen";
import { Tabs } from "../_ui/tabs";

type Step = "idle" | "loading" | "waiting" | "finishing";

const BUSY: Record<Exclude<Step, "idle">, MessageKey> = {
  loading: "member.loading",
  waiting: "member.waiting",
  finishing: "member.finishing",
};

/** S-04. The content and the price are visible without signing in. */
export function MemberScreen({ offer }: { offer: MemberOffer }) {
  const locale = useLocale();
  const t: Translate = (key, values) => translate(locale, key, values);
  const [member, setMember] = useState<MemberStatus | null>(null);
  const [step, setStep] = useState<Step>(() => (isSignedIn() ? "loading" : "idle"));
  const [message, setMessage] = useState<MessageKey | null>(null);
  const running = useRef(false); // the button is disabled only after the next render

  useEffect(() => {
    if (!isSignedIn()) return;
    let ignore = false;
    fetchMemberStatus()
      .then(
        (loaded) => !ignore && setMember(loaded),
        () => !ignore && setMessage("member.loadFailed"),
      )
      .finally(() => !ignore && setStep("idle"));
    return () => {
      ignore = true;
    };
  }, []);

  /** `action` returns what to tell the user, or null when the screen already shows it. */
  async function run(first: Step, action: () => Promise<MessageKey | null>) {
    if (running.current) return;
    running.current = true;
    setStep(first);
    setMessage(null);
    setMessage(await action());
    setStep("idle");
    running.current = false;
  }

  /** Also lets our server look for a payment that it missed. */
  async function reload(): Promise<MemberStatus | null> {
    const loaded = await fetchMemberStatus().catch(() => null);
    setMember(loaded);
    return loaded;
  }

  async function open(): Promise<MessageKey | null> {
    const refused = await signInOrExplain();
    if (refused) return refused;
    return (await reload()) ? null : "member.loadFailed";
  }

  async function pay(): Promise<MessageKey | null> {
    const refused = await signInOrExplain();
    if (refused) return refused;
    const paidBefore = member?.orders.length ?? 0;
    const memo = t("member.memo", { days });
    // An error does not prove that nothing was paid, so our server always has the last word.
    const outcome = await payMembership(memo, () => setStep("finishing")).catch((error: unknown) => {
      console.warn("Pi payment failed", error);
      return "failed" as const;
    });
    if (outcome === "cancelled") return null;
    const latest = await reload();
    if (!latest) return outcome === "failed" ? "member.loadFailed" : "member.pending";
    if (latest.pending || latest.orders.length > paidBefore) return null;
    if (outcome === "failed") {
      // Pi refuses a new payment while an old one is open, and names the old one only at sign-in.
      signOut();
      return "member.failed";
    }
    setMember({ ...latest, pending: true }); // The user paid, but Pi does not say so to our server yet.
    return null;
  }

  const days = formatDays(locale, MEMBER_DAYS);
  const day = (iso: string) => formatDate(locale, jakartaDate(new Date(iso)));
  const pi = (amount: string) => formatNumber(locale, Number(amount), 7);
  const busy = step !== "idle";

  function renderStatus() {
    if (!member?.membership.until) return null;
    const { status, until } = member.membership;
    const text: MessageKey = status === "active" ? "member.until" : status === "trial" ? "save.trial" : "member.expired";
    return <p className="text-xl font-semibold">{t(text, { date: day(until) })}</p>;
  }

  function renderAction() {
    const button = "min-h-12 rounded-md bg-white px-4 py-2 font-semibold text-deep disabled:opacity-60";
    if (!member) {
      return (
        <>
          {!busy && !message && <p>{t("member.signIn")}</p>}
          <button type="button" onClick={() => run("loading", open)} disabled={busy} className={button}>
            {t(message === "member.loadFailed" ? "rate.retry" : "trip.signInButton")}
          </button>
        </>
      );
    }
    if (member.pending) {
      return (
        <>
          <p role="status">{t("member.pending")}</p>
          <button type="button" onClick={() => run("loading", open)} disabled={busy} className={button}>
            {t("member.check")}
          </button>
        </>
      );
    }
    if (!offer.open) return <p>{t("member.closed")}</p>;
    return (
      <>
        <p>{t("member.next", { date: day(member.nextUntil) })}</p>
        <p>{t("member.noRefund")}</p>
        {offer.testPi && <p>{t("member.testPi")}</p>}
        <button type="button" onClick={() => run("waiting", pay)} disabled={busy} className={button}>
          {t("member.pay", { amount: pi(offer.amount) })}
        </button>
      </>
    );
  }

  return (
    <Screen locale={locale}>
      <section className="flex flex-col gap-3 px-4 pt-2 pb-5">
        <h1 className="text-[1.75rem] leading-tight font-bold">{t("member.title")}</h1>
        {renderStatus()}
        <ul className="flex list-disc flex-col gap-2 ps-5">
          <li>{t("member.spending")}</li>
          <li>{t("member.rate")}</li>
          <li>{t("member.trips")}</li>
        </ul>
        <p>{t("member.free")}</p>
      </section>

      <section className="flex flex-col gap-4 bg-deep px-4 py-6 text-white">
        <p className="text-2xl font-bold">{t("member.price", { amount: pi(offer.amount), days })}</p>
        {renderAction()}
        <p role="status" className="empty:hidden">
          {step !== "idle" ? t(BUSY[step]) : message && t(message)}
        </p>
      </section>

      {member && (
        <section className="px-4 py-6">
          <h2 className="pb-2 text-xl font-semibold">{t("member.history")}</h2>
          {member.orders.length === 0 ? (
            <p>{t("member.historyEmpty")}</p>
          ) : (
            <ul>
              {member.orders.map((order) => (
                <li key={order.id} className="flex items-center gap-3 border-t border-strait py-3">
                  <span className="flex-1">
                    {day(order.paidAt)}
                    <br />
                    {t("member.memo", { days })}
                  </span>
                  <span className="tabular-nums">{t("member.amount", { amount: pi(order.amount) })}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      <Tabs t={t} />
    </Screen>
  );
}
