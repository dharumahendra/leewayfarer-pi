import { useRef, useState } from "react";
import { isPiEnvironment, TooManyAttemptsError } from "@/client/pi";
import { ensureSignedIn, saveTrip, TripLimitError } from "@/client/trips";
import { jakartaDate } from "@/core/dates";
import type { Locale, MessageKey, Translate } from "@/i18n";
import { formatDate } from "@/i18n/format";
import type { TripInput } from "@/trip";

type SaveState =
  | { step: "idle" | "signingIn" | "saving" }
  | { step: "done"; username: string; saved: TripInput; trialUntil: Date | null }
  | { step: "failed"; message: MessageKey };

/** Signs in when needed, then saves what is on the screen (FR-ACC-03). */
export function SaveTrip(props: {
  locale: Locale;
  t: Translate;
  cityName: (cityId: string) => string;
  /** Null while the departure date is not usable. */
  trip: TripInput | null;
}) {
  const { locale, t, trip } = props;
  const [state, setState] = useState<SaveState>({ step: "idle" });
  const running = useRef(false); // the button is disabled only after the next render
  const fail = (message: MessageKey) => setState({ step: "failed", message });

  async function handleClick() {
    if (running.current) return;
    running.current = true;
    await handleSave().finally(() => (running.current = false));
  }

  async function handleSave() {
    if (!trip) return fail("plan.datePassed");
    if (!isPiEnvironment()) return fail("signIn.openInPiBrowser");

    setState({ step: "signingIn" });
    let signedIn;
    try {
      signedIn = await ensureSignedIn();
    } catch (error) {
      return fail(error instanceof TooManyAttemptsError ? "signIn.tooMany" : "signIn.failed");
    }

    setState({ step: "saving" });
    try {
      const { status, until } = await saveTrip(signedIn, trip);
      const trialUntil = status === "trial" ? until : null;
      setState({ step: "done", username: signedIn.user.username, saved: trip, trialUntil });
    } catch (error) {
      fail(error instanceof TripLimitError ? "save.limit" : "save.failed");
    }
  }

  const busy = state.step === "signingIn" || state.step === "saving";
  const label: MessageKey =
    state.step === "signingIn" ? "signIn.loading" : state.step === "saving" ? "save.loading" : "save.button";

  return (
    <>
      {state.step !== "done" && (
        <button
          type="button"
          onClick={handleClick}
          disabled={busy}
          className="min-h-12 rounded-md bg-deep px-4 py-2 font-semibold text-white disabled:opacity-60"
        >
          {t(label)}
        </button>
      )}
      <div role="status" className="flex min-h-6 flex-col gap-1">
        {state.step === "done" && (
          <p className="font-semibold">
            {t("save.done", {
              username: state.username,
              city: props.cityName(state.saved.cityId),
              date: formatDate(locale, state.saved.departDate),
            })}
          </p>
        )}
        {state.step === "done" && state.trialUntil && (
          <p>{t("save.trial", { date: formatDate(locale, jakartaDate(state.trialUntil)) })}</p>
        )}
        {state.step === "failed" && <p>{t(state.message)}</p>}
      </div>
    </>
  );
}
