CREATE TABLE "occurrence_marks" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"rule_id" text NOT NULL,
	"occurrence_date" text NOT NULL,
	"outcome" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "occurrence_overrides" ADD COLUMN "priority" text;--> statement-breakpoint
ALTER TABLE "schedule_rules" ADD COLUMN "priority" text DEFAULT 'none' NOT NULL;--> statement-breakpoint
ALTER TABLE "occurrence_marks" ADD CONSTRAINT "occurrence_marks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "marks_occurrence_idx" ON "occurrence_marks" USING btree ("rule_id","occurrence_date");--> statement-breakpoint
CREATE INDEX "marks_user_updated_idx" ON "occurrence_marks" USING btree ("user_id","updated_at");