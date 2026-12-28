// docs/08-calculation-rules.md, sections 5 and 6.
import { addDays, dayOfMonth, daysBetween, daysInMonth, type IsoDate } from "./dates";
import type { Plan } from "./plan";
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
  /** More is spent than the whole month allows, today included. */
  | { status: "over"; overByIdr: number }
  /** Nothing left for today. Null on the last day of the month, because a new count starts tomorrow (D-33). */
  | { status: "used_up"; tomorrowIdr: number | null }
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
  const afterToday = available - input.spentTodayIdr;
  if (afterToday < 0) return { status: "over", overByIdr: -afterToday };

  const daysRemaining = monthDays - dayOfMonth(input.today) + 1;
  const limitIdr = roundDownTo(available / daysRemaining, 1_000);
  const leftTodayIdr = limitIdr - input.spentTodayIdr;
  if (leftTodayIdr > 0 || input.spentTodayIdr === 0) return { status: "ok", limitIdr, leftTodayIdr };
  const tomorrowIdr = daysRemaining > 1 ? roundDownTo(afterToday / (daysRemaining - 1), 1_000) : null;
  return { status: "used_up", tomorrowIdr };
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

export interface SpendingInput {
  /** The recurring items that count this month. */
  recurring: readonly { type: "income" | "expense"; amountIdr: number }[];
  /** From the 1st of the month, or from the start of the pace window when that is earlier, up to today. */
  entries: readonly LoggedEntry[];
  /** Every trip of the user. */
  trips: readonly { cityId: string; departDate: IsoDate; plan: Plan }[];
  today: IsoDate;
}

export interface Spending {
  budget: DailyBudget;
  /** For the nearest trip that still needs money. Null when there is none. */
  pace: { cityId: string; result: Pace } | null;
}

/** The limit counts every trip, so it is the same whichever trip is on the screen. */
export function calculateSpending({ recurring, entries, trips, today }: SpendingInput): Spending {
  const sum = (list: readonly { type: string; amountIdr: number }[], type: "income" | "expense") =>
    list.reduce((total, item) => (item.type === type ? total + item.amountIdr : total), 0);
  const recurringIncomeIdr = sum(recurring, "income");
  const recurringExpenseIdr = sum(recurring, "expense");
  const thisMonth = entries.filter((entry) => entry.date.slice(0, 7) === today.slice(0, 7));
  const otherIncomeIdr = sum(thisMonth, "income");

  const needed = trips.map(({ plan }) => (plan.status === "active" ? plan.neededPerDayIdr : 0));
  const budget = calculateDailyBudget({
    recurringIncomeIdr,
    otherIncomeIdr,
    recurringExpenseIdr,
    neededPerDayIdr: needed.reduce((total, value) => total + value, 0),
    spentBeforeTodayIdr: sum(thisMonth.filter((entry) => entry.date < today), "expense"),
    spentTodayIdr: sum(thisMonth.filter((entry) => entry.date === today), "expense"),
    today,
  });

  const [nearest] = trips
    .filter(({ plan }) => plan.status === "active")
    .sort((a, b) => a.departDate.localeCompare(b.departDate));
  if (!nearest) return { budget, pace: null };
  const result = forecastPace({
    remainingIdr: nearest.plan.remainingIdr,
    incomeIdr: recurringIncomeIdr + otherIncomeIdr,
    recurringExpenseIdr,
    entries,
    today,
    departDate: nearest.departDate,
  });
  return { budget, pace: { cityId: nearest.cityId, result } };
}
