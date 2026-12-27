CREATE TABLE "rate_limits" (
	"key" text PRIMARY KEY NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"count" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pi_uid" text NOT NULL,
	"username" text NOT NULL,
	"locale" text DEFAULT 'id' NOT NULL,
	"home_currency" text DEFAULT 'IDR' NOT NULL,
	"notifications" boolean DEFAULT false NOT NULL,
	"trial_started_at" timestamp with time zone,
	"member_until" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_pi_uid_unique" UNIQUE("pi_uid")
);
