import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { CITIES } from "@/cities";
import { signInOrExplain } from "@/client/session";
import { changeTrip, deleteTrip } from "@/client/trips";
import type { Locale, MessageKey, Translate } from "@/i18n";
import type { TripDetail, TripInput } from "@/trip";
import { Planner } from "../../_planner/planner";
import { rememberTrip } from "../../_ui/tabs";

/** The first screen again, filled with a saved trip. */
export function EditTrip(props: {
  locale: Locale;
  t: Translate;
  detail: TripDetail;
  onSaved: (detail: TripDetail) => void;
  onCancel: () => void;
}) {
  const { locale, t } = props;
  const { trip, savedIdr } = props.detail;
  const router = useRouter();
  const [step, setStep] = useState<"idle" | "asking" | "busy">("idle");
  const [message, setMessage] = useState<MessageKey | null>(null);
  const running = useRef(false); // the buttons are disabled only after the next render

  async function run(action: () => Promise<void>, failed: MessageKey) {
    if (running.current) return;
    running.current = true;
    setStep("busy");
    setMessage(null);
    const refused = await signInOrExplain();
    try {
      if (!refused) return await action();
      setMessage(refused);
    } catch {
      setMessage(failed);
    }
    setStep("idle");
    running.current = false;
  }

  function handleSave(input: TripInput | null) {
    if (!input) return setMessage("plan.datePassed");
    void run(async () => props.onSaved(await changeTrip(trip.id, input)), "save.failed");
  }

  const handleDelete = () =>
    run(async () => {
      await deleteTrip(trip.id);
      rememberTrip(null);
      router.push("/");
    }, "saving.deleteFailed");

  const city = CITIES.find((option) => option.id === trip.cityId)?.name[locale] ?? trip.cityId;
  const plain = "min-h-11 px-4 underline underline-offset-4 disabled:opacity-60";
  const busy = step === "busy";

  return (
    <Planner
      editing={{
        trip,
        depositsIdr: savedIdr - trip.openingSavedIdr,
        renderActions: (input) => (
          <>
            <button
              type="button"
              onClick={() => handleSave(input)}
              disabled={busy}
              className="min-h-12 rounded-md bg-deep px-4 py-2 font-semibold text-white disabled:opacity-60"
            >
              {t(busy ? "save.loading" : "edit.save")}
            </button>
            <button type="button" onClick={props.onCancel} disabled={busy} className={plain}>
              {t("saving.cancel")}
            </button>
            <p role="status" className="empty:hidden">
              {message && t(message)}
            </p>
            {step === "asking" ? (
              <div role="group" className="flex flex-col gap-3 rounded-md border border-port p-4">
                <p>{t("edit.deleteAsk", { city })}</p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="min-h-11 rounded-md bg-port px-4 font-semibold text-white"
                  >
                    {t("edit.deleteYes")}
                  </button>
                  <button type="button" onClick={() => setStep("idle")} className={plain}>
                    {t("saving.cancel")}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setStep("asking")}
                disabled={busy}
                className={`${plain} text-port`}
              >
                {t("edit.delete")}
              </button>
            )}
          </>
        ),
      }}
    />
  );
}
