import Link from "next/link";
import type { MessageKey, Translate } from "@/i18n";

// Remembered while the app is open, so "Plan" returns to the trip the user was looking at.
let lastTripId: string | null = null;

export function rememberTrip(id: string | null) {
  lastTripId = id;
}

export function Tabs({ t, current }: { t: Translate; current?: "trip" | "entries" }) {
  const tabs: { id: "trip" | "entries"; label: MessageKey; href: string }[] = [
    { id: "trip", label: "tab.trip", href: lastTripId ? `/trip/${lastTripId}` : "/" },
    { id: "entries", label: "tab.entries", href: "/entries" },
  ];
  return (
    <nav className="sticky bottom-0 mt-auto flex border-t border-line bg-white">
      {tabs.map((tab) => (
        <Link
          key={tab.id}
          href={tab.href}
          aria-current={tab.id === current ? "page" : undefined}
          className="min-h-14 flex-1 content-center border-t-4 border-transparent text-center aria-[current]:border-deep aria-[current]:font-semibold"
        >
          {t(tab.label)}
        </Link>
      ))}
    </nav>
  );
}
