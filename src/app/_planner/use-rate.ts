import { useEffect, useState } from "react";
import { fetchRate, type Rate } from "@/client/rates";
import type { Currency } from "@/currencies";

export type RefreshStep = "idle" | "refreshing" | "refreshed" | "failed";

/** The rate of one currency. `refresh` keeps the old rate when the new one cannot be fetched. */
export function useRate(currency: Currency) {
  const [results, setResults] = useState<Partial<Record<Currency, Rate | "failed">>>({});
  const [lastRefresh, setLastRefresh] = useState<{ currency: Currency; step: RefreshStep } | null>(null);
  const result = results[currency];

  useEffect(() => {
    if (result) return;
    let ignore = false;
    const store = (value: Rate | "failed") => {
      if (!ignore) setResults((all) => ({ ...all, [currency]: value }));
    };
    fetchRate(currency).then(store, () => store("failed"));
    return () => {
      ignore = true;
    };
  }, [currency, result]);

  async function refresh() {
    setLastRefresh({ currency, step: "refreshing" });
    try {
      const latest = await fetchRate(currency);
      setResults((all) => ({ ...all, [currency]: latest }));
      setLastRefresh({ currency, step: "refreshed" });
    } catch {
      setLastRefresh({ currency, step: "failed" });
    }
  }

  return {
    rate: result === "failed" ? null : result,
    failed: result === "failed",
    retry: () => setResults((all) => ({ ...all, [currency]: undefined })),
    refresh,
    refreshStep: lastRefresh?.currency === currency ? lastRefresh.step : ("idle" as RefreshStep),
  };
}
