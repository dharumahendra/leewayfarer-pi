// Tables are added with the task that needs them. The full list is in docs/07-interfaces.md.
import { boolean, date, integer, numeric, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid().primaryKey().defaultRandom(),
  /** Different for every app, and changes when the user revokes our permission. See docs/09, section 7. */
  piUid: text("pi_uid").notNull().unique(),
  username: text().notNull(),
  locale: text().notNull().default("id"),
  homeCurrency: text("home_currency").notNull().default("IDR"),
  notifications: boolean().notNull().default(false),
  trialStartedAt: timestamp("trial_started_at", { withTimezone: true }),
  memberUntil: timestamp("member_until", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const rateLimits = pgTable("rate_limits", {
  key: text().primaryKey(),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
  count: integer().notNull(),
});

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
