CREATE TABLE "job_runs" (
	"job" text NOT NULL,
	"date" date NOT NULL,
	"status" text NOT NULL,
	"detail" jsonb,
	"started_at" timestamp with time zone NOT NULL,
	"finished_at" timestamp with time zone,
	CONSTRAINT "job_runs_job_date_pk" PRIMARY KEY("job","date")
);
--> statement-breakpoint
ALTER TABLE "trips" ADD COLUMN "alert_base_target" text;