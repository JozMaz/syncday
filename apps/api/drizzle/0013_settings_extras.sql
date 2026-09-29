ALTER TABLE "user_settings" ADD COLUMN "briefing_minute" integer;--> statement-breakpoint
ALTER TABLE "user_settings" ADD COLUMN "review_minute" integer;--> statement-breakpoint
ALTER TABLE "user_settings" ADD COLUMN "theme_id" text DEFAULT 'default' NOT NULL;