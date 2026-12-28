"use client";

import Link from "next/link";
import { useState } from "react";
import { fetchAccount } from "@/client/account";
import { translate, type MessageKey, type Translate } from "@/i18n";
import { Gate } from "../_ui/gate";
import { useLocale } from "../_ui/locale";
import { Screen } from "../_ui/screen";
import { rememberTrip, Tabs } from "../_ui/tabs";
import { DeleteAccount } from "./delete-account";

const explain = (): MessageKey => "settings.failed";

/** S-06. Notifications come with T-53, and the privacy policy with T-73. */
export function SettingsScreen() {
  const locale = useLocale();
  const t: Translate = (key, values) => translate(locale, key, values);
  const [deleted, setDeleted] = useState(false);

  if (deleted) {
    return (
      <Screen locale={locale}>
        <section className="flex flex-col items-start gap-4 px-4 py-6">
          <p role="status">{t("account.done")}</p>
          <Link href="/" className="min-h-11 content-center underline underline-offset-4">
            {t("trip.new")}
          </Link>
        </section>
      </Screen>
    );
  }

  return (
    <Gate
      locale={locale}
      t={t}
      texts={{ signIn: "settings.signIn", loading: "settings.loading" }}
      load={fetchAccount}
      explain={explain}
    >
      {({ user }) => (
        <Screen locale={locale}>
          <section className="flex flex-col gap-1 px-4 pt-2 pb-6">
            <h1 className="text-[1.75rem] leading-tight font-bold">{t("settings.title")}</h1>
            <p className="break-words">{t("settings.account", { username: user.username })}</p>
          </section>
          <DeleteAccount
            t={t}
            onDeleted={() => {
              rememberTrip(null);
              setDeleted(true);
            }}
          />
          <Tabs t={t} />
        </Screen>
      )}
    </Gate>
  );
}
