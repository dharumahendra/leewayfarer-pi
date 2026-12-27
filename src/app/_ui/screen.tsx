import type { ReactNode } from "react";
import { isRtl, LOCALES, translate, type Locale } from "@/i18n";
import { setLocale } from "./locale";

/** The frame of every screen: reading direction, width, name, and language choice. */
export function Screen({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <main lang={locale} dir={isRtl(locale) ? "rtl" : "ltr"} className="mx-auto flex min-h-dvh max-w-md flex-col">
      <header className="flex items-center justify-between px-4 pt-2">
        <p className="font-semibold">Leewayfarer</p>
        <select
          aria-label={translate(locale, "language.label")}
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
      {children}
    </main>
  );
}
