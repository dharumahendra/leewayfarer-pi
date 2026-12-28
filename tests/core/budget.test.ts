import { describe, expect, it } from "vitest";
import { calculateDailyBudget, calculateSpending, forecastPace, type LoggedEntry } from "@/core/budget";
import { addDays } from "@/core/dates";
import { calculatePlan } from "@/core/plan";

// Example B in docs/08-calculation-rules.md, in a 30-day month.
const budget = {
  recurringIncomeIdr: 6_500_000,
  otherIncomeIdr: 0,
  recurringExpenseIdr: 2_500_000,
  neededPerDayIdr: 50_000,
  spentBeforeTodayIdr: 900_000,
  spentTodayIdr: 0,
  today: "2027-04-11",
};

describe("daily budget", () => {
  it("matches example B", () => {
    expect(calculateDailyBudget(budget)).toEqual({ status: "ok", limitIdr: 80_000, leftTodayIdr: 80_000 });
  });

  it("subtracts what was spent today from today's limit only", () => {
    expect(calculateDailyBudget({ ...budget, spentTodayIdr: 55_000 })).toEqual({
      status: "ok",
      limitIdr: 80_000,
      leftTodayIdr: 25_000,
    });
  });

  it("gives the limit of tomorrow when today is used up (example B, continued)", () => {
    expect(calculateDailyBudget({ ...budget, spentTodayIdr: 100_000 })).toEqual({ status: "used_up", tomorrowIdr: 78_000 });
    expect(calculateDailyBudget({ ...budget, spentTodayIdr: 80_000 })).toEqual({ status: "used_up", tomorrowIdr: 80_000 });
  });

  it("has no tomorrow on the last day of the month", () => {
    const lastDay = { ...budget, today: "2027-04-30", spentBeforeTodayIdr: 2_400_000 };
    expect(calculateDailyBudget(lastDay)).toEqual({ status: "ok", limitIdr: 100_000, leftTodayIdr: 100_000 });
    expect(calculateDailyBudget({ ...lastDay, spentTodayIdr: 100_000 })).toEqual({ status: "used_up", tomorrowIdr: null });
    expect(calculateDailyBudget({ ...lastDay, spentTodayIdr: 100_001 })).toEqual({ status: "over", overByIdr: 1 });
  });

  it("does not say that a limit of zero was used up when nothing was spent", () => {
    const empty = { ...budget, spentBeforeTodayIdr: 2_500_000 };
    expect(calculateDailyBudget(empty)).toEqual({ status: "ok", limitIdr: 0, leftTodayIdr: 0 });
  });

  it("asks for recurring income instead of guessing", () => {
    expect(calculateDailyBudget({ ...budget, recurringIncomeIdr: 0, otherIncomeIdr: 9_000_000 })).toEqual({
      status: "needs_income",
    });
  });

  it("reports how far over plan the month is", () => {
    expect(calculateDailyBudget({ ...budget, spentBeforeTodayIdr: 2_700_000 })).toEqual({
      status: "over",
      overByIdr: 200_000,
    });
  });

  it("counts today's spending in what is over plan", () => {
    const over = { status: "over", overByIdr: 250_000 };
    expect(calculateDailyBudget({ ...budget, spentBeforeTodayIdr: 2_700_000, spentTodayIdr: 50_000 })).toEqual(over);
    expect(calculateDailyBudget({ ...budget, spentTodayIdr: 1_850_000 })).toEqual(over);
  });
});

describe("pace forecast", () => {
  const today = "2027-04-14";
  const spend = (daysAgo: number, amountIdr = 86_700): LoggedEntry => ({
    type: "expense",
    amountIdr,
    date: addDays(today, -daysAgo),
  });
  const range = (n: number) => Array.from({ length: n }, (_, i) => i);

  // Example C.
  const pace = {
    remainingIdr: 8_000_000,
    incomeIdr: 6_500_000,
    recurringExpenseIdr: 2_500_000,
    entries: range(14).map((i) => spend(i)),
    today,
    departDate: addDays(today, 160),
  };

  it("matches example C", () => {
    expect(forecastPace(pace)).toEqual({ status: "ok", loggedDays: 14, daysToReach: 172, daysLate: 12 });
  });

  it("needs entries on seven different days", () => {
    const entries = [spend(0), spend(0), spend(1), spend(2)];
    expect(forecastPace({ ...pace, entries })).toEqual({ status: "needs_entries", daysMissing: 4 });
  });

  it("does not dilute the average for someone who just started logging", () => {
    expect(forecastPace({ ...pace, entries: range(7).map((i) => spend(i)) })).toMatchObject({
      loggedDays: 7,
      daysToReach: 172,
    });
  });

  it("counts gaps as zero and ignores entries outside the window", () => {
    // Every other day at double the amount averages out over the 14 covered days.
    const entries = [...range(7).map((i) => spend(i * 2 + 1, 173_400)), spend(14, 90_000_000)];
    expect(forecastPace({ ...pace, entries })).toMatchObject({ loggedDays: 7, daysToReach: 172 });
  });

  it("gives no day count when nothing is being saved", () => {
    const entries = range(14).map((i) => spend(i, 200_000));
    expect(forecastPace({ ...pace, entries })).toEqual({ status: "not_saving", loggedDays: 14 });
  });
});

describe("spending of a whole account", () => {
  const today = "2027-04-11";
  const trip = (cityId: string, savedIdr: number, daysAhead: number) => {
    const departDate = addDays(today, daysAhead);
    return { cityId, departDate, plan: calculatePlan({ targetIdr: 10_000_000, savedIdr, capacityIdrPerDay: 0, today, departDate }) };
  };
  const input = {
    recurring: [
      { type: "income", amountIdr: 6_500_000 },
      { type: "expense", amountIdr: 2_500_000 },
    ] as const,
    entries: [{ type: "expense", amountIdr: 900_000, date: "2027-04-01" }] as LoggedEntry[],
    trips: [trip("osaka", 2_000_000, 160)],
    today,
  };

  it("matches example B", () => {
    expect(calculateSpending(input).budget).toEqual({ status: "ok", limitIdr: 80_000, leftTodayIdr: 80_000 });
  });

  it("counts entries of last month for the pace, but not for the limit", () => {
    const entries: LoggedEntry[] = [
      ...input.entries,
      ...[1, 2, 3, 4, 5, 6].map((day): LoggedEntry => ({ type: "expense", amountIdr: 10_000, date: addDays("2027-03-28", day - 1) })),
      { type: "income", amountIdr: 7_000_000, date: "2027-03-31" },
    ];
    // The 14 days start on 29 March, so 28 March is out and five days are left.
    const { budget: limit, pace } = calculateSpending({ ...input, entries });
    expect(limit).toEqual({ status: "ok", limitIdr: 79_000, leftTodayIdr: 79_000 });
    expect(pace?.result).toEqual({ status: "needs_entries", daysMissing: 2 });
  });

  it("adds other income of this month", () => {
    const entries: LoggedEntry[] = [...input.entries, { type: "income", amountIdr: 200_000, date: today }];
    expect(calculateSpending({ ...input, entries }).budget).toMatchObject({ limitIdr: 90_000 });
  });

  it("skips trips that are reached or departed, and looks ahead for the nearest of the rest", () => {
    const trips = [trip("tokyo", 2_000_000, 320), trip("sydney", 10_000_000, 5), trip("taipei", 0, -3), trip("osaka", 2_000_000, 160)];
    const { budget: limit, pace } = calculateSpending({ ...input, trips });
    // 75,000 per day: 4,000,000 - 2,250,000 - 900,000 = 850,000 over 20 days.
    expect(limit).toMatchObject({ limitIdr: 42_000 });
    expect(pace?.cityId).toBe("osaka");
    expect(calculateSpending({ ...input, trips: trips.slice(1, 3) }).pace).toBeNull();
  });
});
