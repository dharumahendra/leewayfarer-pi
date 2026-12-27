// Tables are added with the task that needs them. The full list is in docs/07-interfaces.md.
import { date, numeric, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";

export const fxRates = pgTable(
  "fx_rates",
  {
    base: text().notNull(),
    quote: text().notNull(),
    /** The day the rate belongs to, as the source reports it. */
    date: date({ mode: "string" }).notNull(),
    rate: numeric({ mode: "number" }).notNull(),
    fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.base, table.quote, table.date] })],
);

export const piPrices = pgTable("pi_prices", {
  fetchedAt: timestamp("fetched_at", { withTimezone: true }).primaryKey(),
  /** When the source last saw this price. The age of a price is counted from here. */
  pricedAt: timestamp("priced_at", { withTimezone: true }).notNull(),
  idr: numeric({ mode: "number" }).notNull(),
  usd: numeric({ mode: "number" }).notNull(),
});
