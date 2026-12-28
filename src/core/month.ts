// docs/08-calculation-rules.md, section 11.

export interface MonthTotals {
  incomeIdr: number;
  expenseIdr: number;
}

/** Everything of one month: the entries of that month, and the recurring items that count in it. */
export function calculateMonthTotals(
  items: readonly { type: "income" | "expense"; amountIdr: number }[],
): MonthTotals {
  const sum = (type: "income" | "expense") =>
    items.reduce((total, item) => (item.type === type ? total + item.amountIdr : total), 0);
  return { incomeIdr: sum("income"), expenseIdr: sum("expense") };
}
