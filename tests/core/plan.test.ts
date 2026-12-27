import { describe, expect, it } from "vitest";
import { addDays, daysBetween, daysInMonth, jakartaDate } from "@/core/dates";
import { calculatePiBonus } from "@/core/pi-bonus";
import { calculateCostParts, calculatePercent, calculatePlan, calculateRemaining, calculateTarget, shouldSendRateAlert, simulateRate } from "@/core/plan";

// Example A in docs/08-calculation-rules.md.
const cost = {
  dailyCostForeign: 8_000,
  days: 5,
  rate: 113.76,
  flightIdr: 4_500_000,
  otherIdr: 473_000,
  bufferPct: 5,
};
const plan = {
  targetIdr: 10_000_000,
  savedIdr: 2_000_000,
  capacityIdrPerDay: 50_000,
  today: "2026-12-27",
  departDate: "2027-06-05",
};

describe("target", () => {
  it("matches example A", () => {
    expect(calculateTarget(cost)).toBe(10_000_000);
  });

  it("does not jump a step because of floating point noise", () => {
    // 1_100_000 * 1.1 is 1_210_000.0000000002 in binary floating point.
    const flat = { ...cost, dailyCostForeign: 0, otherIdr: 0 };
    expect(calculateTarget({ ...flat, flightIdr: 1_100_000, bufferPct: 10 })).toBe(1_210_000);
  });

  it("matches the 5% rate simulation", () => {
    const targetIdr = calculateTarget({ ...cost, rate: simulateRate(cost.rate, 5) });
    expect(targetIdr).toBe(10_239_000);
    expect(calculatePlan({ ...plan, targetIdr })).toMatchObject({ neededPerDayIdr: 51_500 });
  });
});

describe("plan", () => {
  it("matches example A", () => {
    expect(calculatePlan(plan)).toEqual({
      status: "active",
      percent: 20,
      remainingIdr: 8_000_000,
      daysLeft: 160,
      neededPerDayIdr: 50_000,
      forecast: { daysToReach: 160, reachDate: "2027-06-05", daysLate: 0 },
    });
  });

  it("has no forecast when capacity is zero", () => {
    expect(calculatePlan({ ...plan, capacityIdrPerDay: 0 })).toMatchObject({
      status: "active",
      neededPerDayIdr: 50_000,
      forecast: null,
    });
  });

  it("is reached when nothing remains, even with extra savings", () => {
    expect(calculatePlan({ ...plan, savedIdr: 12_000_000 })).toMatchObject({ status: "reached", percent: 100 });
  });

  it.each(["2026-12-27", "2026-12-01"])("asks for a new date when departing %s", (departDate) => {
    expect(calculatePlan({ ...plan, departDate })).toMatchObject({ status: "date_passed" });
  });

  it("rounds the percentage down", () => {
    expect(calculatePercent(9_999_999, 10_000_000)).toBe(99);
  });
});

describe("rate alert", () => {
  const base = {
    targetIdr: 10_200_000,
    alertBaseTargetIdr: 10_000_000,
    lastAlertDate: null,
    today: "2027-01-10",
    thresholdPct: 2,
  };

  it("fires at the threshold, in both directions", () => {
    expect(shouldSendRateAlert(base)).toBe(true);
    expect(shouldSendRateAlert({ ...base, targetIdr: 9_800_000 })).toBe(true);
    expect(shouldSendRateAlert({ ...base, targetIdr: 10_199_000 })).toBe(false);
  });

  it("waits more than three days after the last one", () => {
    expect(shouldSendRateAlert({ ...base, lastAlertDate: "2027-01-07" })).toBe(false);
    expect(shouldSendRateAlert({ ...base, lastAlertDate: "2027-01-06" })).toBe(true);
  });
});

describe("Pi bonus", () => {
  const fetchedAt = new Date("2026-12-27T08:00:00Z");
  const bonus = {
    piAmount: 500,
    piPriceIdr: 1_050.04,
    pricedAt: fetchedAt,
    now: fetchedAt,
    remainingIdr: 8_000_000,
    capacityIdrPerDay: 50_000,
  };

  it("matches example A", () => {
    expect(calculatePiBonus(bonus)).toMatchObject({ status: "shown", valueIdr: 525_000, daysSaved: 10 });
  });

  it("is hidden once the price is older than 48 hours", () => {
    const at = (hours: number) => new Date(fetchedAt.getTime() + hours * 3_600_000);
    expect(calculatePiBonus({ ...bonus, now: at(48) }).status).toBe("shown");
    expect(calculatePiBonus({ ...bonus, now: at(48.01) })).toEqual({ status: "hidden", reason: "price_stale" });
  });

  it("never saves more days than are left", () => {
    expect(calculatePiBonus({ ...bonus, piAmount: 1_000_000 })).toMatchObject({ daysSaved: 160 });
  });

  it("shows only the value when capacity is zero", () => {
    expect(calculatePiBonus({ ...bonus, capacityIdrPerDay: 0 })).toMatchObject({ valueIdr: 525_000, daysSaved: null });
  });
});

describe("dates", () => {
  it("uses the Jakarta calendar day", () => {
    expect(jakartaDate(new Date("2026-12-27T16:59:59Z"))).toBe("2026-12-27");
    expect(jakartaDate(new Date("2026-12-27T17:00:00Z"))).toBe("2026-12-28");
  });

  it("counts across months and leap years", () => {
    expect(daysBetween("2026-12-27", "2027-06-05")).toBe(160);
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(daysInMonth("2027-02-10")).toBe(28);
  });

  it("rejects impossible dates", () => {
    expect(() => daysBetween("2027-02-30", "2027-03-01")).toThrow(RangeError);
  });
});

describe("cost parts", () => {
  const cost = { dailyCostForeign: 8_000, days: 5, rate: 113.76, flightIdr: 4_500_000, otherIdr: 473_000, bufferPct: 5 };

  it("splits example A", () => {
    expect(calculateCostParts(cost)).toEqual({
      foreignIdr: 4_550_400,
      flightIdr: 4_500_000,
      otherIdr: 473_000,
      bufferIdr: 476_600,
      targetIdr: 10_000_000,
    });
  });

  it.each([0, 5, 20])("always adds up to the target, with a buffer of %d%%", (bufferPct) => {
    for (const rate of [113.76, 557.49, 14_180.333]) {
      const parts = calculateCostParts({ ...cost, dailyCostForeign: 157, rate, bufferPct });
      expect(parts.foreignIdr + parts.flightIdr + parts.otherIdr + parts.bufferIdr).toBe(parts.targetIdr);
      expect(parts.bufferIdr).toBeGreaterThanOrEqual(0);
    }
  });
});

it("never reports a negative amount left to save", () => {
  expect(calculateRemaining(10_000_000, 2_000_000)).toBe(8_000_000);
  expect(calculateRemaining(10_000_000, 12_000_000)).toBe(0);
});
