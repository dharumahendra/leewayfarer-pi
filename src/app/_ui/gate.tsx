import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { isSignedIn, signInOrExplain } from "@/client/session";
import type { Locale, MessageKey, Translate } from "@/i18n";
import { Screen } from "./screen";

/**
 * Loads what a signed-in screen needs. After opening an address directly there is no session yet,
 * and Pi may only be asked after a tap, so it starts with a sign-in button.
 */
export function Gate<T>(props: {
  locale: Locale;
  t: Translate;
  texts: { signIn: MessageKey; loading: MessageKey };
  /** Must keep the same identity between renders. */
  load: () => Promise<T>;
  explain: (error: unknown) => MessageKey;
  children: (value: T, setValue: (value: T) => void) => ReactNode;
}) {
  const { t, load, explain } = props;
  const [value, setValue] = useState<T | null>(null);
  const [loading, setLoading] = useState(isSignedIn);
  const [problem, setProblem] = useState<MessageKey | null>(null);

  useEffect(() => {
    if (!isSignedIn()) return;
    let ignore = false;
    load()
      .then(
        (loaded) => !ignore && setValue(() => loaded),
        (error: unknown) => !ignore && setProblem(explain(error)),
      )
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, [load, explain]);

  async function handleOpen() {
    setLoading(true);
    setProblem(null);
    const refused = await signInOrExplain();
    if (refused) {
      setProblem(refused);
    } else {
      await load().then(
        (loaded) => setValue(() => loaded),
        (error: unknown) => setProblem(explain(error)),
      );
    }
    setLoading(false);
  }

  if (value !== null) return props.children(value, (next) => setValue(() => next));

  return (
    <Screen locale={props.locale}>
      <section className="flex flex-col items-start gap-4 px-4 py-6">
        <p role="status">{t(loading ? props.texts.loading : (problem ?? props.texts.signIn))}</p>
        {!loading && problem !== "trip.notFound" && (
          <button
            type="button"
            onClick={handleOpen}
            className="min-h-12 rounded-md bg-deep px-4 py-2 font-semibold text-white"
          >
            {t(isSignedIn() ? "rate.retry" : "trip.signInButton")}
          </button>
        )}
        {!loading && (
          <Link href="/" className="min-h-11 content-center underline underline-offset-4">
            {t("trip.new")}
          </Link>
        )}
      </section>
    </Screen>
  );
}
