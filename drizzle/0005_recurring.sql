CREATE TABLE "recurring" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"type" text NOT NULL,
	"amount_idr" text NOT NULL,
	"category" text NOT NULL,
	"note" text NOT NULL,
	"start_month" text NOT NULL,
	"end_month" text,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "recurring" ADD CONSTRAINT "recurring_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "recurring_user_id_index" ON "recurring" USING btree ("user_id");