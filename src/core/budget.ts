// docs/08-calculation-rules.md, sections 5 and 6.
import { addDays, dayOfMonth, daysBetween, daysInMonth, type IsoDate } from "./dates";
import { roundDownTo, roundUpTo } from "./rounding";

export interface DailyBudgetInput {
  recurringIncomeIdr: number;
  /** Non-recurring income recorded this month. */
  otherIncomeIdr: number;
  recurringExpenseIdr: number;
  /** Sum of the daily saving needed by every active trip. */
  neededPerDayIdr: number;
  /** Non-recurring spending from the 1st up to yesterday. */
  spentBeforeTodayIdr: number;
  spentTodayIdr: number;
  today: IsoDate;
}

export type DailyBudget =
  /** No recurring income yet: ask for it, never show a guess. */
  | { status: "needs_income" }
  | { status: "over"; overByIdr: number }
  | { status: "ok"; limitIdr: number; leftTodayIdr: number };

export function calculateDailyBudget(input: DailyBudgetInput): DailyBudget {
  if (input.recurringIncomeIdr <= 0) return { status: "needs_income" };

  const monthDays = daysInMonth(input.today);
  const available =
    input.recurringIncomeIdr +
    input.otherIncomeIdr -
    input.recurringExpenseIdr -
    input.neededPerDayIdr * monthDays -
    input.spentBeforeTodayIdr;
  if (available < 0) return { status: "over", overByIdr: -available };

  const daysRemaining = monthDays - dayOfMonth(input.today) + 1;
  const limitIdr = roundDownTo(available / daysRemaining, 1_000);
  return { status: "ok", limitIdr, leftTodayIdr: limitIdr - input.spentTodayIdr };
}

export const PACE_WINDOW_DAYS = 14;
export const PACE_MIN_LOGGED_DAYS = 7;

export interface LoggedEntry {
  type: "income" | "expense";
  amountIdr: number;
  date: IsoDate;
}

export interface PaceInput {
  remainingIdr: number;
  /** Recurring plus other income this month. */
  incomeIdr: number;
  recurringExpenseIdr: number;
  /** Non-recurring entries. Those outside the window are ignored. */
  entries: readonly LoggedEntry[];
  today: IsoDate;
  departDate: IsoDate;
}

export type Pace =
  | { status: "needs_entries"; daysMissing: number }
  | { status: "not_saving"; loggedDays: number }
  | { status: "ok"; loggedDays: number; daysToReach: number; daysLate: number };

export function forecastPace(input: PaceInput): Pace {
  const windowStart = addDays(input.today, -(PACE_WINDOW_DAYS - 1));
  // ISO dates sort correctly as plain strings.
  const recent = input.entries.filter((e) => e.date >= windowStart && e.date <= input.today);

  const loggedDays = new Set(recent.map((e) => e.date)).size;
  if (loggedDays < PACE_MIN_LOGGED_DAYS) {
    return { status: "needs_entries", daysMissing: PACE_MIN_LOGGED_DAYS - loggedDays };
  }

  // Covered days run from the first entry in the window to today. Gaps count as zero spending,
  // but days before the user started logging do not dilute the average.
  const firstDate = recent.reduce((min, e) => (e.date < min ? e.date : min), input.today);
  const coveredDays = daysBetween(firstDate, input.today) + 1;
  const spent = recent.reduce((sum, e) => (e.type === "expense" ? sum + e.amountIdr : sum), 0);

  const canSavePerDay =
    (input.incomeIdr - input.recurringExpenseIdr) / daysInMonth(input.today) - spent / coveredDays;
  if (canSavePerDay <= 0) return { status: "not_saving", loggedDays };

  const daysToReach = roundUpTo(input.remainingIdr / canSavePerDay, 1);
  return {
    status: "ok",
    loggedDays,
    daysToReach,
    daysLate: daysToReach - daysBetween(input.today, input.departDate),
  };
}
