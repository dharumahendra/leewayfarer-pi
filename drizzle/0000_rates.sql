CREATE TABLE "fx_rates" (
	"base" text NOT NULL,
	"quote" text NOT NULL,
	"date" date NOT NULL,
	"rate" numeric NOT NULL,
	"fetched_at" timestamp with time zone NOT NULL,
	CONSTRAINT "fx_rates_base_quote_date_pk" PRIMARY KEY("base","quote","date")
);
--> statement-breakpoint
CREATE TABLE "pi_prices" (
	"fetched_at" timestamp with time zone PRIMARY KEY NOT NULL,
	"priced_at" timestamp with time zone NOT NULL,
	"idr" numeric NOT NULL,
	"usd" numeric NOT NULL
);
