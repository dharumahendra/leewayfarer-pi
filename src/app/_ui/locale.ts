import { useSyncExternalStore } from "react";
import { pickLocale, type Locale } from "@/i18n";

// Lives outside the screens, so the chosen language stays when the user moves to another screen.
let chosen: Locale | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function setLocale(locale: Locale) {
  chosen = locale;
  for (const listener of listeners) listener();
}

/** The chosen language, or the one of the browser. Pages are prerendered in Indonesian. */
export const useLocale = () =>
  useSyncExternalStore<Locale>(subscribe, () => chosen ?? pickLocale(navigator.languages), () => "id");
