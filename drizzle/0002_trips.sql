CREATE TABLE "trial_claims" (
	"uid_hmac" text PRIMARY KEY NOT NULL,
	"trial_started_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trips" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"city_id" text NOT NULL,
	"currency" text NOT NULL,
	"depart_date" date NOT NULL,
	"days" integer NOT NULL,
	"daily_cost_foreign" numeric NOT NULL,
	"flight_idr" text NOT NULL,
	"other_idr" text NOT NULL,
	"buffer_pct" integer NOT NULL,
	"capacity_idr" text NOT NULL,
	"opening_saved_idr" text NOT NULL,
	"pi_amount" text NOT NULL,
	"rate_used" numeric NOT NULL,
	"rate_date" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "trips" ADD CONSTRAINT "trips_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "trips_user_id_index" ON "trips" USING btree ("user_id");