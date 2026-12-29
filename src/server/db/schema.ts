// Tables are added with the task that needs them. The full list is in docs/07-interfaces.md.
import { boolean, date, index, integer, jsonb, numeric, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import type { Category } from "@/core/quick-entry";
import type { Currency } from "@/currencies";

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

/** Outlives the account, so deleting it does not give a second trial (D-24). */
export const trialClaims = pgTable("trial_claims", {
  uidHmac: text("uid_hmac").primaryKey(),
  trialStartedAt: timestamp("trial_started_at", { withTimezone: true }).notNull(),
});

/** Text columns for amounts are encrypted. Only src/server/trips.ts reads and writes them. */
export const trips = pgTable(
  "trips",
  {
    id: uuid().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    cityId: text("city_id").notNull(),
    currency: text().$type<Currency>().notNull(),
    departDate: date("depart_date", { mode: "string" }).notNull(),
    days: integer().notNull(),
    dailyCostForeign: numeric("daily_cost_foreign", { mode: "number" }).notNull(),
    flightIdr: text("flight_idr").notNull(),
    otherIdr: text("other_idr").notNull(),
    bufferPct: integer("buffer_pct").notNull(),
    capacityIdr: text("capacity_idr").notNull(),
    openingSavedIdr: text("opening_saved_idr").notNull(),
    piAmount: text("pi_amount").notNull(),
    rateUsed: numeric("rate_used", { mode: "number" }).notNull(),
    rateDate: date("rate_date", { mode: "string" }).notNull(),
    /** Target before the daily job first moved it. Empty after the user changed the plan or the rate. */
    alertBaseTarget: text("alert_base_target"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index().on(table.userId)],
);

export const savings = pgTable(
  "savings",
  {
    id: uuid().primaryKey(),
    tripId: uuid("trip_id")
      .notNull()
      .references(() => trips.id, { onDelete: "cascade" }),
    amountIdr: text("amount_idr").notNull(),
    date: date({ mode: "string" }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index().on(table.tripId)],
);

/** Only src/server/entries.ts reads and writes these. Amount and note are encrypted. */
export const entries = pgTable(
  "entries",
  {
    id: uuid().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text().$type<"income" | "expense">().notNull(),
    amountIdr: text("amount_idr").notNull(),
    category: text().$type<Category>().notNull(),
    note: text().notNull(),
    date: date({ mode: "string" }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  },
  (table) => [index().on(table.userId, table.date)],
);

/**
 * Counts in full from start_month to end_month ("2027-01"), or on and on while end_month is empty.
 * Only src/server/recurring.ts reads and writes these. Amount and note are encrypted.
 */
export const recurring = pgTable(
  "recurring",
  {
    id: uuid().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text().$type<"income" | "expense">().notNull(),
    amountIdr: text("amount_idr").notNull(),
    category: text().$type<Category>().notNull(),
    note: text().notNull(),
    startMonth: text("start_month").notNull(),
    endMonth: text("end_month"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  },
  (table) => [index().on(table.userId)],
);

/** Stays without its owner when the account is deleted. Only src/server/payments.ts reads and writes these. */
export const orders = pgTable(
  "orders",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    product: text().$type<"member_30d">().notNull(),
    amountPi: numeric("amount_pi").notNull(),
    status: text().$type<"created" | "approved" | "completed" | "cancelled" | "failed">().notNull().default("created"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [index().on(table.userId)],
);

export const payments = pgTable("payments", {
  /** The identifier that Pi gave it. */
  paymentId: text("payment_id").primaryKey(),
  /** Unique: one order takes one payment. */
  orderId: uuid("order_id")
    .notNull()
    .unique()
    .references(() => orders.id),
  txid: text(),
  network: text().notNull(),
  status: text().$type<"created" | "approved" | "completed" | "cancelled">().notNull().default("created"),
  /** The last answer from Pi, without the uid of the user. */
  raw: jsonb().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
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

/** One row per job per day, so the daily job does its work once. Only src/server/daily.ts writes it. */
export const jobRuns = pgTable(
  "job_runs",
  {
    job: text().notNull(),
    /** The day in Jakarta. */
    date: date({ mode: "string" }).notNull(),
    status: text().$type<"running" | "done" | "failed">().notNull(),
    detail: jsonb(),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (table) => [primaryKey({ columns: [table.job, table.date] })],
);

export const piPrices = pgTable("pi_prices", {
  fetchedAt: timestamp("fetched_at", { withTimezone: true }).primaryKey(),
  /** When the source last saw this price. The age of a price is counted from here. */
  pricedAt: timestamp("priced_at", { withTimezone: true }).notNull(),
  idr: numeric({ mode: "number" }).notNull(),
  usd: numeric({ mode: "number" }).notNull(),
});
