import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ApiError, signInOrExplain } from "@/client/session";
import { fetchTrips, saveTrip } from "@/client/trips";
import { CITIES } from "@/cities";
import type { Locale, MessageKey, Translate } from "@/i18n";
import { formatDate } from "@/i18n/format";
import type { TripInput, TripSummary } from "@/trip";

type Step = "idle" | "signingIn" | "saving" | "opening";

/** Saves what is on the screen (FR-ACC-03), or opens a trip that was saved before. Both sign in when needed. */
export function SaveTrip(props: {
  locale: Locale;
  t: Translate;
  /** Null while the departure date is not usable. */
  trip: TripInput | null;
}) {
  const { locale, t, trip } = props;
  const router = useRouter();
  const [step, setStep] = useState<Step>("idle");
  const [message, setMessage] = useState<MessageKey | null>(null);
  const [choices, setChoices] = useState<TripSummary[]>([]);
  const running = useRef(false); // the buttons are disabled only after the next render

  /** `action` returns a message, or null when it leaves this screen. Then the buttons stay disabled. */
  async function run(action: () => Promise<MessageKey | null>) {
    if (running.current) return;
    running.current = true;
    setMessage(null);
    setChoices([]);
    const outcome = await action();
    if (!outcome) return;
    setMessage(outcome);
    setStep("idle");
    running.current = false;
  }

  async function save(): Promise<MessageKey | null> {
    if (!trip) return "plan.datePassed";
    setStep("signingIn");
    const problem = await signInOrExplain();
    if (problem) return problem;
    setStep("saving");
    try {
      const saved = await saveTrip(trip);
      router.push(`/trip/${saved.trip.id}`);
      return null;
    } catch (error) {
      return error instanceof ApiError && error.status === 402 ? "save.limit" : "save.failed";
    }
  }

  async function open(): Promise<MessageKey | null> {
    setStep("signingIn");
    const problem = await signInOrExplain();
    if (problem) return problem;
    setStep("opening");
    try {
      const { trips } = await fetchTrips();
      const [first] = trips;
      if (!first) return "trip.none";
      if (trips.length > 1) {
        setChoices(trips);
        return "trip.choose";
      }
      router.push(`/trip/${first.id}`);
      return null;
    } catch {
      return "trip.loadFailed";
    }
  }

  const label: MessageKey =
    step === "signingIn"
      ? "signIn.loading"
      : step === "saving"
        ? "save.loading"
        : step === "opening"
          ? "trip.loading"
          : "save.button";

  return (
    <>
      <button
        type="button"
        onClick={() => run(save)}
        disabled={step !== "idle"}
        className="min-h-12 rounded-md bg-deep px-4 py-2 font-semibold text-white disabled:opacity-60"
      >
        {t(label)}
      </button>
      <button
        type="button"
        onClick={() => run(open)}
        disabled={step !== "idle"}
        className="min-h-11 px-4 underline underline-offset-4 disabled:opacity-60"
      >
        {t("trip.open")}
      </button>
      <p role="status" className="min-h-6">
        {message && t(message)}
      </p>
      {message === "save.limit" && (
        <Link href="/member" className="min-h-11 content-center self-start underline underline-offset-4">
          {t("member.open")}
        </Link>
      )}
      {choices.length > 0 && (
        <ul className="flex flex-col gap-2">
          {choices.map((choice) => (
            <li key={choice.id}>
              <button
                type="button"
                onClick={() => router.push(`/trip/${choice.id}`)}
                className="flex min-h-12 w-full items-center justify-between gap-3 rounded-md border border-line bg-white px-3 text-start"
              >
                <span>
                  <span className="font-semibold">
                    {CITIES.find((city) => city.id === choice.cityId)?.name[locale] ?? choice.cityId}
                  </span>{" "}
                  {formatDate(locale, choice.departDate)}
                </span>
                <span className="tabular-nums">{choice.percent}%</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
