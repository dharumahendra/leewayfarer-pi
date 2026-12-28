import { expect, it } from "vitest";
import { addMonths, jakartaMonth } from "@/core/dates";
import { calculateMonthTotals } from "@/core/month";

it("adds up the documented month", () => {
  const items = [
    { type: "income", amountIdr: 6_500_000 },
    { type: "expense", amountIdr: 2_500_000 },
    { type: "expense", amountIdr: 900_000 },
  ] as const;
  expect(calculateMonthTotals(items)).toEqual({ incomeIdr: 6_500_000, expenseIdr: 3_400_000 });
  expect(calculateMonthTotals([])).toEqual({ incomeIdr: 0, expenseIdr: 0 });
});

it.each([
  ["2027-01", -1, "2026-12"],
  ["2026-12", 1, "2027-01"],
  ["2027-03", -14, "2026-01"],
  ["2027-03", 0, "2027-03"],
])("moves %s by %i months to %s", (month, count, expected) => expect(addMonths(month, count)).toBe(expected));

it("starts a month at midnight in Jakarta", () => {
  expect(jakartaMonth(new Date("2026-12-31T16:59:59Z"))).toBe("2026-12");
  expect(jakartaMonth(new Date("2026-12-31T17:00:00Z"))).toBe("2027-01");
});
