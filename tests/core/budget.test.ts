import { describe, expect, it } from "vitest";
import { calculateDailyBudget, forecastPace, type LoggedEntry } from "@/core/budget";
import { addDays } from "@/core/dates";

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
    expect(calculateDailyBudget({ ...budget, spentTodayIdr: 100_000 })).toEqual({
      status: "ok",
      limitIdr: 80_000,
      leftTodayIdr: -20_000,
    });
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
