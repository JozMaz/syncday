ALTER TABLE "checklist_items" ADD COLUMN "done_on" text;--> statement-breakpoint
ALTER TABLE "schedule_rules" ADD COLUMN "detail_scope" text DEFAULT 'series' NOT NULL;