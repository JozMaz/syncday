ALTER TABLE "users" ADD COLUMN "excluded_from_stats" boolean DEFAULT false NOT NULL;--> statement-breakpoint
-- Everyone who signed up before Syncday reached the App Store (27 November
-- 2026, 08:00 UTC) was testing it: the team, TestFlight and App Review.
UPDATE "users" SET "excluded_from_stats" = true WHERE "created_at" < '2026-11-27 08:00:00+00';--> statement-breakpoint
-- Daily actives so far were testers too; the count starts again from here.
DELETE FROM "daily_activity";
